import prisma from '@/lib/prisma';
import type { UserSession } from '@/lib/auth';
import { getWardenScope } from './wardenScopeService';

export interface SearchResult {
  success: boolean;
  code: 'SUCCESS' | 'ERR_EMPTY' | 'DENIED';
  message: string;
  residents: any[];
  rooms: any[];
  beds: any[];
  allocations: any[];
}

/**
 * Global Search Unit conforming to FR-15 and WB-SR-01..04
 */
export async function search(
  caller: UserSession,
  keyword: string
): Promise<SearchResult> {
  // Decision 1: empty keyword? (WB-SR-01)
  if (!keyword || keyword.trim() === '') {
    return {
      success: false,
      code: 'ERR_EMPTY',
      message: 'Search keyword cannot be empty. Please enter a search query.',
      residents: [],
      rooms: [],
      beds: [],
      allocations: [],
    };
  }

  const query = keyword.trim();

  // Decision 2: resident role scoping (WB-SR-04, NEG-06)
  if (caller.role === 'RESIDENT') {
    if (!caller.residentId) {
      return {
        success: false,
        code: 'DENIED',
        message: 'No resident profile associated with this account',
        residents: [],
        rooms: [],
        beds: [],
        allocations: [],
      };
    }

    // Resident can only view their own data
    const myResident = await prisma.resident.findFirst({
      where: {
        id: caller.residentId,
        OR: [
          { name: { contains: query, mode: 'insensitive' } },
          { studentId: { contains: query, mode: 'insensitive' } },
          { department: { contains: query, mode: 'insensitive' } },
          { course: { contains: query, mode: 'insensitive' } },
        ],
      },
      include: {
        allocations: {
          include: {
            bed: { include: { room: true } },
          },
        },
      },
    });

    return {
      success: true,
      code: 'SUCCESS',
      message: myResident ? 'Matching record found' : 'No records found matching keyword',
      residents: myResident ? [myResident] : [],
      rooms: [],
      beds: [],
      allocations: myResident ? myResident.allocations : [],
    };
  }

  // Admin: Search across all entities; Warden: Strictly scoped to assigned block(s)/building(s)
  let allowedBlockIds: string[] | undefined;
  if (caller.role === 'WARDEN') {
    const scope = await getWardenScope(caller.userId);
    allowedBlockIds = scope.allowedBlockIds;
  }

  const blockScopeFilter =
    allowedBlockIds !== undefined ? { blockId: { in: allowedBlockIds } } : {};

  const [residents, rooms, beds, allocations] = await Promise.all([
    prisma.resident.findMany({
      where: {
        ...(allowedBlockIds !== undefined
          ? {
              allocations: {
                some: { status: 'ACTIVE', bed: { room: { floor: blockScopeFilter } } },
              },
            }
          : {}),
        OR: [
          { name: { contains: query, mode: 'insensitive' } },
          { studentId: { contains: query, mode: 'insensitive' } },
          { email: { contains: query, mode: 'insensitive' } },
          { phone: { contains: query, mode: 'insensitive' } },
          { department: { contains: query, mode: 'insensitive' } },
        ],
      },
      include: {
        allocations: { where: { status: 'ACTIVE' } },
      },
      take: 20,
    }),
    prisma.room.findMany({
      where: {
        ...(allowedBlockIds !== undefined ? { floor: blockScopeFilter } : {}),
        OR: [
          { roomNumber: { contains: query, mode: 'insensitive' } },
          { floor: { block: { name: { contains: query, mode: 'insensitive' } } } },
        ],
      },
      include: {
        floor: { include: { block: true } },
        beds: true,
      },
      take: 20,
    }),
    prisma.bed.findMany({
      where: {
        ...(allowedBlockIds !== undefined ? { room: { floor: blockScopeFilter } } : {}),
        bedNumber: { contains: query, mode: 'insensitive' },
      },
      include: {
        room: { include: { floor: { include: { block: true } } } },
        allocations: { where: { status: 'ACTIVE' }, include: { resident: true } },
      },
      take: 20,
    }),
    prisma.allocation.findMany({
      where: {
        ...(allowedBlockIds !== undefined ? { bed: { room: { floor: blockScopeFilter } } } : {}),
        OR: [
          { resident: { name: { contains: query, mode: 'insensitive' } } },
          { resident: { studentId: { contains: query, mode: 'insensitive' } } },
          { bed: { bedNumber: { contains: query, mode: 'insensitive' } } },
        ],
      },
      include: {
        resident: true,
        bed: { include: { room: true } },
      },
      take: 20,
    }),
  ]);

  return {
    success: true,
    code: 'SUCCESS',
    message: `Search complete. Found ${residents.length} residents, ${rooms.length} rooms, ${beds.length} beds, ${allocations.length} allocations.`,
    residents,
    rooms,
    beds,
    allocations,
  };
}
