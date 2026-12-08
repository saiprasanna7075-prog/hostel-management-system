import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import {
  getUsers,
  createUser,
  updateUserStatus,
  resetUserPassword,
  bulkProvisionStudentAccounts,
  getUnprovisionedResidents,
} from '@/services/userService';

export async function GET() {
  const session = await getCurrentUser();
  if (!session) {
    return NextResponse.json({ success: false, message: 'Unauthenticated' }, { status: 401 });
  }

  if (session.role !== 'ADMIN' && session.role !== 'WARDEN') {
    return NextResponse.json(
      { success: false, code: 'DENIED', message: 'Unauthorized: Staff access required' },
      { status: 403 }
    );
  }

  const [users, unprovisionedResidents] = await Promise.all([
    getUsers(),
    getUnprovisionedResidents(),
  ]);

  return NextResponse.json({ success: true, users, unprovisionedResidents });
}

export async function POST(req: NextRequest) {
  const session = await getCurrentUser();
  if (!session) {
    return NextResponse.json({ success: false, message: 'Unauthenticated' }, { status: 401 });
  }

  if (session.role !== 'ADMIN') {
    return NextResponse.json(
      { success: false, code: 'DENIED', message: 'Unauthorized: Administrator access required' },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();

    // Check for bulk provisioning action
    if (body.action === 'BULK_PROVISION') {
      const result = await bulkProvisionStudentAccounts(session, body.defaultPassword);
      return NextResponse.json(result);
    }

    const result = await createUser(session, body);

    if (!result.success) {
      const status = result.code === 'DENIED' ? 403 : result.code === 'ERR_DUPLICATE' ? 409 : 400;
      return NextResponse.json(result, { status });
    }

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error('Create user API error:', error);
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  const session = await getCurrentUser();
  if (!session) {
    return NextResponse.json({ success: false, message: 'Unauthenticated' }, { status: 401 });
  }

  if (session.role !== 'ADMIN') {
    return NextResponse.json(
      { success: false, code: 'DENIED', message: 'Unauthorized: Administrator access required' },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();

    // Check for password reset action
    if (body.action === 'RESET_PASSWORD') {
      const { userId, newPassword } = body;
      const result = await resetUserPassword(session, userId, newPassword);
      if (!result.success) {
        const respStatus = result.code === 'DENIED' ? 403 : result.code === 'NOT_FOUND' ? 404 : 400;
        return NextResponse.json(result, { status: respStatus });
      }
      return NextResponse.json(result);
    }

    const { userId, status } = body;
    const result = await updateUserStatus(session, userId, status);

    if (!result.success) {
      const respStatus = result.code === 'DENIED' ? 403 : result.code === 'NOT_FOUND' ? 404 : 400;
      return NextResponse.json(result, { status: respStatus });
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error('Update user API error:', error);
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}
