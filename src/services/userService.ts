import prisma from '@/lib/prisma';
import { hashPassword, type UserSession } from '@/lib/auth';
import { auditLog } from './auditService';
import { assignWardenScopes } from './wardenScopeService';

export async function createUser(
  admin: UserSession,
  data: {
    username: string;
    password: string;
    role: 'ADMIN' | 'WARDEN' | 'RESIDENT';
    name: string;
    email?: string;
    phone?: string;
    residentId?: string;
    assignments?: Array<{ hostelId?: string | null; blockId?: string | null }>;
  }
) {
  if (admin.role !== 'ADMIN') {
    return { success: false, code: 'DENIED', message: 'Unauthorized: Administrator privileges required' };
  }

  if (!data.username || !data.password || !data.name) {
    return { success: false, code: 'ERR_MANDATORY', message: 'Username, password and name are mandatory' };
  }

  const existing = await prisma.user.findUnique({
    where: { username: data.username.trim() },
  });
  if (existing) {
    return { success: false, code: 'ERR_DUPLICATE', message: 'Username already in use' };
  }

  const normalizedEmail = data.email ? data.email.trim().toLowerCase() : null;
  if (normalizedEmail) {
    const existingEmail = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existingEmail) {
      return { success: false, code: 'ERR_DUPLICATE', message: `Email '${normalizedEmail}' is already linked to another login` };
    }
  }

  if (data.residentId) {
    const existingResidentUser = await prisma.user.findUnique({ where: { residentId: data.residentId } });
    if (existingResidentUser) {
      return { success: false, code: 'ERR_DUPLICATE', message: 'This resident already has a login account' };
    }
  }

  const passwordHash = await hashPassword(data.password);
  const user = await prisma.user.create({
    data: {
      username: data.username.trim(),
      passwordHash,
      role: data.role,
      name: data.name.trim(),
      email: normalizedEmail,
      phone: data.phone ? data.phone.trim() : null,
      residentId: data.residentId || null,
      status: 'ACTIVE',
    },
  });

  await auditLog({
    userId: admin.userId,
    username: admin.username,
    action: 'CREATE_USER',
    entityType: 'User',
    entityId: user.id,
    newValue: { username: user.username, role: user.role, name: user.name },
  });

  if (data.role === 'WARDEN' && data.assignments && data.assignments.length > 0) {
    await assignWardenScopes(admin, {
      wardenUserId: user.id,
      assignments: data.assignments,
    });
  }

  return {
    success: true,
    code: 'SUCCESS',
    message: `User account '${user.username}' created successfully as ${user.role}`,
    user: { id: user.id, username: user.username, role: user.role, name: user.name },
  };
}

export async function updateUserStatus(
  admin: UserSession,
  userId: string,
  status: 'ACTIVE' | 'INACTIVE'
) {
  if (admin.role !== 'ADMIN') {
    return { success: false, code: 'DENIED', message: 'Unauthorized: Administrator privileges required' };
  }

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    return { success: false, code: 'NOT_FOUND', message: 'User not found' };
  }

  // Prevent self-deactivation of logged in admin
  if (admin.userId === userId && status === 'INACTIVE') {
    return { success: false, code: 'DENIED', message: 'Administrator cannot deactivate their own account' };
  }

  const updated = await prisma.user.update({
    where: { id: userId },
    data: { status },
  });

  await auditLog({
    userId: admin.userId,
    username: admin.username,
    action: 'USER_STATUS_CHANGE',
    entityType: 'User',
    entityId: userId,
    previousValue: { status: user.status },
    newValue: { status },
  });

  return {
    success: true,
    code: 'SUCCESS',
    message: `Account status updated to ${status}`,
    user: updated,
  };
}

export async function getUsers() {
  return prisma.user.findMany({
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      username: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      status: true,
      createdAt: true,
      resident: {
        select: {
          id: true,
          studentId: true,
          department: true,
          course: true,
        },
      },
      wardenAssignments: {
        select: {
          id: true,
          hostelId: true,
          blockId: true,
          hostel: { select: { id: true, name: true, code: true } },
          block: {
            select: {
              id: true,
              name: true,
              code: true,
              gender: true,
              hostelId: true,
              hostel: { select: { id: true, name: true, code: true } },
            },
          },
        },
      },
    },
  });
}

export async function resetUserPassword(
  admin: UserSession,
  userId: string,
  newPassword: string
) {
  if (admin.role !== 'ADMIN') {
    return { success: false, code: 'DENIED', message: 'Unauthorized: Administrator privileges required' };
  }

  if (!newPassword || newPassword.trim().length < 6) {
    return { success: false, code: 'ERR_VALIDATION', message: 'Password must be at least 6 characters long' };
  }

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    return { success: false, code: 'NOT_FOUND', message: 'User not found' };
  }

  const passwordHash = await hashPassword(newPassword.trim());
  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash },
  });

  await auditLog({
    userId: admin.userId,
    username: admin.username,
    action: 'RESET_PASSWORD',
    entityType: 'User',
    entityId: userId,
    newValue: { username: user.username, role: user.role },
  });

  return {
    success: true,
    code: 'SUCCESS',
    message: `Password for '${user.username}' (${user.role}) has been reset successfully`,
  };
}

export async function getUnprovisionedResidents() {
  return prisma.resident.findMany({
    where: { user: null },
    select: {
      id: true,
      studentId: true,
      name: true,
      email: true,
      phone: true,
      department: true,
      course: true,
    },
    orderBy: { studentId: 'asc' },
  });
}

export async function bulkProvisionStudentAccounts(
  admin: UserSession,
  defaultPassword = 'Student@123'
) {
  if (admin.role !== 'ADMIN') {
    return { success: false, code: 'DENIED', message: 'Unauthorized: Administrator privileges required' };
  }

  const residentsWithoutAccount = await prisma.resident.findMany({
    where: { user: null },
  });

  if (residentsWithoutAccount.length === 0) {
    return {
      success: true,
      code: 'SUCCESS',
      message: 'All registered students already have active login credentials!',
      count: 0,
      provisioned: [],
    };
  }

  const passwordHash = await hashPassword(defaultPassword);
  const provisioned = [];

  for (const resident of residentsWithoutAccount) {
    let baseUsername = resident.studentId.trim().toLowerCase();
    let username = baseUsername;
    const exists = await prisma.user.findUnique({ where: { username } });
    if (exists) {
      username = `${baseUsername}_${resident.id.slice(-4)}`;
    }

    const user = await prisma.user.create({
      data: {
        username,
        passwordHash,
        role: 'RESIDENT',
        status: 'ACTIVE',
        name: resident.name,
        email: resident.email,
        phone: resident.phone,
        residentId: resident.id,
      },
    });

    provisioned.push({
      userId: user.id,
      residentId: resident.id,
      studentId: resident.studentId,
      name: resident.name,
      username: user.username,
      email: resident.email,
      defaultPassword,
    });
  }

  await auditLog({
    userId: admin.userId,
    username: admin.username,
    action: 'BULK_STUDENT_PROVISION',
    entityType: 'User',
    entityId: admin.userId,
    newValue: { count: provisioned.length },
  });

  return {
    success: true,
    code: 'SUCCESS',
    message: `Successfully provisioned login credentials for ${provisioned.length} student(s)!`,
    count: provisioned.length,
    defaultPassword,
    provisioned,
  };
}
