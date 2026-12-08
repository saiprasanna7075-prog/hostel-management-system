import prisma from '@/lib/prisma';
import { auditLog } from './auditService';
import { notify } from './notificationService';

export interface WardenScope {
  hasAssignments: boolean;
  assignedHostelIds: string[];
  allowedBlockIds: string[];
  assignments: Array<{
    id: string;
    hostelId: string | null;
    hostelName: string | null;
    hostelCode: string | null;
    blockId: string | null;
    blockName: string | null;
    blockCode: string | null;
    blockGender: string | null;
  }>;
}

/**
 * Resolves the exact Building (Hostel) and Block IDs assigned to a Warden by Admin.
 */
export async function getWardenScope(userId: string): Promise<WardenScope> {
  const rows = await prisma.wardenAssignment.findMany({
    where: { userId },
    include: {
      hostel: true,
      block: { include: { hostel: true } },
    },
    orderBy: { createdAt: 'asc' },
  });

  if (rows.length === 0) {
    return {
      hasAssignments: false,
      assignedHostelIds: [],
      allowedBlockIds: [],
      assignments: [],
    };
  }

  const wholeHostelIds = new Set<string>();
  const explicitBlockIds = new Set<string>();
  const allHostelIds = new Set<string>();

  for (const row of rows) {
    if (row.blockId && row.block) {
      explicitBlockIds.add(row.blockId);
      allHostelIds.add(row.block.hostelId);
    } else if (row.hostelId) {
      wholeHostelIds.add(row.hostelId);
      allHostelIds.add(row.hostelId);
    }
  }

  if (wholeHostelIds.size > 0) {
    const blocksInAssignedBuildings = await prisma.block.findMany({
      where: { hostelId: { in: Array.from(wholeHostelIds) } },
      select: { id: true },
    });
    for (const b of blocksInAssignedBuildings) {
      explicitBlockIds.add(b.id);
    }
  }

  return {
    hasAssignments: true,
    assignedHostelIds: Array.from(allHostelIds),
    allowedBlockIds: Array.from(explicitBlockIds),
    assignments: rows.map((r) => ({
      id: r.id,
      hostelId: r.hostelId || r.block?.hostelId || null,
      hostelName: r.hostel?.name || r.block?.hostel?.name || null,
      hostelCode: r.hostel?.code || r.block?.hostel?.code || null,
      blockId: r.blockId || null,
      blockName: r.block?.name || null,
      blockCode: r.block?.code || null,
      blockGender: r.block?.gender || null,
    })),
  };
}

/**
 * Checks whether a caller (if WARDEN) is permitted to view/manage a given Block.
 */
export async function canStaffAccessBlock(
  caller: { role: string; userId?: string },
  blockId: string
): Promise<boolean> {
  if (caller.role === 'ADMIN') return true;
  if (caller.role !== 'WARDEN' || !caller.userId) return false;
  const scope = await getWardenScope(caller.userId);
  return scope.allowedBlockIds.includes(blockId);
}

/**
 * Checks whether a caller (if WARDEN) is permitted to view/manage a given Hostel Building.
 */
export async function canStaffAccessHostel(
  caller: { role: string; userId?: string },
  hostelId: string
): Promise<boolean> {
  if (caller.role === 'ADMIN') return true;
  if (caller.role !== 'WARDEN' || !caller.userId) return false;
  const scope = await getWardenScope(caller.userId);
  return scope.assignedHostelIds.includes(hostelId);
}

/**
 * Admin-only assignment of a Warden to one or more Buildings / Blocks.
 */
export async function assignWardenScopes(
  admin: { role: string; username: string; userId?: string },
  payload: {
    wardenUserId: string;
    assignments: Array<{ hostelId?: string | null; blockId?: string | null }>;
  }
) {
  if (admin.role !== 'ADMIN') {
    return {
      success: false,
      code: 'DENIED',
      message: 'Only Administrators are authorized to assign Wardens to buildings and blocks',
    };
  }

  const warden = await prisma.user.findUnique({
    where: { id: payload.wardenUserId },
    select: { id: true, username: true, name: true, role: true },
  });

  if (!warden) {
    return { success: false, code: 'NOT_FOUND', message: 'Warden user account not found' };
  }

  if (warden.role !== 'WARDEN') {
    return {
      success: false,
      code: 'INVALID_ROLE',
      message: 'Block and building assignments can only be attached to WARDEN accounts',
    };
  }

  const normalized: Array<{ hostelId: string | null; blockId: string | null }> = [];
  const seenKeys = new Set<string>();

  for (const item of payload.assignments || []) {
    const rawBlockId = item.blockId?.trim() || null;
    const rawHostelId = item.hostelId?.trim() || null;

    if (!rawBlockId && !rawHostelId) continue;

    if (rawBlockId) {
      const block = await prisma.block.findUnique({
        where: { id: rawBlockId },
        include: { hostel: true },
      });
      if (!block) {
        return { success: false, code: 'NOT_FOUND', message: `Assigned block ${rawBlockId} does not exist` };
      }
      const key = `BLOCK:${block.id}`;
      if (!seenKeys.has(key)) {
        seenKeys.add(key);
        normalized.push({ hostelId: block.hostelId, blockId: block.id });
      }
    } else if (rawHostelId) {
      const hostel = await prisma.hostel.findUnique({ where: { id: rawHostelId } });
      if (!hostel) {
        return { success: false, code: 'NOT_FOUND', message: `Assigned building ${rawHostelId} does not exist` };
      }
      const key = `HOSTEL:${hostel.id}`;
      if (!seenKeys.has(key)) {
        seenKeys.add(key);
        normalized.push({ hostelId: hostel.id, blockId: null });
      }
    }
  }

  await prisma.$transaction(async (tx) => {
    await tx.wardenAssignment.deleteMany({
      where: { userId: warden.id },
    });

    if (normalized.length > 0) {
      await tx.wardenAssignment.createMany({
        data: normalized.map((n) => ({
          userId: warden.id,
          hostelId: n.hostelId,
          blockId: n.blockId,
        })),
      });
    }
  });

  const updatedScope = await getWardenScope(warden.id);

  await auditLog({
    userId: admin.userId,
    username: admin.username,
    action: 'ASSIGN_WARDEN_SCOPE',
    entityType: 'User',
    entityId: warden.id,
    newValue: {
      wardenUsername: warden.username,
      assignments: updatedScope.assignments.map((a) => ({
        hostelName: a.hostelName,
        blockName: a.blockName || 'All Blocks',
      })),
    },
  });

  const summaryLabels = updatedScope.assignments.map((a) =>
    a.blockName ? `${a.hostelName} / ${a.blockName}` : `${a.hostelName} (All Blocks)`
  );

  await notify({
    userId: warden.id,
    title: 'Block & Building Assignment Updated',
    message:
      summaryLabels.length > 0
        ? `Administrator assigned you to: ${summaryLabels.join(', ')}.`
        : 'Your block and building assignments were cleared by Administrator.',
    type: 'INFO',
    link: '/dashboard',
  });

  return {
    success: true,
    code: 'SUCCESS',
    message:
      summaryLabels.length > 0
        ? `Assigned ${warden.name} to ${summaryLabels.join(', ')}`
        : `Cleared block/building assignments for ${warden.name}`,
    scope: updatedScope,
  };
}
