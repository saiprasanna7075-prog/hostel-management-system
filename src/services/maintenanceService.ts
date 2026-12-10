import prisma from '@/lib/prisma';
import { auditLog } from './auditService';
import { notify } from './notificationService';

export interface CreateMaintenanceInput {
  residentId?: string | null;
  category: string;
  location: string;
  description: string;
  priority?: string;
  assignedTo?: string;
}

export async function createMaintenance(
  user: { role: string; username: string; userId?: string; residentId?: string | null },
  data: CreateMaintenanceInput
) {
  if (!data.category || data.category.trim() === '') {
    return { success: false, code: 'ERR_MANDATORY', message: 'Category is required' };
  }
  if (!data.location || data.location.trim() === '') {
    return { success: false, code: 'ERR_MANDATORY', message: 'Location is required' };
  }
  if (!data.description || data.description.trim() === '') {
    return { success: false, code: 'ERR_MANDATORY', message: 'Description is required' };
  }

  // WB-RQ-04: Saved & trackable
  const request = await prisma.maintenanceRequest.create({
    data: {
      residentId: user.role === 'RESIDENT' ? user.residentId : (data.residentId || null),
      category: data.category.trim(),
      location: data.location.trim(),
      description: data.description.trim(),
      priority: data.priority || 'MEDIUM',
      status: 'PENDING',
      assignedTo: data.assignedTo || null,
    },
    include: { resident: { include: { user: true } } },
  });

  await auditLog({
    userId: user.userId,
    username: user.username,
    action: 'MAINTENANCE_CREATE',
    entityType: 'MaintenanceRequest',
    entityId: request.id,
    newValue: request,
  });

  return {
    success: true,
    code: 'SUCCESS',
    message: 'Maintenance request created successfully',
    request,
  };
}

export async function updateMaintenanceStatus(
  staff: { role: string; username: string; userId?: string },
  requestId: string,
  status: 'PENDING' | 'IN_PROGRESS' | 'RESOLVED' | 'CANCELLED',
  resolutionNotes?: string,
  assignedTo?: string
) {
  if (staff.role !== 'WARDEN' && staff.role !== 'ADMIN') {
    return {
      success: false,
      code: 'DENIED',
      message: 'Unauthorized: Staff privilege required to update maintenance requests',
    };
  }

  const existing = await prisma.maintenanceRequest.findUnique({
    where: { id: requestId },
    include: { resident: { include: { user: true } } },
  });

  if (!existing) {
    return { success: false, code: 'NOT_FOUND', message: 'Maintenance request not found' };
  }

  const updated = await prisma.maintenanceRequest.update({
    where: { id: requestId },
    data: {
      status,
      resolutionNotes: resolutionNotes || existing.resolutionNotes,
      assignedTo: assignedTo || existing.assignedTo,
      resolvedAt: status === 'RESOLVED' ? new Date() : null,
    },
  });

  await auditLog({
    userId: staff.userId,
    username: staff.username,
    action: 'MAINTENANCE_STATUS_UPDATE',
    entityType: 'MaintenanceRequest',
    entityId: requestId,
    previousValue: { status: existing.status },
    newValue: { status, resolutionNotes, assignedTo },
  });

  if (existing.resident?.user?.id) {
    await notify({
      userId: existing.resident.user.id,
      title: `Maintenance Request ${status}`,
      message: `Your request for "${existing.location}" is now ${status}. ${resolutionNotes ? `Remarks: ${resolutionNotes}` : ''}`,
      type: status === 'RESOLVED' ? 'SUCCESS' : 'INFO',
      link: '/dashboard/maintenance',
    });
  }

  return {
    success: true,
    code: 'SUCCESS',
    message: `Maintenance request status updated to ${status}`,
    request: updated,
  };
}

export async function getMaintenanceRequests(filters?: {
  status?: string;
  category?: string;
  residentId?: string;
  allowedBlockIds?: string[];
}) {
  return prisma.maintenanceRequest.findMany({
    where: {
      ...(filters?.status ? { status: filters.status } : {}),
      ...(filters?.category ? { category: filters.category } : {}),
      ...(filters?.residentId ? { residentId: filters.residentId } : {}),
      ...(filters?.allowedBlockIds !== undefined
        ? {
            OR: [
              { residentId: null },
              {
                resident: {
                  allocations: {
                    some: {
                      status: 'ACTIVE',
                      bed: { room: { floor: { blockId: { in: filters.allowedBlockIds } } } },
                    },
                  },
                },
              },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: 'desc' },
    include: {
      resident: true,
    },
  });
}
