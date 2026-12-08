import prisma from '@/lib/prisma';
import { verifyPassword, hashPassword, createSessionToken, type UserSession } from '@/lib/auth';
import { auditLog } from './auditService';

export interface LoginResult {
  success: boolean;
  code: 'SUCCESS' | 'ERR_MANDATORY' | 'ERR_INVALID' | 'ERR_INACTIVE' | 'ERR_ROLE_MISMATCH';
  message: string;
  role?: string;
  user?: UserSession;
  token?: string;
}

/**
 * Core Login Unit conforming to SRS FR-01, FR-02 and WB-LG-01..06
 */
export async function login(
  username: string,
  password: string,
  ipAddress?: string,
  expectedRole?: 'ADMIN' | 'WARDEN' | 'RESIDENT'
): Promise<LoginResult> {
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

  // Lookup user by username / Roll Number or email (case-insensitive)
  const identifier = username.trim();
  const user = await prisma.user.findFirst({
    where: {
      OR: [
        { username: { equals: identifier, mode: 'insensitive' } },
        { email: { equals: identifier, mode: 'insensitive' } },
      ],
    },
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

  // Optional Portal Role Guard (ADMIN vs WARDEN vs STUDENT selector)
  if (expectedRole && user.role !== expectedRole) {
    const labelMap: Record<string, string> = {
      ADMIN: 'ADMIN',
      WARDEN: 'WARDEN',
      RESIDENT: 'STUDENT',
    };
    return {
      success: false,
      code: 'ERR_ROLE_MISMATCH',
      message: `This account belongs to ${labelMap[user.role] || user.role}. Please select the ${labelMap[user.role] || user.role} option above to sign in.`,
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

/**
 * First-time Student Account Activation using Roll Number added by Admin/Warden.
 * Enforces that username MUST equal the student's Roll Number (studentId).
 */
export async function activateStudentAccount(input: {
  rollNumber: string;
  email?: string;
  verification?: string;
  password: string;
}): Promise<{
  success: boolean;
  code: string;
  message: string;
  username?: string;
}> {
  const rollNumber = input.rollNumber?.trim();
  const verifyValue = (input.verification || input.email || '').trim().toLowerCase();
  const password = input.password;

  if (!rollNumber) {
    return { success: false, code: 'ERR_MANDATORY', message: 'Roll Number is required' };
  }
  if (!verifyValue) {
    return {
      success: false,
      code: 'ERR_MANDATORY',
      message: 'Please enter your Full Name or Registered Email for verification',
    };
  }
  if (!password || password.trim().length < 6) {
    return {
      success: false,
      code: 'ERR_VALIDATION',
      message: 'Password must be at least 6 characters long',
    };
  }

  const resident = await prisma.resident.findFirst({
    where: { studentId: { equals: rollNumber, mode: 'insensitive' } },
    include: { user: true },
  });

  if (!resident) {
    return {
      success: false,
      code: 'ERR_NOT_FOUND',
      message: 'Roll Number not found in hostel registry. Please ask the Hostel Admin to add your details first.',
    };
  }

  if (resident.status !== 'ACTIVE') {
    return {
      success: false,
      code: 'ERR_INACTIVE',
      message: 'This student record is currently inactive. Please contact the Administrator.',
    };
  }

  if (resident.user) {
    return {
      success: false,
      code: 'ERR_ALREADY_ACTIVATED',
      message: `Password already created for Roll Number ${resident.studentId}. Please sign in.`,
    };
  }

  const matchesEmail = resident.email.trim().toLowerCase() === verifyValue;
  const matchesName = resident.name.trim().toLowerCase() === verifyValue;
  if (!matchesEmail && !matchesName) {
    return {
      success: false,
      code: 'ERR_INVALID',
      message: 'Name or Email does not match the record registered for this Roll Number.',
    };
  }

  const passwordHash = await hashPassword(password.trim());
  const username = resident.studentId.trim();

  const createdUser = await prisma.user.create({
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

  await auditLog({
    userId: createdUser.id,
    username: createdUser.username,
    action: 'STUDENT_SELF_ACTIVATION',
    entityType: 'User',
    entityId: createdUser.id,
    newValue: { rollNumber: resident.studentId, role: 'RESIDENT' },
  });

  return {
    success: true,
    code: 'SUCCESS',
    message: `Account activated! Your login username is your Roll Number: ${createdUser.username}`,
    username: createdUser.username,
  };
}
