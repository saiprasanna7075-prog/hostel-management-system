import prisma from '@/lib/prisma';
import { auditLog } from './auditService';

export async function saveHostel(
  staff: { role: string; username: string; userId?: string },
  data: { name: string; code: string; description?: string; address?: string }
) {
  if (staff.role !== 'ADMIN' && staff.role !== 'WARDEN') {
    return { success: false, code: 'DENIED', message: 'Unauthorized' };
  }
  if (!data.name || !data.code) {
    return { success: false, code: 'ERR_MANDATORY', message: 'Hostel name and code are mandatory' };
  }

  const hostel = await prisma.hostel.create({
    data: {
      name: data.name.trim(),
      code: data.code.trim().toUpperCase(),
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
  if (!data.hostelId || !data.name || !data.code) {
    return { success: false, code: 'ERR_MANDATORY', message: 'Hostel ID, block name and code are mandatory' };
  }

  const block = await prisma.block.create({
    data: {
      hostelId: data.hostelId,
      name: data.name.trim(),
      code: data.code.trim().toUpperCase(),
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

  const floor = await prisma.floor.create({
    data: {
      blockId: data.blockId,
      floorNumber: data.floorNumber,
      name: data.name.trim(),
    },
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
        include: {
          floors: {
            include: {
              rooms: {
                include: {
                  beds: {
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
