import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getResidentById, updateResident } from '@/services/residentService';
import { getWardenScope } from '@/services/wardenScopeService';

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getCurrentUser();
  if (!session) {
    return NextResponse.json({ success: false, message: 'Unauthenticated' }, { status: 401 });
  }

  // Resident can only view their own profile (NEG-06)
  if (session.role === 'RESIDENT' && session.residentId !== params.id) {
    return NextResponse.json(
      { success: false, code: 'DENIED', message: 'Residents cannot access another resident\'s personal information' },
      { status: 403 }
    );
  }

  const resident = await getResidentById(params.id);
  if (!resident) {
    return NextResponse.json({ success: false, message: 'Resident not found' }, { status: 404 });
  }

  // Warden can only inspect students residing inside their assigned block(s)/building(s)
  if (session.role === 'WARDEN') {
    const scope = await getWardenScope(session.userId);
    const activeBlockId = resident.allocations.find((a) => a.status === 'ACTIVE')?.bed?.room?.floor?.blockId;
    if (!activeBlockId || !scope.allowedBlockIds.includes(activeBlockId)) {
      return NextResponse.json(
        {
          success: false,
          code: 'DENIED',
          message: 'Access Denied: This student does not belong to your assigned block or building',
        },
        { status: 403 }
      );
    }
  }

  return NextResponse.json({ success: true, resident });
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getCurrentUser();
  if (!session) {
    return NextResponse.json({ success: false, message: 'Unauthenticated' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const result = await updateResident(
      { role: session.role, username: session.username, userId: session.userId },
      params.id,
      body
    );

    if (!result.success) {
      const status = result.code === 'DENIED' ? 403 : result.code === 'NOT_FOUND' ? 404 : 400;
      return NextResponse.json(result, { status });
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error('Update resident API error:', error);
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}
