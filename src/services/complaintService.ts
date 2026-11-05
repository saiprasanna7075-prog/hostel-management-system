import prisma from '@/lib/prisma';
import { auditLog } from './auditService';
import { notify } from './notificationService';

export interface SubmitComplaintInput {
  residentId: string;
  category: string;
  title: string;
  description: string;
  priority?: string;
}

export async function submitComplaint(
  caller: { role: string; username: string; userId?: string; residentId?: string | null },
  data: SubmitComplaintInput
) {
  if (!data.title || data.title.trim() === '') {
    return { success: false, code: 'ERR_MANDATORY', message: 'Complaint title is required' };
  }
  if (!data.description || data.description.trim() === '') {
    return { success: false, code: 'ERR_MANDATORY', message: 'Complaint description is required' };
  }
  if (!data.category || data.category.trim() === '') {
    return { success: false, code: 'ERR_MANDATORY', message: 'Complaint category is required' };
  }

  if (caller.role === 'RESIDENT' && caller.residentId && caller.residentId !== data.residentId) {
    return { success: false, code: 'DENIED', message: 'Residents can only file complaints for themselves' };
  }

  // WB-RQ-01: Saved as OPEN
  const complaint = await prisma.complaint.create({
    data: {
      residentId: data.residentId,
      category: data.category.trim(),
      title: data.title.trim(),
      description: data.description.trim(),
      priority: data.priority || 'MEDIUM',
      status: 'OPEN',
    },
    include: { resident: { include: { user: true } } },
  });

  await auditLog({
    userId: caller.userId,
    username: caller.username,
    action: 'COMPLAINT_SUBMIT',
    entityType: 'Complaint',
    entityId: complaint.id,
    newValue: complaint,
  });

  return {
    success: true,
    code: 'SUCCESS',
    message: 'Complaint submitted successfully and marked OPEN',
    complaint,
  };
}

export async function updateComplaintStatus(
  staff: { role: string; username: string; userId?: string },
  complaintId: string,
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'REJECTED',
  resolutionNotes?: string
) {
  // Decision 1: Caller resident? (WB-RQ-03)
  if (staff.role !== 'WARDEN' && staff.role !== 'ADMIN') {
    return {
      success: false,
      code: 'DENIED',
      message: 'Unauthorized: Resident accounts cannot resolve or update complaint status',
    };
  }

  const existing = await prisma.complaint.findUnique({
    where: { id: complaintId },
    include: { resident: { include: { user: true } } },
  });

  if (!existing) {
    return { success: false, code: 'NOT_FOUND', message: 'Complaint not found' };
  }

  // Path 2: Staff updates complaint (WB-RQ-02)
  const updated = await prisma.complaint.update({
    where: { id: complaintId },
    data: {
      status,
      resolvedBy: staff.username,
      resolutionNotes: resolutionNotes || null,
      resolvedAt: status === 'RESOLVED' || status === 'REJECTED' ? new Date() : null,
    },
  });

  await auditLog({
    userId: staff.userId,
    username: staff.username,
    action: 'COMPLAINT_STATUS_UPDATE',
    entityType: 'Complaint',
    entityId: complaintId,
    previousValue: { status: existing.status },
    newValue: { status, resolutionNotes },
  });

  if (existing.resident.user?.id) {
    await notify({
      userId: existing.resident.user.id,
      title: `Complaint Status: ${status}`,
      message: `Your complaint "${existing.title}" is now marked as ${status}. ${resolutionNotes ? `Notes: ${resolutionNotes}` : ''}`,
      type: status === 'RESOLVED' ? 'SUCCESS' : 'INFO',
      link: '/dashboard/complaints',
    });
  }

  return {
    success: true,
    code: 'SUCCESS',
    message: `Complaint status updated to ${status}`,
    complaint: updated,
  };
}

export async function getComplaints(filters?: { residentId?: string; status?: string; category?: string }) {
  return prisma.complaint.findMany({
    where: {
      ...(filters?.residentId ? { residentId: filters.residentId } : {}),
      ...(filters?.status ? { status: filters.status } : {}),
      ...(filters?.category ? { category: filters.category } : {}),
    },
    orderBy: { createdAt: 'desc' },
    include: {
      resident: true,
    },
  });
}
