import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getStudentBlockMates } from '@/services/studentBlockService';

export async function GET() {
  const session = await getCurrentUser();
  if (!session) {
    return NextResponse.json({ success: false, message: 'Unauthenticated' }, { status: 401 });
  }

  if (session.role !== 'RESIDENT') {
    return NextResponse.json(
      { success: false, code: 'DENIED', message: 'This peer directory endpoint is for student accounts only' },
      { status: 403 }
    );
  }

  const result = await getStudentBlockMates(session);
  if (!result.success) {
    const status = result.code === 'DENIED' ? 403 : result.code === 'NOT_FOUND' ? 404 : 400;
    return NextResponse.json(result, { status });
  }

  return NextResponse.json(result);
}
