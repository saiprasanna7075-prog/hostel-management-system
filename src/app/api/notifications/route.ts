import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import {
  getUserNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
} from '@/services/notificationService';

export async function GET(req: NextRequest) {
  const session = await getCurrentUser();
  if (!session) {
    return NextResponse.json({ success: false, message: 'Unauthenticated' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const unreadOnly = searchParams.get('unread') === 'true';

  const notifications = await getUserNotifications(session.userId, unreadOnly);
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return NextResponse.json({ success: true, notifications, unreadCount });
}

export async function POST(req: NextRequest) {
  const session = await getCurrentUser();
  if (!session) {
    return NextResponse.json({ success: false, message: 'Unauthenticated' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { action, id } = body;

    if (action === 'MARK_READ' && id) {
      await markNotificationAsRead(id, session.userId);
      return NextResponse.json({ success: true, message: 'Marked as read' });
    }

    if (action === 'MARK_ALL_READ') {
      await markAllNotificationsAsRead(session.userId);
      return NextResponse.json({ success: true, message: 'All marked as read' });
    }

    return NextResponse.json({ success: false, message: 'Invalid action' }, { status: 400 });
  } catch (error) {
    console.error('Notification API error:', error);
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}
