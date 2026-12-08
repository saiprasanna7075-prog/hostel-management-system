import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getStudentSelectableBlocks, chooseStudentBed } from '@/services/studentBlockService';

export async function GET() {
  const session = await getCurrentUser();
  if (!session) {
    return NextResponse.json({ success: false, message: 'Unauthenticated' }, { status: 401 });
  }

  const result = await getStudentSelectableBlocks(session);
  if (!result.success) {
    const status = result.code === 'DENIED' ? 403 : result.code === 'NOT_FOUND' ? 404 : 400;
    return NextResponse.json(result, { status });
  }

  return NextResponse.json(result);
}

export async function POST(req: NextRequest) {
  const session = await getCurrentUser();
  if (!session) {
    return NextResponse.json({ success: false, message: 'Unauthenticated' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const result = await chooseStudentBed(session, body.bedId);

    if (!result.success) {
      const status =
        result.code === 'DENIED' || result.code === 'ERR_GENDER_RESTRICTED' || result.code === 'NOT_ELIGIBLE'
          ? 403
          : result.code === 'BED_OCCUPIED' || result.code === 'ERR_ALREADY_ALLOCATED'
          ? 409
          : result.code === 'NOT_FOUND'
          ? 404
          : 400;
      return NextResponse.json(result, { status });
    }

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error('Choose block API error:', error);
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}
