import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { checkOutVisitor } from '@/services/visitorService';

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getCurrentUser();
  if (!session) {
    return NextResponse.json({ success: false, message: 'Unauthenticated' }, { status: 401 });
  }

  const staff = { role: session.role, username: session.username, userId: session.userId };
  const result = await checkOutVisitor(staff, params.id);

  if (!result.success) {
    const status = result.code === 'DENIED' ? 403 : result.code === 'NOT_FOUND' ? 404 : 400;
    return NextResponse.json(result, { status });
  }

  return NextResponse.json(result);
}
