import prisma from '@/lib/prisma';
import { computeBedStatus } from './availabilityService';

export interface OccupancyStats {
  totalBeds: number;
  occupiedBeds: number;
  availableBeds: number;
  occupancyPercentage: number;
  breakdownByBlock: Array<{
    blockName: string;
    totalBeds: number;
    occupiedBeds: number;
    availableBeds: number;
    occupancyPercentage: number;
  }>;
}

/**
 * Pure nested loop calculation conforming to FR-16, WB-LP-01..07
 */
export function calculateOccupancyFromRooms(
  rooms: Array<{
    id?: string;
    roomNumber?: string;
    beds: Array<{
      id?: string;
      bedNumber?: string;
      configuredStatus?: string;
      allocations?: Array<{ status: string }>;
    }>;
  }>
): { total: number; occ: number; percentage: number } {
  let occ = 0;
  let total = 0;

  // Outer loop: for each room in rooms (WB-LP-01..07)
  for (let r = 0; r < rooms.length; r++) {
    const room = rooms[r];
    // Inner loop: for each bed in room.beds
    for (let b = 0; b < room.beds.length; b++) {
      const bed = room.beds[b];
      total = total + 1;
      const isOccupied =
        (bed.allocations && bed.allocations.some((a) => a.status === 'ACTIVE')) ||
        bed.configuredStatus === 'OCCUPIED';
      if (isOccupied) {
        occ = occ + 1;
      }
    }
  }

  // Handle divide-by-zero safely (WB-LP-01, WB-LP-02)
  if (total === 0) {
    return { total: 0, occ: 0, percentage: 0 };
  }

  const percentage = (occ * 100) / total;
  return {
    total,
    occ,
    percentage: Math.round(percentage * 10) / 10,
  };
}

/**
 * Generate complete hostel occupancy report from database
 */
export async function generateOccupancyReport(allowedBlockIds?: string[]): Promise<OccupancyStats> {
  const blocks = await prisma.block.findMany({
    where: allowedBlockIds !== undefined ? { id: { in: allowedBlockIds } } : undefined,
    include: {
      floors: {
        include: {
          rooms: {
            include: {
              beds: {
                include: {
                  allocations: { where: { status: 'ACTIVE' } },
                },
              },
            },
          },
        },
      },
    },
  });

  let totalBeds = 0;
  let occupiedBeds = 0;

  const breakdownByBlock = blocks.map((block) => {
    const blockRooms = block.floors.flatMap((f) => f.rooms);
    const { total, occ, percentage } = calculateOccupancyFromRooms(blockRooms);

    totalBeds += total;
    occupiedBeds += occ;

    return {
      blockName: block.name,
      totalBeds: total,
      occupiedBeds: occ,
      availableBeds: total - occ,
      occupancyPercentage: percentage,
    };
  });

  const availableBeds = totalBeds - occupiedBeds;
  const occupancyPercentage = totalBeds === 0 ? 0 : Math.round(((occupiedBeds * 100) / totalBeds) * 10) / 10;

  return {
    totalBeds,
    occupiedBeds,
    availableBeds,
    occupancyPercentage,
    breakdownByBlock,
  };
}

/**
 * Get all 10 reports required by SRS FR-16
 */
export async function getReportData(reportType: string, allowedBlockIds?: string[]) {
  const scopedResidentFilter =
    allowedBlockIds !== undefined
      ? {
          allocations: {
            some: { status: 'ACTIVE', bed: { room: { floor: { blockId: { in: allowedBlockIds } } } } },
          },
        }
      : undefined;

  const scopedBedFilter =
    allowedBlockIds !== undefined ? { room: { floor: { blockId: { in: allowedBlockIds } } } } : undefined;

  switch (reportType) {
    case 'occupancy':
      return generateOccupancyReport(allowedBlockIds);

    case 'residents':
      return prisma.resident.findMany({
        where: scopedResidentFilter,
        orderBy: { studentId: 'asc' },
        include: {
          allocations: {
            where: { status: 'ACTIVE' },
            include: {
              bed: {
                include: {
                  room: { include: { floor: { include: { block: { include: { hostel: true } } } } } },
                },
              },
            },
          },
          feeRecords: true,
        },
      });

    case 'available_beds':
      const allBeds = await prisma.bed.findMany({
        where: scopedBedFilter,
        include: {
          room: { include: { floor: { include: { block: true } } } },
          allocations: { where: { status: 'ACTIVE' } },
        },
      });
      return allBeds.filter((b) => computeBedStatus(b) === 'AVAILABLE');

    case 'occupied_beds':
      const takenBeds = await prisma.bed.findMany({
        where: scopedBedFilter,
        include: {
          room: { include: { floor: { include: { block: true } } } },
          allocations: { where: { status: 'ACTIVE' }, include: { resident: true } },
        },
      });
      return takenBeds.filter((b) => {
        const s = computeBedStatus(b);
        return s === 'ALLOCATED' || s === 'CHECKED_IN';
      });

    case 'fees':
      return prisma.feeRecord.findMany({
        where: scopedResidentFilter ? { resident: scopedResidentFilter } : undefined,
        orderBy: { dueDate: 'asc' },
        include: { resident: true, payments: true },
      });

    case 'pending_payments':
      return prisma.feeRecord.findMany({
        where: {
          status: { in: ['PENDING', 'PARTIALLY_PAID'] },
          ...(scopedResidentFilter ? { resident: scopedResidentFilter } : {}),
        },
        orderBy: { balance: 'desc' },
        include: { resident: true },
      });

    case 'leave_requests':
      return prisma.leaveRequest.findMany({
        where: scopedResidentFilter ? { resident: scopedResidentFilter } : undefined,
        orderBy: { createdAt: 'desc' },
        include: { resident: true },
      });

    case 'complaints':
      return prisma.complaint.findMany({
        where: scopedResidentFilter ? { resident: scopedResidentFilter } : undefined,
        orderBy: { createdAt: 'desc' },
        include: { resident: true },
      });

    case 'maintenance':
      return prisma.maintenanceRequest.findMany({
        where: scopedResidentFilter ? { resident: scopedResidentFilter } : undefined,
        orderBy: { createdAt: 'desc' },
        include: { resident: true },
      });

    case 'visitors':
      return prisma.visitor.findMany({
        where: scopedResidentFilter ? { resident: scopedResidentFilter } : undefined,
        orderBy: { visitDate: 'desc' },
        include: { resident: true },
      });

    default:
      throw new Error(`Unsupported report type: ${reportType}`);
  }
}

/**
 * Format any report data as CSV string for download
 */
export function convertToCSV(data: any[]): string {
  if (!data || data.length === 0) return 'Message\n"No records found for this report"';
  const headers = Object.keys(data[0]);
  const rows = data.map((item) =>
    headers
      .map((header) => {
        const val = item[header];
        if (val === null || val === undefined) return '""';
        if (typeof val === 'object') return `"${JSON.stringify(val).replace(/"/g, '""')}"`;
        return `"${String(val).replace(/"/g, '""')}"`;
      })
      .join(',')
  );
  return [headers.join(','), ...rows].join('\n');
}
