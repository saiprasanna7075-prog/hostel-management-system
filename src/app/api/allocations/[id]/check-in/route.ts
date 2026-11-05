import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { checkIn } from '@/services/allocationService';

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getCurrentUser();
  if (!session) {
    return NextResponse.json({ success: false, message: 'Unauthenticated' }, { status: 401 });
  }

  const staff = { role: session.role, username: session.username, userId: session.userId };
  const result = await checkIn(staff, params.id);

  if (!result.success) {
    const status =
      result.code === 'DENIED'
        ? 403
        : result.code === 'ALREADY_CHECKED_IN'
        ? 409
        : result.code === 'NO_ACTIVE_ALLOCATION'
        ? 400
        : 500;
    return NextResponse.json(result, { status });
  }

  return NextResponse.json(result);
}
