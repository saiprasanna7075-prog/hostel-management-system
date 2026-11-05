import prisma from '@/lib/prisma';

export interface AuditParams {
  userId?: string | null;
  username: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  previousValue?: unknown;
  newValue?: unknown;
  ipAddress?: string | null;
}

export async function auditLog({
  userId,
  username,
  action,
  entityType,
  entityId,
  previousValue,
  newValue,
  ipAddress,
}: AuditParams) {
  try {
    // Verify userId exists if provided to prevent foreign key errors with synthetic test IDs
    let validUserId: string | null = null;
    if (userId) {
      const u = await prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
      if (u) validUserId = u.id;
    }

    return await prisma.auditLog.create({
      data: {
        userId: validUserId,
        username,
        action,
        entityType,
        entityId: entityId || null,
        previousValue: previousValue ? (typeof previousValue === 'string' ? previousValue : JSON.stringify(previousValue)) : null,
        newValue: newValue ? (typeof newValue === 'string' ? newValue : JSON.stringify(newValue)) : null,
        ipAddress: ipAddress || null,
      },
    });
  } catch (error) {
    console.error('Failed to write audit log:', error);
    return null;
  }
}

export async function getAuditLogs(limit = 100, offset = 0) {
  const [logs, total] = await Promise.all([
    prisma.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip: offset,
      include: {
        user: {
          select: {
            name: true,
            role: true,
          },
        },
      },
    }),
    prisma.auditLog.count(),
  ]);

  return { logs, total };
}
