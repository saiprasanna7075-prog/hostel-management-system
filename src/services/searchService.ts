import prisma from '@/lib/prisma';
import type { UserSession } from '@/lib/auth';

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
          { name: { contains: query } },
          { studentId: { contains: query } },
          { department: { contains: query } },
          { course: { contains: query } },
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

  // Staff and Admin: Search across all entities (WB-SR-02, WB-SR-03)
  const [residents, rooms, beds, allocations] = await Promise.all([
    prisma.resident.findMany({
      where: {
        OR: [
          { name: { contains: query } },
          { studentId: { contains: query } },
          { email: { contains: query } },
          { phone: { contains: query } },
          { department: { contains: query } },
        ],
      },
      include: {
        allocations: { where: { status: 'ACTIVE' } },
      },
      take: 20,
    }),
    prisma.room.findMany({
      where: {
        OR: [
          { roomNumber: { contains: query } },
          { floor: { block: { name: { contains: query } } } },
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
        bedNumber: { contains: query },
      },
      include: {
        room: { include: { floor: { include: { block: true } } } },
        allocations: { where: { status: 'ACTIVE' }, include: { resident: true } },
      },
      take: 20,
    }),
    prisma.allocation.findMany({
      where: {
        OR: [
          { resident: { name: { contains: query } } },
          { resident: { studentId: { contains: query } } },
          { bed: { bedNumber: { contains: query } } },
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
