import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getLeaveRequests, submitLeave } from '@/services/leaveService';
import { getWardenScope } from '@/services/wardenScopeService';

export async function GET(req: NextRequest) {
  const session = await getCurrentUser();
  if (!session) {
    return NextResponse.json({ success: false, message: 'Unauthenticated' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const status = searchParams.get('status') || undefined;

  // Residents only see their own requests
  const residentId = session.role === 'RESIDENT' ? (session.residentId || 'NONE') : (searchParams.get('residentId') || undefined);

  let allowedBlockIds: string[] | undefined;
  if (session.role === 'WARDEN') {
    const scope = await getWardenScope(session.userId);
    allowedBlockIds = scope.allowedBlockIds;
  }

  const requests = await getLeaveRequests({ residentId, status, allowedBlockIds });
  return NextResponse.json({ success: true, requests });
}

export async function POST(req: NextRequest) {
  const session = await getCurrentUser();
  if (!session) {
    return NextResponse.json({ success: false, message: 'Unauthenticated' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const caller = {
      role: session.role,
      username: session.username,
      userId: session.userId,
      residentId: session.residentId,
    };

    const targetResidentId = session.role === 'RESIDENT' ? session.residentId : body.residentId;
    if (!targetResidentId) {
      return NextResponse.json(
        { success: false, code: 'ERR_MANDATORY', message: 'Resident identifier is required' },
        { status: 400 }
      );
    }

    const result = await submitLeave(caller, {
      residentId: targetResidentId,
      passType: body.passType,
      fromDate: body.fromDate,
      toDate: body.toDate,
      outTime: body.outTime,
      inTime: body.inTime,
      reason: body.reason,
    });

    if (!result.success) {
      const status = result.code === 'DENIED' ? 403 : 400;
      return NextResponse.json(result, { status });
    }

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error('Leave submit API error:', error);
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}
