import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getFeeRecords, createFeeRecord } from '@/services/feeService';
import { getWardenScope } from '@/services/wardenScopeService';

export async function GET(req: NextRequest) {
  const session = await getCurrentUser();
  if (!session) {
    return NextResponse.json({ success: false, message: 'Unauthenticated' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const status = searchParams.get('status') || undefined;

  // Residents only see their own fees
  const residentId = session.role === 'RESIDENT' ? (session.residentId || 'NONE') : (searchParams.get('residentId') || undefined);

  let allowedBlockIds: string[] | undefined;
  if (session.role === 'WARDEN') {
    const scope = await getWardenScope(session.userId);
    allowedBlockIds = scope.allowedBlockIds;
  }

  const feeRecords = await getFeeRecords({ residentId, status, allowedBlockIds });
  return NextResponse.json({ success: true, feeRecords });
}

export async function POST(req: NextRequest) {
  const session = await getCurrentUser();
  if (!session) {
    return NextResponse.json({ success: false, message: 'Unauthenticated' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const staff = { role: session.role, username: session.username, userId: session.userId };
    const result = await createFeeRecord(staff, body);

    if (!result.success) {
      const status = result.code === 'DENIED' ? 403 : 400;
      return NextResponse.json(result, { status });
    }

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error('Create fee API error:', error);
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}
