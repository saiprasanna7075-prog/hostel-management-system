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

/**
 * Returns fellow students belonging strictly to the caller student's assigned Block & Building.
 * Students cannot see students from other blocks or other buildings.
 */
export async function getStudentBlockMates(caller: UserSession) {
  if (caller.role !== 'RESIDENT' || !caller.residentId) {
    return {
      success: false,
      code: 'DENIED',
      message: 'Only logged-in students can view their block directory',
    };
  }

  const myResident = await prisma.resident.findUnique({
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

  if (!myResident) {
    return { success: false, code: 'NOT_FOUND', message: 'Student profile not found' };
  }

  const activeAlloc = myResident.allocations[0];
  if (!activeAlloc) {
    return {
      success: true,
      code: 'NO_ALLOCATION',
      assigned: false,
      myBlock: null,
      myBuilding: null,
      blockMates: [],
      buildingStudents: [],
    };
  }

  const myBlock = activeAlloc.bed.room.floor.block;
  const myBuilding = myBlock.hostel;

  // All students inside the exact same Block
  const sameBlockAllocations = await prisma.allocation.findMany({
    where: {
      status: 'ACTIVE',
      bed: {
        room: {
          floor: {
            blockId: myBlock.id,
          },
        },
      },
    },
    orderBy: [{ bed: { room: { roomNumber: 'asc' } } }, { bed: { bedNumber: 'asc' } }],
    include: {
      resident: {
        select: {
          id: true,
          studentId: true,
          name: true,
          department: true,
          course: true,
          gender: true,
        },
      },
      bed: {
        include: {
          room: {
            include: {
              floor: {
                include: {
                  block: true,
                },
              },
            },
          },
        },
      },
    },
  });

  // Also include fellow students inside the same Building (same hostelId)
  const sameBuildingAllocations = await prisma.allocation.findMany({
    where: {
      status: 'ACTIVE',
      bed: {
        room: {
          floor: {
            block: {
              hostelId: myBuilding.id,
            },
          },
        },
      },
    },
    orderBy: [{ bed: { room: { floor: { block: { name: 'asc' } } } } }, { resident: { studentId: 'asc' } }],
    include: {
      resident: {
        select: {
          id: true,
          studentId: true,
          name: true,
          department: true,
          course: true,
          gender: true,
        },
      },
      bed: {
        include: {
          room: {
            include: {
              floor: {
                include: {
                  block: true,
                },
              },
            },
          },
        },
      },
    },
  });

  const formatPeer = (a: (typeof sameBlockAllocations)[number]) => ({
    residentId: a.resident.id,
    isSelf: a.resident.id === myResident.id,
    studentId: a.resident.studentId,
    name: a.resident.name,
    department: a.resident.department,
    course: a.resident.course,
    gender: a.resident.gender || 'MALE',
    blockId: a.bed.room.floor.block.id,
    blockName: a.bed.room.floor.block.name,
    floorName: a.bed.room.floor.name,
    roomNumber: a.bed.room.roomNumber,
    bedNumber: a.bed.bedNumber,
  });

  return {
    success: true,
    code: 'SUCCESS',
    assigned: true,
    myBuilding: { id: myBuilding.id, name: myBuilding.name, code: myBuilding.code },
    myBlock: { id: myBlock.id, name: myBlock.name, code: myBlock.code, gender: myBlock.gender },
    blockMates: sameBlockAllocations.map(formatPeer),
    buildingStudents: sameBuildingAllocations.map(formatPeer),
  };
}
