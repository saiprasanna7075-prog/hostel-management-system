import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getResidents, registerResident } from '@/services/residentService';

export async function GET(req: NextRequest) {
  const session = await getCurrentUser();
  if (!session) {
    return NextResponse.json({ success: false, message: 'Unauthenticated' }, { status: 401 });
  }

  // Resident role can only access their own record
  if (session.role === 'RESIDENT') {
    if (!session.residentId) {
      return NextResponse.json({ success: false, message: 'No resident record associated' }, { status: 404 });
    }
    const resident = await getResidents({ search: session.username });
    return NextResponse.json({ success: true, residents: resident });
  }

  const { searchParams } = new URL(req.url);
  const search = searchParams.get('search') || undefined;
  const department = searchParams.get('department') || undefined;
  const eligibilityStatus = searchParams.get('eligibilityStatus') || undefined;
  const status = searchParams.get('status') || undefined;

  const residents = await getResidents({ search, department, eligibilityStatus, status });
  return NextResponse.json({ success: true, residents });
}

export async function POST(req: NextRequest) {
  const session = await getCurrentUser();
  if (!session) {
    return NextResponse.json({ success: false, message: 'Unauthenticated' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const result = await registerResident(
      { role: session.role, username: session.username, userId: session.userId },
      body
    );

    if (!result.success) {
      const status = result.code === 'DENIED' ? 403 : result.code === 'ERR_DUPLICATE' ? 409 : 400;
      return NextResponse.json(result, { status });
    }

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error('Resident registration API error:', error);
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}
