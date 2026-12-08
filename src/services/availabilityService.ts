import prisma from '@/lib/prisma';

export type ComputedBedStatus = 'AVAILABLE' | 'ALLOCATED' | 'CHECKED_IN' | 'UNAVAILABLE';

export interface BedAvailabilityItem {
  id: string;
  bedNumber: string;
  roomId: string;
  roomNumber: string;
  floorNumber: number;
  blockId: string;
  blockName: string;
  hostelId: string;
  hostelName: string;
  status: ComputedBedStatus;
  currentAllocation?: {
    id: string;
    residentId: string;
    residentName: string;
    studentId: string;
    checkInDate: Date | null;
    allocationDate: Date;
  } | null;
}

export function computeBedStatus(bed: {
  configuredStatus: string;
  allocations?: Array<{ status: string; checkInDate: Date | null }> | null;
}): ComputedBedStatus {
  if (bed.configuredStatus === 'UNAVAILABLE') {
    return 'UNAVAILABLE';
  }

  const activeAlloc = bed.allocations?.find((a) => a.status === 'ACTIVE');
  if (activeAlloc) {
    if (activeAlloc.checkInDate) {
      return 'CHECKED_IN';
    }
    return 'ALLOCATED';
  }

  return 'AVAILABLE';
}

export async function getAvailability(filters?: {
  hostelId?: string;
  blockId?: string;
  floorId?: string;
  roomId?: string;
  status?: ComputedBedStatus;
  allowedBlockIds?: string[];
}): Promise<BedAvailabilityItem[]> {
  const blockWhere: any = {};
  if (filters?.hostelId) blockWhere.hostelId = filters.hostelId;
  if (filters?.allowedBlockIds !== undefined) {
    if (filters?.blockId) {
      blockWhere.id = filters.allowedBlockIds.includes(filters.blockId) ? filters.blockId : '__NONE__';
    } else {
      blockWhere.id = { in: filters.allowedBlockIds };
    }
  } else if (filters?.blockId) {
    blockWhere.id = filters.blockId;
  }

  const beds = await prisma.bed.findMany({
    where: {
      room: {
        ...(filters?.roomId ? { id: filters.roomId } : {}),
        floor: {
          ...(filters?.floorId ? { id: filters.floorId } : {}),
          block: blockWhere,
        },
      },
    },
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
      allocations: {
        where: { status: 'ACTIVE' },
        include: { resident: true },
      },
    },
    orderBy: [
      { room: { roomNumber: 'asc' } },
      { bedNumber: 'asc' },
    ],
  });

  const items: BedAvailabilityItem[] = beds.map((bed) => {
    const status = computeBedStatus(bed);
    const activeAlloc = bed.allocations[0];

    return {
      id: bed.id,
      bedNumber: bed.bedNumber,
      roomId: bed.room.id,
      roomNumber: bed.room.roomNumber,
      floorNumber: bed.room.floor.floorNumber,
      blockId: bed.room.floor.block.id,
      blockName: bed.room.floor.block.name,
      hostelId: bed.room.floor.block.hostel.id,
      hostelName: bed.room.floor.block.hostel.name,
      status,
      currentAllocation: activeAlloc
        ? {
            id: activeAlloc.id,
            residentId: activeAlloc.resident.id,
            residentName: activeAlloc.resident.name,
            studentId: activeAlloc.resident.studentId,
            checkInDate: activeAlloc.checkInDate,
            allocationDate: activeAlloc.allocationDate,
          }
        : null,
    };
  });

  if (filters?.status) {
    return items.filter((b) => b.status === filters.status);
  }

  return items;
}
