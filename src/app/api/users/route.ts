import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import prisma from '@/lib/prisma';
import {
  getUsers,
  createUser,
  updateUserStatus,
  resetUserPassword,
  bulkProvisionStudentAccounts,
  getUnprovisionedResidents,
} from '@/services/userService';
import { assignWardenScopes, getWardenScope } from '@/services/wardenScopeService';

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

  const [allUsers, unprovisionedResidents, buildings] = await Promise.all([
    getUsers(),
    getUnprovisionedResidents(),
    prisma.hostel.findMany({
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        code: true,
        blocks: {
          orderBy: { name: 'asc' },
          select: { id: true, name: true, code: true, gender: true, hostelId: true },
        },
      },
    }),
  ]);

  let users = allUsers;
  let scopedUnprovisioned = unprovisionedResidents;

  // If a Warden views /api/users, only expose resident users inside their assigned blocks
  if (session.role === 'WARDEN') {
    const scope = await getWardenScope(session.userId);
    const allowedStudents = await prisma.resident.findMany({
      where: {
        allocations: {
          some: {
            status: 'ACTIVE',
            bed: { room: { floor: { blockId: { in: scope.allowedBlockIds } } } },
          },
        },
      },
      select: { id: true },
    });
    const allowedResidentIds = new Set(allowedStudents.map((s) => s.id));
    users = allUsers.filter(
      (u) => u.id === session.userId || (u.role === 'RESIDENT' && u.resident?.id && allowedResidentIds.has(u.resident.id))
    );
    scopedUnprovisioned = [];
  }

  return NextResponse.json({
    success: true,
    users,
    unprovisionedResidents: scopedUnprovisioned,
    buildings: session.role === 'ADMIN' ? buildings : [],
  });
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
  } catch (error: any) {
    console.error('Create user API error:', error);
    if (error?.code === 'P2002') {
      return NextResponse.json(
        { success: false, code: 'ERR_DUPLICATE', message: 'A user with that username, email, or resident profile already exists.' },
        { status: 409 }
      );
    }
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

    // Admin-only: assign a Warden to Building(s) and/or Block(s)
    if (body.action === 'ASSIGN_WARDEN') {
      const { userId, assignments } = body;
      const result = await assignWardenScopes(session, {
        wardenUserId: userId,
        assignments: Array.isArray(assignments) ? assignments : [],
      });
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
