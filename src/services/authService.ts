import prisma from '@/lib/prisma';
import { verifyPassword, hashPassword, createSessionToken, type UserSession } from '@/lib/auth';
import { auditLog } from './auditService';

export interface LoginResult {
  success: boolean;
  code: 'SUCCESS' | 'ERR_MANDATORY' | 'ERR_INVALID' | 'ERR_INACTIVE';
  message: string;
  role?: string;
  user?: UserSession;
  token?: string;
}

/**
 * Core Login Unit conforming to SRS FR-01, FR-02 and WB-LG-01..06
 */
export async function login(username: string, password: string, ipAddress?: string): Promise<LoginResult> {
  // Decision 1: username empty? (WB-LG-01)
  if (!username || username.trim() === '') {
    return {
      success: false,
      code: 'ERR_MANDATORY',
      message: 'Username is mandatory and cannot be empty',
    };
  }

  // Decision 2: password empty? (WB-LG-02)
  if (!password || password.trim() === '') {
    return {
      success: false,
      code: 'ERR_MANDATORY',
      message: 'Password is mandatory and cannot be empty',
    };
  }

  // Lookup user
  const user = await prisma.user.findUnique({
    where: { username: username.trim() },
    include: { resident: true },
  });

  // Decision 4: user not found? (WB-LG-03)
  if (!user) {
    return {
      success: false,
      code: 'ERR_INVALID',
      message: 'Invalid credentials. Please verify your username and password.',
    };
  }

  // Decision 5: password hash mismatch? (WB-LG-04)
  const isMatch = await verifyPassword(password, user.passwordHash);
  if (!isMatch) {
    return {
      success: false,
      code: 'ERR_INVALID',
      message: 'Invalid credentials. Please verify your username and password.',
    };
  }

  // Decision 6: account inactive? (WB-LG-05)
  if (user.status !== 'ACTIVE') {
    return {
      success: false,
      code: 'ERR_INACTIVE',
      message: 'Your account is deactivated. Please contact the hostel administrator.',
    };
  }

  // Path 6: SUCCESS (WB-LG-06)
  const sessionUser: UserSession = {
    userId: user.id,
    username: user.username,
    role: user.role as 'ADMIN' | 'WARDEN' | 'RESIDENT',
    name: user.name,
    residentId: user.residentId,
  };

  const token = await createSessionToken(sessionUser);

  // Non-blocking audit record
  await auditLog({
    userId: user.id,
    username: user.username,
    action: 'USER_LOGIN',
    entityType: 'User',
    entityId: user.id,
    newValue: { role: user.role, status: user.status },
    ipAddress,
  });

  return {
    success: true,
    code: 'SUCCESS',
    message: 'Login successful',
    role: user.role,
    user: sessionUser,
    token,
  };
}

/**
 * Allows an authenticated user to change their own password after verifying the current one.
 */
export async function changePassword(
  userId: string,
  currentPassword: string,
  newPassword: string
): Promise<{ success: boolean; code: string; message: string }> {
  if (!currentPassword || !currentPassword.trim()) {
    return { success: false, code: 'ERR_MANDATORY', message: 'Current password is required' };
  }
  if (!newPassword || newPassword.trim().length < 6) {
    return {
      success: false,
      code: 'ERR_VALIDATION',
      message: 'New password must be at least 6 characters long',
    };
  }
  if (currentPassword === newPassword) {
    return {
      success: false,
      code: 'ERR_VALIDATION',
      message: 'New password must be different from your current password',
    };
  }

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    return { success: false, code: 'NOT_FOUND', message: 'Account not found' };
  }

  const isMatch = await verifyPassword(currentPassword, user.passwordHash);
  if (!isMatch) {
    return { success: false, code: 'ERR_INVALID', message: 'Current password is incorrect' };
  }

  const passwordHash = await hashPassword(newPassword.trim());
  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash },
  });

  await auditLog({
    userId: user.id,
    username: user.username,
    action: 'PASSWORD_CHANGE',
    entityType: 'User',
    entityId: user.id,
    newValue: { updatedBySelf: true },
  });

  return {
    success: true,
    code: 'SUCCESS',
    message: 'Your password has been updated securely',
  };
}
