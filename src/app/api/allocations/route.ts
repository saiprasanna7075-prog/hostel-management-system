import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { allocateBed, getAllocations } from '@/services/allocationService';

export async function GET(req: NextRequest) {
  const session = await getCurrentUser();
  if (!session) {
    return NextResponse.json({ success: false, message: 'Unauthenticated' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const status = searchParams.get('status') || undefined;

  // Residents only see their own allocations
  const residentId = session.role === 'RESIDENT' ? (session.residentId || 'NONE') : (searchParams.get('residentId') || undefined);

  const allocations = await getAllocations({ status, residentId });
  return NextResponse.json({ success: true, allocations });
}

export async function POST(req: NextRequest) {
  const session = await getCurrentUser();
  if (!session) {
    return NextResponse.json({ success: false, message: 'Unauthenticated' }, { status: 401 });
  }

  // Resident attempt to allocate bed (NEG-02)
  if (session.role === 'RESIDENT') {
    return NextResponse.json(
      { success: false, code: 'DENIED', message: 'Residents are not authorized to allocate beds' },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const { residentId, bedId, notes } = body;

    const result = await allocateBed(
      { role: session.role, username: session.username, userId: session.userId },
      residentId,
      bedId,
      notes
    );

    if (!result.success) {
      const status =
        result.code === 'DENIED'
          ? 403
          : result.code === 'BED_OCCUPIED'
          ? 409
          : result.code === 'BED_NOT_FOUND' || result.code === 'NOT_ELIGIBLE'
          ? 400
          : 500;
      return NextResponse.json(result, { status });
    }

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error('Allocation API error:', error);
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}
