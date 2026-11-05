import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { reviewLeave } from '@/services/leaveService';

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getCurrentUser();
  if (!session) {
    return NextResponse.json({ success: false, message: 'Unauthenticated' }, { status: 401 });
  }

  // Resident cannot approve/reject leave (WB-LR-01)
  if (session.role === 'RESIDENT') {
    return NextResponse.json(
      { success: false, code: 'DENIED', message: 'Residents cannot approve or review leave requests' },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const staff = { role: session.role, username: session.username, userId: session.userId };
    const { decision, comments } = body;

    const result = await reviewLeave(staff, params.id, decision, comments);

    if (!result.success) {
      const status = result.code === 'DENIED' ? 403 : result.code === 'NOT_PENDING' ? 409 : 400;
      return NextResponse.json(result, { status });
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error('Leave review API error:', error);
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}
