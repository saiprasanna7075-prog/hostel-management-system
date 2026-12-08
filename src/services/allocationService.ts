import prisma from '@/lib/prisma';
import { auditLog } from './auditService';
import { notify } from './notificationService';

export interface AllocationResult {
  success: boolean;
  code:
    | 'SUCCESS'
    | 'DENIED'
    | 'NOT_ELIGIBLE'
    | 'BED_NOT_FOUND'
    | 'BED_OCCUPIED'
    | 'NO_ACTIVE_ALLOCATION'
    | 'ALREADY_CHECKED_IN'
    | 'ERROR';
  message: string;
  allocation?: any;
}

/**
 * Bed Allocation Unit conforming to FR-06, FR-07, and WB-AL-01..06
 */
export async function allocateBed(
  staff: { role: string; username: string; userId?: string },
  residentId: string,
  bedId: string,
  notes?: string
): Promise<AllocationResult> {
  // Decision 1: caller not in {WARDEN, ADMIN}? (WB-AL-01)
  if (staff.role !== 'WARDEN' && staff.role !== 'ADMIN') {
    return {
      success: false,
      code: 'DENIED',
      message: 'Unauthorized: Bed allocation requires Warden or Admin privileges',
    };
  }

  // Lookup resident
  const resident = await prisma.resident.findUnique({
    where: { id: residentId },
    include: {
      user: true,
      allocations: { where: { status: 'ACTIVE' } },
    },
  });

  // Decision 2: resident missing? (WB-AL-02)
  if (!resident) {
    return {
      success: false,
      code: 'NOT_ELIGIBLE',
      message: 'Resident does not exist or is not eligible for allocation',
    };
  }

  // Decision 3: resident not ELIGIBLE? (WB-AL-03)
  if (resident.eligibilityStatus !== 'ELIGIBLE') {
    return {
      success: false,
      code: 'NOT_ELIGIBLE',
      message: 'Resident is marked as INELIGIBLE for hostel allocation',
    };
  }

  // Check if resident already has an active allocation
  if (resident.allocations.length > 0) {
    return {
      success: false,
      code: 'NOT_ELIGIBLE',
      message: 'Resident already has an active bed allocation in the hostel',
    };
  }

  // Lookup bed
  const bed = await prisma.bed.findUnique({
    where: { id: bedId },
    include: {
      room: {
        include: { floor: { include: { block: true } } },
      },
      allocations: {
        where: { status: 'ACTIVE' },
      },
    },
  });

  // Decision 4: bed not found? (WB-AL-04)
  if (!bed) {
    return {
      success: false,
      code: 'BED_NOT_FOUND',
      message: 'Specified bed does not exist in the hostel structure',
    };
  }

  // Decision 5: bed already allocated / occupied? (WB-AL-05)
  if (bed.allocations.length > 0 || bed.configuredStatus === 'UNAVAILABLE') {
    return {
      success: false,
      code: 'BED_OCCUPIED',
      message: 'Bed is currently occupied or unavailable for allocation',
    };
  }

  // Path 6: Execute transaction with activeBedId unique constraint (WB-AL-06, WB-NF-02)
  try {
    const allocation = await prisma.$transaction(async (tx) => {
      // Re-verify inside transaction to prevent race conditions
      const raceCheck = await tx.allocation.findFirst({
        where: { bedId, status: 'ACTIVE' },
      });
      if (raceCheck) {
        throw new Error('CONCURRENT_ALLOCATION_CONFLICT');
      }

      const created = await tx.allocation.create({
        data: {
          residentId: resident.id,
          bedId: bed.id,
          activeBedId: bed.id, // Enforces database-level uniqueness
          status: 'ACTIVE',
          allocatedBy: staff.username,
          notes: notes || null,
        },
      });

      return created;
    });

    // Audit trail (WB-NF-03, FR-20)
    await auditLog({
      userId: staff.userId,
      username: staff.username,
      action: 'ALLOCATION',
      entityType: 'Allocation',
      entityId: allocation.id,
      previousValue: { bedId, status: 'AVAILABLE' },
      newValue: { bedId, residentId: resident.id, status: 'ACTIVE' },
    });

    // In-app notification for resident
    if (resident.user?.id) {
      await notify({
        userId: resident.user.id,
        title: 'Bed Allocation Confirmed',
        message: `You have been allocated Bed ${bed.bedNumber} in Room ${bed.room.roomNumber} (${bed.room.floor.block.name}).`,
        type: 'SUCCESS',
        link: '/dashboard',
      });
    }

    return {
      success: true,
      code: 'SUCCESS',
      message: `Bed ${bed.bedNumber} in Room ${bed.room.roomNumber} allocated successfully to ${resident.name}`,
      allocation,
    };
  } catch (error: any) {
    // Unique constraint violation (e.g., SQLite P2002) or concurrency conflict
    if (error.code === 'P2002' || error.message === 'CONCURRENT_ALLOCATION_CONFLICT') {
      return {
        success: false,
        code: 'BED_OCCUPIED',
        message: 'Bed was just allocated by another staff member. Please select an available bed.',
      };
    }
    return {
      success: false,
      code: 'ERROR',
      message: 'Failed to complete allocation due to database transaction error',
    };
  }
}

/**
 * Check-In Unit conforming to FR-08 and WB-CI-01..03
 */
export async function checkIn(
  staff: { role: string; username: string; userId?: string },
  allocationId: string
): Promise<AllocationResult> {
  // Decision 1: caller not in {WARDEN, ADMIN}?
  if (staff.role !== 'WARDEN' && staff.role !== 'ADMIN') {
    return {
      success: false,
      code: 'DENIED',
      message: 'Unauthorized: Resident check-in requires staff access',
    };
  }

  // Lookup allocation
  const allocation = await prisma.allocation.findUnique({
    where: { id: allocationId },
    include: {
      resident: { include: { user: true } },
      bed: { include: { room: true } },
    },
  });

  // Decision 2: allocation missing or not ACTIVE? (WB-CI-01, TC-10, NEG-05)
  if (!allocation || allocation.status !== 'ACTIVE') {
    return {
      success: false,
      code: 'NO_ACTIVE_ALLOCATION',
      message: 'No active allocation found for check-in',
    };
  }

  // Decision 3: already checked in? (WB-CI-03)
  if (allocation.checkInDate !== null) {
    return {
      success: false,
      code: 'ALREADY_CHECKED_IN',
      message: `Resident is already checked in since ${allocation.checkInDate.toISOString()}`,
    };
  }

  // Path 4: Valid check-in (WB-CI-02, TC-09)
  const updated = await prisma.allocation.update({
    where: { id: allocationId },
    data: { checkInDate: new Date() },
  });

  await auditLog({
    userId: staff.userId,
    username: staff.username,
    action: 'CHECK_IN',
    entityType: 'Allocation',
    entityId: allocationId,
    previousValue: { checkInDate: null },
    newValue: { checkInDate: updated.checkInDate },
  });

  if (allocation.resident.user?.id) {
    await notify({
      userId: allocation.resident.user.id,
      title: 'Hostel Check-In Completed',
      message: `Your check-in for Room ${allocation.bed.room.roomNumber} Bed ${allocation.bed.bedNumber} has been verified.`,
      type: 'INFO',
    });
  }

  return {
    success: true,
    code: 'SUCCESS',
    message: `Check-in recorded successfully for ${allocation.resident.name}`,
    allocation: updated,
  };
}

/**
 * Check-Out Unit conforming to FR-09 and WB-CO-01..04
 */
export async function checkOut(
  staff: { role: string; username: string; userId?: string },
  allocationId: string
): Promise<AllocationResult> {
  // Decision 1: caller not in {WARDEN, ADMIN}? (WB-CO-01)
  if (staff.role !== 'WARDEN' && staff.role !== 'ADMIN') {
    return {
      success: false,
      code: 'DENIED',
      message: 'Unauthorized: Resident check-out requires staff access',
    };
  }

  // Lookup allocation
  const allocation = await prisma.allocation.findUnique({
    where: { id: allocationId },
    include: {
      resident: { include: { user: true } },
      bed: { include: { room: true } },
    },
  });

  // Decision 2: allocation missing? (WB-CO-02)
  if (!allocation) {
    return {
      success: false,
      code: 'NO_ACTIVE_ALLOCATION',
      message: 'Allocation record not found',
    };
  }

  // Decision 3: allocation already closed? (WB-CO-03)
  if (allocation.status !== 'ACTIVE') {
    return {
      success: false,
      code: 'NO_ACTIVE_ALLOCATION',
      message: 'Allocation is already closed or inactive',
    };
  }

  // Path 4: Valid check-out - release bed and close allocation (WB-CO-04, TC-11, TC-12)
  const updated = await prisma.allocation.update({
    where: { id: allocationId },
    data: {
      status: 'CLOSED',
      activeBedId: null, // Frees the bed in SQLite unique index
      checkOutDate: new Date(),
    },
  });

  await auditLog({
    userId: staff.userId,
    username: staff.username,
    action: 'CHECK_OUT',
    entityType: 'Allocation',
    entityId: allocationId,
    previousValue: { status: 'ACTIVE', bedId: allocation.bedId },
    newValue: { status: 'CLOSED', checkOutDate: updated.checkOutDate, bedStatus: 'AVAILABLE' },
  });

  if (allocation.resident.user?.id) {
    await notify({
      userId: allocation.resident.user.id,
      title: 'Hostel Check-Out Completed',
      message: `Your check-out from Room ${allocation.bed.room.roomNumber} Bed ${allocation.bed.bedNumber} has been finalized.`,
      type: 'INFO',
    });
  }

  return {
    success: true,
    code: 'SUCCESS',
    message: `Check-out completed for ${allocation.resident.name}. Bed ${allocation.bed.bedNumber} is now AVAILABLE.`,
    allocation: updated,
  };
}

export async function getAllocations(filters?: {
  status?: string;
  residentId?: string;
  bedId?: string;
  allowedBlockIds?: string[];
}) {
  return prisma.allocation.findMany({
    where: {
      ...(filters?.status ? { status: filters.status } : {}),
      ...(filters?.residentId ? { residentId: filters.residentId } : {}),
      ...(filters?.bedId ? { bedId: filters.bedId } : {}),
      ...(filters?.allowedBlockIds !== undefined
        ? { bed: { room: { floor: { blockId: { in: filters.allowedBlockIds } } } } }
        : {}),
    },
    orderBy: { allocationDate: 'desc' },
    include: {
      resident: true,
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
  });
}
