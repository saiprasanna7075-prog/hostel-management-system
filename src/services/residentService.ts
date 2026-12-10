import prisma from '@/lib/prisma';
import type { UserSession } from '@/lib/auth';
import { auditLog } from './auditService';
import { hashPassword } from '@/lib/auth';

export interface RegisterResidentInput {
  studentId: string;
  name: string;
  email: string;
  phone: string;
  department: string;
  course: string;
  gender?: string;
  emergencyContact?: string;
  eligibilityStatus?: 'ELIGIBLE' | 'INELIGIBLE';
  createUserAccount?: boolean;
  initialPassword?: string;
}

export async function registerResident(
  staff: { role: string; username: string; userId?: string },
  data: RegisterResidentInput
) {
  // Authorization check
  if (staff.role !== 'WARDEN' && staff.role !== 'ADMIN') {
    return {
      success: false,
      code: 'DENIED',
      message: 'Unauthorized: Only Warden or Admin can register residents',
    };
  }

  // Mandatory fields validation (WB-RR-01, FR-18)
  if (!data.name || data.name.trim() === '') {
    return { success: false, code: 'ERR_MANDATORY', message: 'Resident name is mandatory', field: 'name' };
  }
  if (!data.studentId || data.studentId.trim() === '') {
    return { success: false, code: 'ERR_MANDATORY', message: 'Student ID is mandatory', field: 'studentId' };
  }
  if (!data.email || data.email.trim() === '') {
    return { success: false, code: 'ERR_MANDATORY', message: 'Email address is mandatory', field: 'email' };
  }
  if (!data.phone || data.phone.trim() === '') {
    return { success: false, code: 'ERR_MANDATORY', message: 'Phone number is mandatory', field: 'phone' };
  }
  if (!data.department || data.department.trim() === '') {
    return { success: false, code: 'ERR_MANDATORY', message: 'Department is mandatory', field: 'department' };
  }
  if (!data.course || data.course.trim() === '') {
    return { success: false, code: 'ERR_MANDATORY', message: 'Course is mandatory', field: 'course' };
  }

  // Duplicate checks (WB-RR-02, NEG-07)
  const existingById = await prisma.resident.findUnique({
    where: { studentId: data.studentId.trim() },
  });
  if (existingById) {
    return {
      success: false,
      code: 'ERR_DUPLICATE',
      message: `Resident with ID '${data.studentId}' already exists`,
    };
  }

  const existingByEmail = await prisma.resident.findUnique({
    where: { email: data.email.trim().toLowerCase() },
  });
  if (existingByEmail) {
    return {
      success: false,
      code: 'ERR_DUPLICATE',
      message: `Resident with email '${data.email}' already exists`,
    };
  }

  if (data.createUserAccount !== false) {
    const candidateUsername = data.studentId.trim().toLowerCase();
    const candidateEmail = data.email.trim().toLowerCase();
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [{ username: candidateUsername }, { email: candidateEmail }],
      },
    });
    if (existingUser) {
      return {
        success: false,
        code: 'ERR_DUPLICATE',
        message: `A user login account with username '${candidateUsername}' or email '${candidateEmail}' already exists.`,
      };
    }
  }

  // Transaction to create resident and optional user account
  const result = await prisma.$transaction(async (tx) => {
    const resident = await tx.resident.create({
      data: {
        studentId: data.studentId.trim(),
        name: data.name.trim(),
        email: data.email.trim().toLowerCase(),
        phone: data.phone.trim(),
        department: data.department.trim(),
        course: data.course.trim(),
        gender: data.gender || 'MALE',
        emergencyContact: data.emergencyContact || null,
        eligibilityStatus: data.eligibilityStatus || 'ELIGIBLE',
        status: 'ACTIVE',
      },
    });

    let createdUser = null;
    if (data.createUserAccount !== false) {
      const username = data.studentId.trim().toLowerCase();
      const defaultPassword = data.initialPassword || 'Student@123';
      const passwordHash = await hashPassword(defaultPassword);

      createdUser = await tx.user.create({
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
    }

    return { resident, user: createdUser };
  });

  // Audit log
  await auditLog({
    userId: staff.userId,
    username: staff.username,
    action: 'RESIDENT_REGISTRATION',
    entityType: 'Resident',
    entityId: result.resident.id,
    newValue: { studentId: result.resident.studentId, name: result.resident.name, email: result.resident.email },
  });

  return {
    success: true,
    code: 'SUCCESS',
    message: 'Resident registered successfully',
    resident: result.resident,
    user: result.user,
  };
}

export async function updateResident(
  staff: { role: string; username: string; userId?: string },
  residentId: string,
  data: Partial<RegisterResidentInput> & { status?: string; eligibilityStatus?: string }
) {
  // Authorization check (WB-UP-01)
  if (staff.role !== 'WARDEN' && staff.role !== 'ADMIN') {
    return {
      success: false,
      code: 'DENIED',
      message: 'Unauthorized: Resident accounts cannot modify resident records',
    };
  }

  const existing = await prisma.resident.findUnique({
    where: { id: residentId },
  });
  if (!existing) {
    return { success: false, code: 'NOT_FOUND', message: 'Resident record not found' };
  }

  const updated = await prisma.resident.update({
    where: { id: residentId },
    data: {
      name: data.name !== undefined ? data.name.trim() : undefined,
      phone: data.phone !== undefined ? data.phone.trim() : undefined,
      department: data.department !== undefined ? data.department.trim() : undefined,
      course: data.course !== undefined ? data.course.trim() : undefined,
      gender: data.gender !== undefined ? data.gender : undefined,
      emergencyContact: data.emergencyContact !== undefined ? data.emergencyContact : undefined,
      eligibilityStatus: data.eligibilityStatus !== undefined ? data.eligibilityStatus : undefined,
      status: data.status !== undefined ? data.status : undefined,
    },
  });

  // Audit log with previous and new values (WB-UP-02, WB-NF-03)
  await auditLog({
    userId: staff.userId,
    username: staff.username,
    action: 'RESIDENT_UPDATE',
    entityType: 'Resident',
    entityId: residentId,
    previousValue: existing,
    newValue: updated,
  });

  return {
    success: true,
    code: 'SUCCESS',
    message: 'Resident updated successfully',
    resident: updated,
  };
}

export async function getResidents(filters?: {
  search?: string;
  department?: string;
  eligibilityStatus?: string;
  status?: string;
  allowedBlockIds?: string[];
}) {
  const where: any = {};

  if (filters?.search) {
    const s = filters.search.trim();
    where.OR = [
      { name: { contains: s, mode: 'insensitive' } },
      { studentId: { contains: s, mode: 'insensitive' } },
      { email: { contains: s, mode: 'insensitive' } },
      { phone: { contains: s, mode: 'insensitive' } },
    ];
  }

  if (filters?.department) where.department = filters.department;
  if (filters?.eligibilityStatus) where.eligibilityStatus = filters.eligibilityStatus;
  if (filters?.status) where.status = filters.status;
  if (filters?.allowedBlockIds !== undefined) {
    where.allocations = {
      some: {
        status: 'ACTIVE',
        bed: {
          room: {
            floor: {
              blockId: { in: filters.allowedBlockIds },
            },
          },
        },
      },
    };
  }

  return prisma.resident.findMany({
    where,
    orderBy: { studentId: 'asc' },
    include: {
      allocations: {
        where: { status: 'ACTIVE' },
        include: {
          bed: {
            include: {
              room: {
                include: {
                  floor: {
                    include: {
                      block: {
                        include: {
                          hostel: true,
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
      feeRecords: true,
    },
  });
}

export async function getResidentById(id: string) {
  return prisma.resident.findUnique({
    where: { id },
    include: {
      allocations: {
        orderBy: { allocationDate: 'desc' },
        include: {
          bed: {
            include: {
              room: {
                include: {
                  floor: {
                    include: {
                      block: {
                        include: {
                          hostel: true,
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
      feeRecords: {
        orderBy: { createdAt: 'desc' },
        include: { payments: true },
      },
      leaveRequests: {
        orderBy: { createdAt: 'desc' },
      },
      complaints: {
        orderBy: { createdAt: 'desc' },
      },
      maintenanceRequests: {
        orderBy: { createdAt: 'desc' },
      },
      visitors: {
        orderBy: { visitDate: 'desc' },
      },
    },
  });
}
