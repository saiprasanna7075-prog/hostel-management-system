import prisma from '@/lib/prisma';
import { auditLog } from './auditService';
import { notify, notifyStaffForResident } from './notificationService';

export type LeavePassType = 'HOME_PASS' | 'DAY_PASS';

export interface SubmitLeaveInput {
  residentId: string;
  passType?: LeavePassType | string;
  fromDate: string | Date;
  toDate?: string | Date;
  outTime?: string;
  inTime?: string;
  reason: string;
}

export function isValidDate(val: any): boolean {
  if (!val) return false;
  if (typeof val === 'string' && val.trim() === '') return false;
  const d = new Date(val);
  return !isNaN(d.getTime());
}

/**
 * Submit Leave Unit conforming to FR-11, FR-18, FR-19, and WB-LV-01..05
 */
export async function submitLeave(
  caller: { role: string; username: string; userId?: string; residentId?: string | null },
  data: SubmitLeaveInput
) {
  // Decision 1: reason empty? (WB-LV-01)
  if (!data.reason || data.reason.trim() === '') {
    return {
      success: false,
      code: 'ERR_REASON',
      message: 'Reason for leave is mandatory and cannot be empty',
    };
  }

  // Decision 2: validDate(from)? (WB-LV-02)
  if (!isValidDate(data.fromDate)) {
    return {
      success: false,
      code: 'ERR_DATE',
      message: 'Invalid departure date provided',
    };
  }

  const passType: LeavePassType =
    String(data.passType || '').toUpperCase() === 'DAY_PASS' ? 'DAY_PASS' : 'HOME_PASS';
  const resolvedToDate =
    passType === 'DAY_PASS' && !data.toDate ? data.fromDate : data.toDate;

  // Decision 2b: validDate(to)? (WB-LV-03)
  if (!isValidDate(resolvedToDate)) {
    return {
      success: false,
      code: 'ERR_DATE',
      message: 'Invalid return date provided',
    };
  }

  const from = new Date(data.fromDate);
  const to = new Date(resolvedToDate!);

  // Decision 3: to < from? (WB-LV-04)
  if (to.getTime() < from.getTime()) {
    return {
      success: false,
      code: 'ERR_RANGE',
      message: 'Return date cannot be earlier than departure date',
    };
  }

  // Ensure caller has access (if resident, must be own leave)
  if (caller.role === 'RESIDENT' && caller.residentId && caller.residentId !== data.residentId) {
    return {
      success: false,
      code: 'DENIED',
      message: 'Residents can only submit leave requests for themselves',
    };
  }

  const outTime = passType === 'DAY_PASS' ? data.outTime?.trim() || '09:00' : null;
  const inTime = passType === 'DAY_PASS' ? data.inTime?.trim() || '18:00' : null;
  const passLabel = passType === 'DAY_PASS' ? 'Day Pass' : 'Home Pass';

  // Path 5: Save LeaveRequest with status PENDING (WB-LV-05)
  const leaveRequest = await prisma.leaveRequest.create({
    data: {
      residentId: data.residentId,
      passType,
      fromDate: from,
      toDate: to,
      outTime,
      inTime,
      reason: data.reason.trim(),
      status: 'PENDING',
    },
    include: {
      resident: { include: { user: true } },
    },
  });

  // Notify resident (FR-19, WB-NT-01)
  if (leaveRequest.resident.user?.id) {
    await notify({
      userId: leaveRequest.resident.user.id,
      title: `${passLabel} Request Submitted`,
      message:
        passType === 'DAY_PASS'
          ? `Your Day Pass for ${from.toLocaleDateString()} (${outTime} - ${inTime}) is PENDING review.`
          : `Your Home Pass from ${from.toLocaleDateString()} to ${to.toLocaleDateString()} is PENDING review.`,
      type: 'INFO',
      link: '/dashboard/leave',
    });
  }

  // Notify Admins & assigned Block Wardens
  await notifyStaffForResident({
    residentId: data.residentId,
    title: `New ${passLabel} Application`,
    message: `${leaveRequest.resident.name} (${leaveRequest.resident.studentId}) requested a ${passLabel} for ${from.toLocaleDateString()}.`,
    type: 'INFO',
    link: '/dashboard/leave',
  });

  // Audit log
  await auditLog({
    userId: caller.userId,
    username: caller.username,
    action: 'LEAVE_SUBMIT',
    entityType: 'LeaveRequest',
    entityId: leaveRequest.id,
    newValue: { passType, from, to, outTime, inTime, status: 'PENDING' },
  });

  return {
    success: true,
    code: 'SUCCESS',
    message: `${passLabel} request submitted successfully and is pending warden review`,
    leaveRequest,
  };
}

/**
 * Review Leave Unit conforming to FR-11, FR-19, and WB-LR-01..04
 */
export async function reviewLeave(
  staff: { role: string; username: string; userId?: string },
  leaveId: string,
  decision: 'APPROVED' | 'REJECTED',
  comments?: string
) {
  // Decision 1: caller not in {WARDEN, ADMIN}? (WB-LR-01)
  if (staff.role !== 'WARDEN' && staff.role !== 'ADMIN') {
    return {
      success: false,
      code: 'DENIED',
      message: 'Unauthorized: Only Warden or Admin can approve or reject leave requests',
    };
  }

  // Lookup leave request
  const request = await prisma.leaveRequest.findUnique({
    where: { id: leaveId },
    include: {
      resident: { include: { user: true } },
    },
  });

  if (!request) {
    return { success: false, code: 'NOT_FOUND', message: 'Leave request record not found' };
  }

  // Decision 2: not PENDING? (WB-LR-02)
  if (request.status !== 'PENDING') {
    return {
      success: false,
      code: 'NOT_PENDING',
      message: `Leave request has already been ${request.status.toLowerCase()}`,
    };
  }

  // Valid decision (WB-LR-03: APPROVED, WB-LR-04: REJECTED)
  const updated = await prisma.leaveRequest.update({
    where: { id: leaveId },
    data: {
      status: decision,
      reviewedBy: staff.username,
      reviewComments: comments || null,
      reviewedAt: new Date(),
    },
  });

  // Notify resident (FR-19, WB-NT-01, TC-23)
  if (request.resident.user?.id) {
    await notify({
      userId: request.resident.user.id,
      title: `Leave Request ${decision === 'APPROVED' ? 'Approved' : 'Rejected'}`,
      message: `Your leave request for ${new Date(request.fromDate).toLocaleDateString()} has been ${decision}. ${comments ? `Remarks: ${comments}` : ''}`,
      type: decision === 'APPROVED' ? 'SUCCESS' : 'WARNING',
      link: '/dashboard/leave',
    });
  }

  await auditLog({
    userId: staff.userId,
    username: staff.username,
    action: `LEAVE_${decision}`,
    entityType: 'LeaveRequest',
    entityId: leaveId,
    previousValue: { status: 'PENDING' },
    newValue: { status: decision, reviewedBy: staff.username, comments },
  });

  return {
    success: true,
    code: 'SUCCESS',
    message: `Leave request has been ${decision.toLowerCase()} successfully`,
    leaveRequest: updated,
  };
}

export async function getLeaveRequests(filters?: {
  residentId?: string;
  status?: string;
  allowedBlockIds?: string[];
}) {
  return prisma.leaveRequest.findMany({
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
    orderBy: { createdAt: 'desc' },
    include: {
      resident: true,
    },
  });
}
