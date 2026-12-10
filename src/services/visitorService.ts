import prisma from '@/lib/prisma';
import { auditLog } from './auditService';

export interface RecordVisitorInput {
  residentId: string;
  visitorName: string;
  phone: string;
  relationship?: string;
  purpose: string;
  idProofType?: string;
  idProofNumber?: string;
}

export async function recordVisitor(
  staff: { role: string; username: string; userId?: string },
  data: RecordVisitorInput
) {
  if (staff.role !== 'WARDEN' && staff.role !== 'ADMIN') {
    return { success: false, code: 'DENIED', message: 'Unauthorized: Staff privilege required' };
  }

  // Decision 1: visitorName missing? (WB-VS-01)
  if (!data.visitorName || data.visitorName.trim() === '') {
    return {
      success: false,
      code: 'ERR_MANDATORY',
      message: 'Visitor name is mandatory',
      field: 'visitorName',
    };
  }

  if (!data.purpose || data.purpose.trim() === '') {
    return {
      success: false,
      code: 'ERR_MANDATORY',
      message: 'Visit purpose is mandatory',
      field: 'purpose',
    };
  }

  // Decision 2: resident missing? (WB-VS-03)
  const resident = await prisma.resident.findUnique({
    where: { id: data.residentId },
  });
  if (!resident) {
    return {
      success: false,
      code: 'RESIDENT_NOT_FOUND',
      message: 'Associated resident does not exist',
    };
  }

  // Path 3: Valid visitor registration (WB-VS-02, TC-17)
  const visitor = await prisma.visitor.create({
    data: {
      residentId: resident.id,
      visitorName: data.visitorName.trim(),
      phone: data.phone ? data.phone.trim() : 'N/A',
      relationship: data.relationship || 'Visitor',
      purpose: data.purpose.trim(),
      idProofType: data.idProofType || null,
      idProofNumber: data.idProofNumber || null,
      recordedBy: staff.username,
      visitDate: new Date(),
      checkInTime: new Date(),
    },
    include: { resident: true },
  });

  await auditLog({
    userId: staff.userId,
    username: staff.username,
    action: 'RECORD_VISITOR',
    entityType: 'Visitor',
    entityId: visitor.id,
    newValue: visitor,
  });

  return {
    success: true,
    code: 'SUCCESS',
    message: `Visitor ${visitor.visitorName} registered for resident ${resident.name}`,
    visitor,
  };
}

export async function checkOutVisitor(
  staff: { role: string; username: string; userId?: string },
  visitorId: string
) {
  if (staff.role !== 'WARDEN' && staff.role !== 'ADMIN') {
    return { success: false, code: 'DENIED', message: 'Unauthorized' };
  }

  const existing = await prisma.visitor.findUnique({ where: { id: visitorId } });
  if (!existing) {
    return { success: false, code: 'NOT_FOUND', message: 'Visitor record not found' };
  }

  const updated = await prisma.visitor.update({
    where: { id: visitorId },
    data: { checkOutTime: new Date() },
  });

  await auditLog({
    userId: staff.userId,
    username: staff.username,
    action: 'VISITOR_CHECK_OUT',
    entityType: 'Visitor',
    entityId: visitorId,
    previousValue: { checkOutTime: null },
    newValue: { checkOutTime: updated.checkOutTime },
  });

  return { success: true, code: 'SUCCESS', visitor: updated };
}

export async function getVisitors(filters?: {
  residentId?: string;
  search?: string;
  allowedBlockIds?: string[];
}) {
  const where: any = {};
  if (filters?.residentId) where.residentId = filters.residentId;
  if (filters?.allowedBlockIds !== undefined) {
    where.resident = {
      allocations: {
        some: {
          status: 'ACTIVE',
          bed: { room: { floor: { blockId: { in: filters.allowedBlockIds } } } },
        },
      },
    };
  }
  if (filters?.search) {
    where.OR = [
      { visitorName: { contains: filters.search } },
      { resident: { name: { contains: filters.search } } },
      { resident: { studentId: { contains: filters.search } } },
    ];
  }

  return prisma.visitor.findMany({
    where,
    orderBy: { checkInTime: 'desc' },
    include: { resident: true },
  });
}
