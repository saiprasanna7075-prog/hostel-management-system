import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { reviewLeave } from '@/services/leaveService';
import { getWardenScope } from '@/services/wardenScopeService';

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

  if (session.role === 'WARDEN') {
    const scope = await getWardenScope(session.userId);
    const leaveReq = await prisma.leaveRequest.findUnique({
      where: { id: params.id },
      include: {
        resident: {
          include: {
            allocations: {
              where: { status: 'ACTIVE' },
              include: { bed: { include: { room: { include: { floor: true } } } } },
            },
          },
        },
      },
    });
    const activeBlockId = leaveReq?.resident?.allocations?.[0]?.bed?.room?.floor?.blockId;
    if (leaveReq && (!activeBlockId || !scope.allowedBlockIds.includes(activeBlockId))) {
      return NextResponse.json(
        {
          success: false,
          code: 'DENIED',
          message: 'Access Denied: You can only review leave requests inside your assigned block/building',
        },
        { status: 403 }
      );
    }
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
