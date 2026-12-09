import prisma from '@/lib/prisma';

export interface NotificationParams {
  userId: string;
  title: string;
  message: string;
  type?: 'INFO' | 'SUCCESS' | 'WARNING' | 'ALERT';
  link?: string | null;
}

export async function notify({
  userId,
  title,
  message,
  type = 'INFO',
  link = null,
}: NotificationParams) {
  try {
    return await prisma.notification.create({
      data: {
        userId,
        title,
        message,
        type,
        link,
      },
    });
  } catch (error) {
    console.error('Failed to create notification:', error);
    // Notification failure must not crash core transaction (WB-NT-02)
    return null;
  }
}

export async function getUserNotifications(userId: string, unreadOnly = false) {
  return prisma.notification.findMany({
    where: {
      userId,
      ...(unreadOnly ? { isRead: false } : {}),
    },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });
}

export async function markNotificationAsRead(id: string, userId: string) {
  return prisma.notification.updateMany({
    where: { id, userId },
    data: { isRead: true },
  });
}

export async function markAllNotificationsAsRead(userId: string) {
  return prisma.notification.updateMany({
    where: { userId, isRead: false },
    data: { isRead: true },
  });
}

/**
 * Notifies all active Admins and any Warden assigned to the resident's active Block/Building.
 */
export async function notifyStaffForResident(params: {
  residentId: string;
  title: string;
  message: string;
  type?: 'INFO' | 'SUCCESS' | 'WARNING' | 'ALERT';
  link?: string | null;
}) {
  try {
    const [admins, resident] = await Promise.all([
      prisma.user.findMany({
        where: { role: 'ADMIN', status: 'ACTIVE' },
        select: { id: true },
      }),
      prisma.resident.findUnique({
        where: { id: params.residentId },
        include: {
          allocations: {
            where: { status: 'ACTIVE' },
            include: { bed: { include: { room: { include: { floor: { include: { block: true } } } } } } },
          },
        },
      }),
    ]);

    const recipientIds = new Set<string>(admins.map((a) => a.id));
    const activeBlock = resident?.allocations?.[0]?.bed?.room?.floor?.block;

    if (activeBlock) {
      const wardens = await prisma.wardenAssignment.findMany({
        where: {
          OR: [
            { blockId: activeBlock.id },
            { hostelId: activeBlock.hostelId, blockId: null },
          ],
          user: { status: 'ACTIVE', role: 'WARDEN' },
        },
        select: { userId: true },
      });
      wardens.forEach((w) => recipientIds.add(w.userId));
    }

    if (recipientIds.size === 0) return;

    await prisma.notification.createMany({
      data: Array.from(recipientIds).map((userId) => ({
        userId,
        title: params.title,
        message: params.message,
        type: params.type || 'INFO',
        link: params.link || null,
      })),
    });
  } catch (error) {
    console.error('Failed to notify staff for resident:', error);
  }
}
