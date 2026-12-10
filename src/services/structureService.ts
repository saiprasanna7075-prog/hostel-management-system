import prisma from '@/lib/prisma';
import { auditLog } from './auditService';

export async function saveHostel(
  staff: { role: string; username: string; userId?: string },
  data: { name: string; code: string; description?: string; address?: string }
) {
  if (staff.role !== 'ADMIN' && staff.role !== 'WARDEN') {
    return { success: false, code: 'DENIED', message: 'Unauthorized' };
  }
  if (!data.name?.trim() || !data.code?.trim()) {
    return { success: false, code: 'ERR_MANDATORY', message: 'Hostel name and code are mandatory' };
  }

  const normalizedName = data.name.trim();
  const normalizedCode = data.code.trim().toUpperCase();
  const duplicateHostel = await prisma.hostel.findFirst({
    where: { OR: [{ name: normalizedName }, { code: normalizedCode }] },
  });
  if (duplicateHostel) {
    return {
      success: false,
      code: 'ERR_DUPLICATE',
      message: `Building '${normalizedName}' or code '${normalizedCode}' already exists.`,
    };
  }

  const hostel = await prisma.hostel.create({
    data: {
      name: normalizedName,
      code: normalizedCode,
      description: data.description,
      address: data.address,
    },
  });

  await auditLog({
    userId: staff.userId,
    username: staff.username,
    action: 'CREATE_HOSTEL',
    entityType: 'Hostel',
    entityId: hostel.id,
    newValue: hostel,
  });

  return { success: true, code: 'SUCCESS', hostel };
}

export async function saveBlock(
  staff: { role: string; username: string; userId?: string },
  data: { hostelId: string; name: string; code: string; gender?: string; description?: string }
) {
  if (staff.role !== 'ADMIN' && staff.role !== 'WARDEN') {
    return { success: false, code: 'DENIED', message: 'Unauthorized' };
  }
  if (!data.hostelId || !data.name?.trim() || !data.code?.trim()) {
    return { success: false, code: 'ERR_MANDATORY', message: 'Building, block name and code are mandatory' };
  }

  const normalizedName = data.name.trim();
  const normalizedCode = data.code.trim().toUpperCase();
  const duplicateBlock = await prisma.block.findFirst({
    where: {
      hostelId: data.hostelId,
      OR: [{ name: normalizedName }, { code: normalizedCode }],
    },
  });
  if (duplicateBlock) {
    return {
      success: false,
      code: 'ERR_DUPLICATE',
      message: `Block '${normalizedName}' or code '${normalizedCode}' already exists in this building.`,
    };
  }

  const block = await prisma.block.create({
    data: {
      hostelId: data.hostelId,
      name: normalizedName,
      code: normalizedCode,
      gender: data.gender || 'COED',
      description: data.description,
    },
  });

  await auditLog({
    userId: staff.userId,
    username: staff.username,
    action: 'CREATE_BLOCK',
    entityType: 'Block',
    entityId: block.id,
    newValue: block,
  });

  return { success: true, code: 'SUCCESS', block };
}

export async function saveFloor(
  staff: { role: string; username: string; userId?: string },
  data: { blockId: string; floorNumber: number; name: string }
) {
  if (staff.role !== 'ADMIN' && staff.role !== 'WARDEN') {
    return { success: false, code: 'DENIED', message: 'Unauthorized' };
  }
  const floorNumber = Number(data.floorNumber);
  if (!data.blockId || !data.name?.trim() || !Number.isInteger(floorNumber)) {
    return { success: false, code: 'ERR_MANDATORY', message: 'Block, valid floor number, and floor name are mandatory' };
  }

  const existingFloor = await prisma.floor.findFirst({
    where: { blockId: data.blockId, floorNumber },
  });
  if (existingFloor) {
    return {
      success: false,
      code: 'ERR_DUPLICATE',
      message: `Floor ${floorNumber} already exists in this block.`,
    };
  }

  const floor = await prisma.floor.create({
    data: {
      blockId: data.blockId,
      floorNumber,
      name: data.name.trim(),
    },
  });

  await auditLog({
    userId: staff.userId,
    username: staff.username,
    action: 'CREATE_FLOOR',
    entityType: 'Floor',
    entityId: floor.id,
    newValue: floor,
  });

  return { success: true, code: 'SUCCESS', floor };
}

export async function saveRoom(
  staff: { role: string; username: string; userId?: string },
  data: { floorId: string; roomNumber: string; capacity?: number; roomType?: string }
) {
  if (staff.role !== 'ADMIN' && staff.role !== 'WARDEN') {
    return { success: false, code: 'DENIED', message: 'Unauthorized' };
  }
  if (!data.floorId || !data.roomNumber || data.roomNumber.trim() === '') {
    return { success: false, code: 'ERR_MANDATORY', message: 'Floor and Room Number are mandatory' };
  }

  // Duplicate room check within same floor (WB-HS-01)
  const existing = await prisma.room.findFirst({
    where: {
      floorId: data.floorId,
      roomNumber: data.roomNumber.trim(),
    },
  });

  if (existing) {
    return {
      success: false,
      code: 'ERR_DUPLICATE',
      message: `Room ${data.roomNumber} already exists on this floor`,
    };
  }

  const room = await prisma.room.create({
    data: {
      floorId: data.floorId,
      roomNumber: data.roomNumber.trim(),
      capacity: data.capacity || 2,
      roomType: data.roomType || 'DOUBLE',
    },
  });

  await auditLog({
    userId: staff.userId,
    username: staff.username,
    action: 'CREATE_ROOM',
    entityType: 'Room',
    entityId: room.id,
    newValue: room,
  });

  return { success: true, code: 'SUCCESS', room };
}

export async function saveBed(
  staff: { role: string; username: string; userId?: string },
  data: { roomId: string; bedNumber: string }
) {
  if (staff.role !== 'ADMIN' && staff.role !== 'WARDEN') {
    return { success: false, code: 'DENIED', message: 'Unauthorized' };
  }
  if (!data.roomId || !data.bedNumber || data.bedNumber.trim() === '') {
    return { success: false, code: 'ERR_MANDATORY', message: 'Room and Bed Number are mandatory' };
  }

  // Room existence check (WB-HS-03)
  const room = await prisma.room.findUnique({
    where: { id: data.roomId },
  });
  if (!room) {
    return {
      success: false,
      code: 'ERR_NOT_FOUND',
      message: 'Specified room does not exist',
    };
  }

  // Duplicate check for bed in same room
  const existing = await prisma.bed.findFirst({
    where: {
      roomId: data.roomId,
      bedNumber: data.bedNumber.trim(),
    },
  });
  if (existing) {
    return {
      success: false,
      code: 'ERR_DUPLICATE',
      message: `Bed ${data.bedNumber} already exists in this room`,
    };
  }

  // Valid bed creation (WB-HS-02)
  const bed = await prisma.bed.create({
    data: {
      roomId: data.roomId,
      bedNumber: data.bedNumber.trim(),
      configuredStatus: 'AVAILABLE',
    },
  });

  await auditLog({
    userId: staff.userId,
    username: staff.username,
    action: 'CREATE_BED',
    entityType: 'Bed',
    entityId: bed.id,
    newValue: bed,
  });

  return { success: true, code: 'SUCCESS', bed };
}

export async function getHostelStructure(allowedBlockIds?: string[]) {
  return prisma.hostel.findMany({
    where:
      allowedBlockIds !== undefined
        ? { blocks: { some: { id: { in: allowedBlockIds } } } }
        : undefined,
    include: {
      blocks: {
        where: allowedBlockIds !== undefined ? { id: { in: allowedBlockIds } } : undefined,
        orderBy: { name: 'asc' },
        include: {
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
                        include: { resident: true },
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
  });
}

function getFloorOrdinalName(num: number): string {
  if (num === 0) return 'Ground Floor';
  const mod100 = num % 100;
  if (mod100 >= 11 && mod100 <= 13) return `Floor ${num}`;
  switch (num % 10) {
    case 1:
      return num === 1 ? 'First Floor' : `${num}st Floor`;
    case 2:
      return num === 2 ? 'Second Floor' : `${num}nd Floor`;
    case 3:
      return num === 3 ? 'Third Floor' : `${num}rd Floor`;
    default:
      return `Floor ${num}`;
  }
}

export function buildBedLabel(index: number, style: 'LETTERS' | 'NUMBERS'): string {
  if (style === 'NUMBERS') {
    return `B${index + 1}`;
  }
  // A, B, C... Z, then B27+
  if (index < 26) {
    return String.fromCharCode(65 + index);
  }
  return `B${index + 1}`;
}

/**
 * Bulk-generates Floors, Rooms, and Beds for a Block in one fast batch.
 * Works for Admin (any block) and Warden (assigned blocks enforced at API layer).
 */
export async function bulkGenerateStructure(
  staff: { role: string; username: string; userId?: string },
  data: {
    blockId: string;
    startFloorNumber?: number;
    floorCount: number;
    roomsPerFloor: number;
    roomStartNumber?: number;
    roomNumberingMode?: 'FLOOR_SERIES' | 'CONTINUOUS';
    roomPrefix?: string;
    bedsPerRoom: number;
    bedStyle?: 'LETTERS' | 'NUMBERS';
  }
) {
  if (staff.role !== 'ADMIN' && staff.role !== 'WARDEN') {
    return { success: false, code: 'DENIED', message: 'Unauthorized' };
  }

  const blockId = data.blockId?.trim();
  if (!blockId) {
    return { success: false, code: 'ERR_MANDATORY', message: 'Please select a hostel block' };
  }

  const block = await prisma.block.findUnique({
    where: { id: blockId },
    include: { hostel: true },
  });
  if (!block) {
    return { success: false, code: 'ERR_NOT_FOUND', message: 'Selected block does not exist' };
  }

  const startFloorNumber = Number.isFinite(Number(data.startFloorNumber))
    ? Math.max(0, Math.min(50, Math.floor(Number(data.startFloorNumber))))
    : 1;
  const floorCount = Math.floor(Number(data.floorCount) || 0);
  const roomsPerFloor = Math.floor(Number(data.roomsPerFloor) || 0);
  const roomStartNumber = Math.max(1, Math.floor(Number(data.roomStartNumber) || 101));
  const bedsPerRoom = Math.floor(Number(data.bedsPerRoom) || 0);
  const mode = data.roomNumberingMode === 'CONTINUOUS' ? 'CONTINUOUS' : 'FLOOR_SERIES';
  const bedStyle = data.bedStyle === 'NUMBERS' ? 'NUMBERS' : 'LETTERS';
  const prefix = (data.roomPrefix || '').trim();

  if (floorCount < 1 || floorCount > 30) {
    return { success: false, code: 'ERR_VALIDATION', message: 'Number of floors must be between 1 and 30' };
  }
  if (roomsPerFloor < 1 || roomsPerFloor > 100) {
    return { success: false, code: 'ERR_VALIDATION', message: 'Rooms per floor must be between 1 and 100' };
  }
  if (bedsPerRoom < 1 || bedsPerRoom > 12) {
    return { success: false, code: 'ERR_VALIDATION', message: 'Beds per room must be between 1 and 12' };
  }

  const totalPlannedBeds = floorCount * roomsPerFloor * bedsPerRoom;
  if (totalPlannedBeds > 1500) {
    return {
      success: false,
      code: 'ERR_VALIDATION',
      message: `Planned batch creates ${totalPlannedBeds} beds. Maximum per batch is 1,500 beds.`,
    };
  }

  const roomType =
    bedsPerRoom === 1 ? 'SINGLE' : bedsPerRoom === 2 ? 'DOUBLE' : bedsPerRoom === 3 ? 'TRIPLE' : 'DORM';

  let createdFloors = 0;
  let createdRooms = 0;
  let createdBeds = 0;

  // Plan all target floor numbers upfront
  const targetFloorNumbers = Array.from({ length: floorCount }, (_, idx) => startFloorNumber + idx);

  await prisma.$transaction(
    async (tx) => {
      // 1. Create any missing floors in a single batch
      const existingFloors = await tx.floor.findMany({
        where: { blockId: block.id, floorNumber: { in: targetFloorNumbers } },
        select: { id: true, floorNumber: true },
      });
      const existingFloorNums = new Set(existingFloors.map((f) => f.floorNumber));

      const missingFloors = targetFloorNumbers
        .filter((num) => !existingFloorNums.has(num))
        .map((floorNumber) => ({
          blockId: block.id,
          floorNumber,
          name: getFloorOrdinalName(floorNumber),
        }));

      if (missingFloors.length > 0) {
        const res = await tx.floor.createMany({ data: missingFloors, skipDuplicates: true });
        createdFloors = res.count;
      }

      const allTargetFloors = await tx.floor.findMany({
        where: { blockId: block.id, floorNumber: { in: targetFloorNumbers } },
        select: { id: true, floorNumber: true },
      });
      const floorByNum = new Map(allTargetFloors.map((f) => [f.floorNumber, f]));
      const floorIds = allTargetFloors.map((f) => f.id);

      // 2. Plan & batch-create all missing rooms across all target floors at once
      const existingRooms = await tx.room.findMany({
        where: { floorId: { in: floorIds } },
        select: { id: true, floorId: true, roomNumber: true },
      });
      const existingRoomKeys = new Set(existingRooms.map((r) => `${r.floorId}::${r.roomNumber}`));

      const roomsToCreate: Array<{ floorId: string; roomNumber: string; capacity: number; roomType: string }> = [];
      const desiredRoomKeys = new Set<string>();
      const desiredRoomNumbers = new Set<string>();

      for (let fIdx = 0; fIdx < floorCount; fIdx++) {
        const floorNumber = startFloorNumber + fIdx;
        const floor = floorByNum.get(floorNumber);
        if (!floor) continue;

        const floorStartNum =
          mode === 'CONTINUOUS'
            ? roomStartNumber + fIdx * roomsPerFloor
            : roomStartNumber >= 100
            ? roomStartNumber + fIdx * 100
            : floorNumber * 100 + roomStartNumber;

        for (let rIdx = 0; rIdx < roomsPerFloor; rIdx++) {
          const roomNumber = `${prefix}${floorStartNum + rIdx}`;
          const key = `${floor.id}::${roomNumber}`;
          desiredRoomKeys.add(key);
          desiredRoomNumbers.add(roomNumber);
          if (!existingRoomKeys.has(key)) {
            roomsToCreate.push({
              floorId: floor.id,
              roomNumber,
              capacity: bedsPerRoom,
              roomType,
            });
          }
        }
      }

      if (roomsToCreate.length > 0) {
        const res = await tx.room.createMany({ data: roomsToCreate, skipDuplicates: true });
        createdRooms = res.count;
      }

      // 3. Plan & batch-create all missing beds across all generated rooms in ONE query
      const targetRooms = await tx.room.findMany({
        where: {
          floorId: { in: floorIds },
          roomNumber: { in: Array.from(desiredRoomNumbers) },
        },
        include: { beds: { select: { bedNumber: true } } },
      });

      const bedsToCreate: Array<{ roomId: string; bedNumber: string; configuredStatus: string }> = [];
      for (const room of targetRooms) {
        if (!desiredRoomKeys.has(`${room.floorId}::${room.roomNumber}`)) continue;
        const existingBedNames = new Set(room.beds.map((b) => b.bedNumber));
        for (let bIdx = 0; bIdx < bedsPerRoom; bIdx++) {
          const bedNumber = buildBedLabel(bIdx, bedStyle);
          if (!existingBedNames.has(bedNumber)) {
            bedsToCreate.push({
              roomId: room.id,
              bedNumber,
              configuredStatus: 'AVAILABLE',
            });
          }
        }
      }

      if (bedsToCreate.length > 0) {
        const res = await tx.bed.createMany({ data: bedsToCreate, skipDuplicates: true });
        createdBeds = res.count;
      }
    },
    { maxWait: 10000, timeout: 30000 }
  );

  await auditLog({
    userId: staff.userId,
    username: staff.username,
    action: 'BULK_GENERATE_STRUCTURE',
    entityType: 'Block',
    entityId: block.id,
    newValue: {
      blockName: block.name,
      createdFloors,
      createdRooms,
      createdBeds,
      floorCount,
      roomsPerFloor,
      bedsPerRoom,
      roomStartNumber,
      mode,
    },
  });

  return {
    success: true,
    code: 'SUCCESS',
    message: `Generated ${createdFloors} floors, ${createdRooms} rooms, and ${createdBeds} beds in ${block.hostel.name} • ${block.name}!`,
    stats: { createdFloors, createdRooms, createdBeds },
  };
}

/**
 * Adds multiple sequential beds (e.g., 2, 4, etc.) to an existing room at once.
 */
export async function bulkAddBedsToRoom(
  staff: { role: string; username: string; userId?: string },
  data: { roomId: string; count: number; prefix?: string; startNumber?: number; bedStyle?: 'LETTERS' | 'NUMBERS' }
) {
  if (staff.role !== 'ADMIN' && staff.role !== 'WARDEN') {
    return { success: false, code: 'DENIED', message: 'Unauthorized' };
  }
  const room = await prisma.room.findUnique({
    where: { id: data.roomId },
    include: { beds: { select: { bedNumber: true } } },
  });
  if (!room) {
    return { success: false, code: 'ERR_NOT_FOUND', message: 'Specified room does not exist' };
  }

  const count = Math.floor(Number(data.count) || 0);
  if (count < 1 || count > 20) {
    return { success: false, code: 'ERR_VALIDATION', message: 'Number of beds to add must be between 1 and 20' };
  }

  const existingNames = new Set(room.beds.map((b) => b.bedNumber));
  const style = data.bedStyle === 'NUMBERS' ? 'NUMBERS' : 'LETTERS';
  const startOffset = Math.max(0, (Number(data.startNumber) || 1) - 1);
  const bedsToCreate: Array<{ roomId: string; bedNumber: string; configuredStatus: string }> = [];

  let cursor = startOffset;
  let safety = 0;
  while (bedsToCreate.length < count && safety < 100) {
    const label = data.prefix?.trim()
      ? `${data.prefix.trim()}${cursor + 1}`
      : buildBedLabel(cursor, style);
    if (!existingNames.has(label)) {
      existingNames.add(label);
      bedsToCreate.push({ roomId: room.id, bedNumber: label, configuredStatus: 'AVAILABLE' });
    }
    cursor++;
    safety++;
  }

  if (bedsToCreate.length > 0) {
    await prisma.bed.createMany({ data: bedsToCreate, skipDuplicates: true });
  }

  await auditLog({
    userId: staff.userId,
    username: staff.username,
    action: 'BULK_ADD_BEDS',
    entityType: 'Room',
    entityId: room.id,
    newValue: { addedBeds: bedsToCreate.map((b) => b.bedNumber) },
  });

  return {
    success: true,
    code: 'SUCCESS',
    message: `Added ${bedsToCreate.length} beds (${bedsToCreate.map((b) => b.bedNumber).join(', ')}) to Room ${room.roomNumber}`,
    addedCount: bedsToCreate.length,
  };
}
