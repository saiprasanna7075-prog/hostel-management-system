import prisma from '@/lib/prisma';
import type { UserSession } from '@/lib/auth';
import { auditLog } from './auditService';
import { notify } from './notificationService';
import { computeBedStatus } from './availabilityService';

function getAllowedBlockGender(residentGender?: string | null): 'MALE' | 'FEMALE' | 'COED' {
  const g = (residentGender || 'MALE').toUpperCase();
  if (g === 'FEMALE') return 'FEMALE';
  if (g === 'OTHER') return 'COED';
  return 'MALE';
}

export async function getStudentSelectableBlocks(caller: UserSession) {
  if (caller.role !== 'RESIDENT' || !caller.residentId) {
    return {
      success: false,
      code: 'DENIED',
      message: 'Only logged-in students can access block selection',
    };
  }

  const resident = await prisma.resident.findUnique({
    where: { id: caller.residentId },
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
                      block: { include: { hostel: true } },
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

  if (!resident) {
    return { success: false, code: 'NOT_FOUND', message: 'Resident profile not found' };
  }

  const allowedBlockGender = getAllowedBlockGender(resident.gender);

  // Strict gender isolation: Male students only retrieve MALE blocks; Female students only FEMALE blocks
  const blocks = await prisma.block.findMany({
    where: { gender: allowedBlockGender },
    orderBy: { name: 'asc' },
    include: {
      hostel: true,
      floors: {
        orderBy: { floorNumber: 'asc' },
        include: {
          rooms: {
            orderBy: { roomNumber: 'asc' },
            include: {
              beds: {
                orderBy: { bedNumber: 'asc' },
                include: {
                  allocations: {
                    where: { status: 'ACTIVE' },
                    select: { status: true, checkInDate: true },
                  },
                },
              },
            },
          },
        },
      },
    },
  });

  const formattedBlocks = blocks.map((b) => ({
    id: b.id,
    name: b.name,
    code: b.code,
    gender: b.gender,
    hostelName: b.hostel.name,
    floors: b.floors.map((f) => ({
      id: f.id,
      name: f.name,
      floorNumber: f.floorNumber,
      rooms: f.rooms.map((r) => ({
        id: r.id,
        roomNumber: r.roomNumber,
        roomType: r.roomType,
        capacity: r.capacity,
        beds: r.beds.map((bed) => ({
          id: bed.id,
          bedNumber: bed.bedNumber,
          status: computeBedStatus({
            configuredStatus: bed.configuredStatus,
            allocations: bed.allocations,
          }),
        })),
      })),
    })),
  }));

  return {
    success: true,
    code: 'SUCCESS',
    resident: {
      id: resident.id,
      studentId: resident.studentId,
      name: resident.name,
      gender: resident.gender || 'MALE',
      eligibilityStatus: resident.eligibilityStatus,
    },
    allowedBlockGender,
    activeAllocation: resident.allocations[0] || null,
    blocks: formattedBlocks,
  };
}

export async function chooseStudentBed(caller: UserSession, bedId: string) {
  if (caller.role !== 'RESIDENT' || !caller.residentId) {
    return {
      success: false,
      code: 'DENIED',
      message: 'Only logged-in students can select their own hostel block and bed',
    };
  }

  if (!bedId || !bedId.trim()) {
    return { success: false, code: 'ERR_MANDATORY', message: 'Please select a bed to proceed' };
  }

  try {
    const txResult = await prisma.$transaction(async (tx) => {
      const resident = await tx.resident.findUnique({
        where: { id: caller.residentId! },
        include: {
          allocations: { where: { status: 'ACTIVE' } },
          user: true,
        },
      });

      if (!resident) {
        return { success: false, code: 'NOT_FOUND', message: 'Resident record not found' };
      }
      if (resident.status !== 'ACTIVE' || resident.eligibilityStatus !== 'ELIGIBLE') {
        return {
          success: false,
          code: 'NOT_ELIGIBLE',
          message: 'Your account is not currently eligible for hostel room selection',
        };
      }
      if (resident.allocations.length > 0) {
        return {
          success: false,
          code: 'ERR_ALREADY_ALLOCATED',
          message: 'You already have an active room allocation',
        };
      }

      const bed = await tx.bed.findUnique({
        where: { id: bedId.trim() },
        include: {
          allocations: { where: { status: 'ACTIVE' } },
          room: {
            include: {
              floor: {
                include: {
                  block: { include: { hostel: true } },
                },
              },
            },
          },
        },
      });

      if (!bed) {
        return { success: false, code: 'NOT_FOUND', message: 'Selected bed was not found' };
      }

      const block = bed.room.floor.block;
      const allowedGender = getAllowedBlockGender(resident.gender);

      // Strict Gender Segregation Lock
      if (block.gender.toUpperCase() !== allowedGender) {
        return {
          success: false,
          code: 'ERR_GENDER_RESTRICTED',
          message: `Access Denied: ${allowedGender === 'MALE' ? 'Male' : allowedGender === 'FEMALE' ? 'Female' : 'Other'} students can only select ${allowedGender} hostel blocks.`,
        };
      }

      if (bed.configuredStatus !== 'AVAILABLE' || bed.allocations.length > 0) {
        return {
          success: false,
          code: 'BED_OCCUPIED',
          message: `Bed ${bed.bedNumber} is no longer available`,
        };
      }

      const allocation = await tx.allocation.create({
        data: {
          residentId: resident.id,
          bedId: bed.id,
          activeBedId: bed.id,
          status: 'ACTIVE',
          allocatedBy: resident.studentId,
          notes: `Student self-selected block (${block.name})`,
        },
        include: {
          bed: {
            include: {
              room: {
                include: {
                  floor: { include: { block: { include: { hostel: true } } } },
                },
              },
            },
          },
        },
      });

      return { success: true, code: 'SUCCESS', allocation, resident, block, bed };
    });

    if (!txResult.success) {
      return txResult;
    }

    await auditLog({
      userId: caller.userId,
      username: caller.username,
      action: 'STUDENT_BLOCK_SELECTION',
      entityType: 'Allocation',
      entityId: txResult.allocation!.id,
      newValue: {
        block: txResult.block!.name,
        blockGender: txResult.block!.gender,
        room: txResult.allocation!.bed.room.roomNumber,
        bed: txResult.bed!.bedNumber,
      },
    });

    if (txResult.resident?.user?.id) {
      await notify({
        userId: txResult.resident.user.id,
        title: 'Block & Bed Selected',
        message: `You selected Bed ${txResult.bed!.bedNumber} in Room ${txResult.allocation!.bed.room.roomNumber} (${txResult.block!.name}).`,
        type: 'SUCCESS',
        link: '/dashboard',
      });
    }

    return {
      success: true,
      code: 'SUCCESS',
      message: `Confirmed! You are assigned to ${txResult.block!.name}, Room ${txResult.allocation!.bed.room.roomNumber}, Bed ${txResult.bed!.bedNumber}.`,
      allocation: txResult.allocation,
    };
  } catch (error: any) {
    if (error.code === 'P2002') {
      return {
        success: false,
        code: 'BED_OCCUPIED',
        message: 'That bed was just selected by another student. Please pick another free bed.',
      };
    }
    throw error;
  }
}
