import prisma from '@/lib/prisma';
import { auditLog } from './auditService';
import { notify } from './notificationService';

export interface RecordPaymentInput {
  feeRecordId: string;
  amount: number;
  paymentMethod?: string;
  referenceNumber?: string;
  notes?: string;
}

export async function createFeeRecord(
  staff: { role: string; username: string; userId?: string },
  data: {
    residentId: string;
    feeType: string;
    academicTerm?: string;
    totalAmount: number;
    dueDate: string | Date;
  }
) {
  if (staff.role !== 'WARDEN' && staff.role !== 'ADMIN') {
    return { success: false, code: 'DENIED', message: 'Unauthorized: Staff privilege required' };
  }

  if (data.totalAmount <= 0) {
    return { success: false, code: 'ERR_AMOUNT', message: 'Total fee amount must be positive' };
  }

  const fee = await prisma.feeRecord.create({
    data: {
      residentId: data.residentId,
      feeType: data.feeType,
      academicTerm: data.academicTerm || '2026-Fall',
      totalAmount: data.totalAmount,
      amountPaid: 0.0,
      balance: data.totalAmount,
      status: 'PENDING',
      dueDate: new Date(data.dueDate),
    },
    include: { resident: { include: { user: true } } },
  });

  await auditLog({
    userId: staff.userId,
    username: staff.username,
    action: 'CREATE_FEE_RECORD',
    entityType: 'FeeRecord',
    entityId: fee.id,
    newValue: fee,
  });

  if (fee.resident.user?.id) {
    await notify({
      userId: fee.resident.user.id,
      title: 'Hostel Fee Due',
      message: `A fee of ₹${data.totalAmount} for ${data.feeType} has been assigned. Due date: ${new Date(data.dueDate).toLocaleDateString()}`,
      type: 'INFO',
      link: '/dashboard/fees',
    });
  }

  return { success: true, code: 'SUCCESS', fee };
}

/**
 * Record Payment Unit conforming to FR-10, FR-18, and WB-FE-01..03
 */
export async function recordPayment(
  staff: { role: string; username: string; userId?: string },
  data: RecordPaymentInput
) {
  if (staff.role !== 'WARDEN' && staff.role !== 'ADMIN') {
    return { success: false, code: 'DENIED', message: 'Unauthorized' };
  }

  // Decision 1: amount <= 0? (WB-FE-01)
  if (data.amount <= 0 || isNaN(data.amount)) {
    return {
      success: false,
      code: 'ERR_AMOUNT',
      message: 'Payment amount must be greater than zero',
    };
  }

  const feeRecord = await prisma.feeRecord.findUnique({
    where: { id: data.feeRecordId },
    include: { resident: { include: { user: true } } },
  });

  if (!feeRecord) {
    return { success: false, code: 'NOT_FOUND', message: 'Fee record not found' };
  }

  const newAmountPaid = feeRecord.amountPaid + data.amount;
  const newBalance = Math.max(0, feeRecord.totalAmount - newAmountPaid);

  // Status computation (WB-FE-02, WB-FE-03)
  const newStatus = newBalance <= 0 ? 'PAID' : 'PARTIALLY_PAID';

  const result = await prisma.$transaction(async (tx) => {
    const payment = await tx.payment.create({
      data: {
        feeRecordId: feeRecord.id,
        residentId: feeRecord.residentId,
        amount: data.amount,
        paymentMethod: data.paymentMethod || 'BANK_TRANSFER',
        referenceNumber: data.referenceNumber || null,
        recordedBy: staff.username,
        notes: data.notes || null,
      },
    });

    const updatedFee = await tx.feeRecord.update({
      where: { id: feeRecord.id },
      data: {
        amountPaid: newAmountPaid,
        balance: newBalance,
        status: newStatus,
      },
    });

    return { payment, updatedFee };
  });

  await auditLog({
    userId: staff.userId,
    username: staff.username,
    action: 'FEE_PAYMENT',
    entityType: 'FeeRecord',
    entityId: feeRecord.id,
    previousValue: { amountPaid: feeRecord.amountPaid, balance: feeRecord.balance, status: feeRecord.status },
    newValue: { amountPaid: newAmountPaid, balance: newBalance, status: newStatus },
  });

  if (feeRecord.resident.user?.id) {
    await notify({
      userId: feeRecord.resident.user.id,
      title: 'Payment Received',
      message: `Payment of ₹${data.amount} recorded. Remaining balance: ₹${newBalance}. Status: ${newStatus}.`,
      type: 'SUCCESS',
      link: '/dashboard/fees',
    });
  }

  return {
    success: true,
    code: 'SUCCESS',
    message: `Payment of ₹${data.amount} recorded successfully. Status: ${newStatus}`,
    payment: result.payment,
    feeRecord: result.updatedFee,
  };
}

export async function getFeeRecords(filters?: {
  residentId?: string;
  status?: string;
  allowedBlockIds?: string[];
}) {
  return prisma.feeRecord.findMany({
    where: {
      ...(filters?.residentId ? { residentId: filters.residentId } : {}),
      ...(filters?.status ? { status: filters.status } : {}),
      ...(filters?.allowedBlockIds !== undefined
        ? {
            resident: {
              allocations: {
                some: {
                  status: 'ACTIVE',
                  bed: { room: { floor: { blockId: { in: filters.allowedBlockIds } } } },
                },
              },
            },
          }
        : {}),
    },
    orderBy: { dueDate: 'asc' },
    include: {
      resident: true,
      payments: { orderBy: { paymentDate: 'desc' } },
    },
  });
}
