import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getVisitors, recordVisitor } from '@/services/visitorService';
import { getWardenScope } from '@/services/wardenScopeService';

export async function GET(req: NextRequest) {
  const session = await getCurrentUser();
  if (!session) {
    return NextResponse.json({ success: false, message: 'Unauthenticated' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const search = searchParams.get('search') || undefined;

  const residentId = session.role === 'RESIDENT' ? (session.residentId || 'NONE') : (searchParams.get('residentId') || undefined);

  let allowedBlockIds: string[] | undefined;
  if (session.role === 'WARDEN') {
    const scope = await getWardenScope(session.userId);
    allowedBlockIds = scope.allowedBlockIds;
  }

  const visitors = await getVisitors({ residentId, search, allowedBlockIds });
  return NextResponse.json({ success: true, visitors });
}

export async function POST(req: NextRequest) {
  const session = await getCurrentUser();
  if (!session) {
    return NextResponse.json({ success: false, message: 'Unauthenticated' }, { status: 401 });
  }

  if (session.role === 'RESIDENT') {
    return NextResponse.json(
      { success: false, code: 'DENIED', message: 'Unauthorized: Resident accounts cannot record visitor entries' },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const staff = { role: session.role, username: session.username, userId: session.userId };

    const result = await recordVisitor(staff, body);

    if (!result.success) {
      const status = result.code === 'DENIED' ? 403 : result.code === 'RESIDENT_NOT_FOUND' ? 404 : 400;
      return NextResponse.json(result, { status });
    }

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error('Visitor record API error:', error);
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}
