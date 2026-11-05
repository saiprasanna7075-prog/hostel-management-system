import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { search } from '@/services/searchService';

export async function GET(req: NextRequest) {
  const session = await getCurrentUser();
  if (!session) {
    return NextResponse.json({ success: false, message: 'Unauthenticated' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const q = searchParams.get('q') || '';

  const result = await search(session, q);

  if (!result.success) {
    const status = result.code === 'DENIED' ? 403 : 400;
    return NextResponse.json(result, { status });
  }

  return NextResponse.json(result);
}
