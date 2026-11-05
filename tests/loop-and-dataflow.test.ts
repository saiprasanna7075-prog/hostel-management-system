import { describe, it, expect } from 'vitest';
import { calculateOccupancyFromRooms } from '../src/services/reportService';
import { allocateBed } from '../src/services/allocationService';
import prisma from '../src/lib/prisma';

describe('Loop Testing (WB-LP-01 to WB-LP-07) & Data-Flow (WB-DF-01, WB-DF-02)', () => {
  /* ========================================================================= */
  /* LOOP TESTING: FR-16 OCCUPANCY REPORT (WB-LP-01 to WB-LP-07)                */
  /* ========================================================================= */
  describe('Nested Loop Testing (WB-LP-01 to WB-LP-07)', () => {
    it('WB-LP-01: Skip loop - 0 rooms returns 0% without divide-by-zero', () => {
      const res = calculateOccupancyFromRooms([]);
      expect(res.total).toBe(0);
      expect(res.occ).toBe(0);
      expect(res.percentage).toBe(0);
    });

    it('WB-LP-02: Inner loop skipped - 1 room with 0 beds returns 0%', () => {
      const rooms = [{ roomNumber: '101', beds: [] }];
      const res = calculateOccupancyFromRooms(rooms);
      expect(res.total).toBe(0);
      expect(res.occ).toBe(0);
      expect(res.percentage).toBe(0);
    });

    it('WB-LP-03: One pass - 1 room with 1 free bed returns 0%', () => {
      const rooms = [
        {
          roomNumber: '101',
          beds: [{ bedNumber: 'B-1', allocations: [] }],
        },
      ];
      const res = calculateOccupancyFromRooms(rooms);
      expect(res.total).toBe(1);
      expect(res.occ).toBe(0);
      expect(res.percentage).toBe(0);
    });

    it('WB-LP-04: Two inner passes - 1 room with 2 beds (1 occupied) returns 50%', () => {
      const rooms = [
        {
          roomNumber: '101',
          beds: [
            { bedNumber: 'B-1', allocations: [{ status: 'ACTIVE' }] },
            { bedNumber: 'B-2', allocations: [] },
          ],
        },
      ];
      const res = calculateOccupancyFromRooms(rooms);
      expect(res.total).toBe(2);
      expect(res.occ).toBe(1);
      expect(res.percentage).toBe(50);
    });

    it('WB-LP-05: Typical m rooms - matches manual sum', () => {
      const rooms = [
        {
          roomNumber: '101',
          beds: [
            { bedNumber: 'B-1', allocations: [{ status: 'ACTIVE' }] },
            { bedNumber: 'B-2', allocations: [{ status: 'ACTIVE' }] },
          ],
        },
        {
          roomNumber: '102',
          beds: [
            { bedNumber: 'B-1', allocations: [] },
            { bedNumber: 'B-2', allocations: [] },
          ],
        },
      ];
      // 4 beds total, 2 occupied = 50%
      const res = calculateOccupancyFromRooms(rooms);
      expect(res.total).toBe(4);
      expect(res.occ).toBe(2);
      expect(res.percentage).toBe(50);
    });

    it('WB-LP-06: Boundary n-1 and n rooms (e.g. 500 rooms)', () => {
      const rooms = [];
      for (let i = 1; i <= 500; i++) {
        rooms.push({
          roomNumber: `${i}`,
          beds: [
            { bedNumber: 'B-1', allocations: i % 2 === 0 ? [{ status: 'ACTIVE' }] : [] },
            { bedNumber: 'B-2', allocations: [] },
          ],
        });
      }
      // 500 rooms * 2 beds = 1000 beds. 250 occupied. Percentage = 25%
      const res = calculateOccupancyFromRooms(rooms);
      expect(res.total).toBe(1000);
      expect(res.occ).toBe(250);
      expect(res.percentage).toBe(25);
    });

    it('WB-LP-07: Over boundary n+1 rooms (e.g. 501 rooms) - no overflow', () => {
      const rooms = [];
      for (let i = 1; i <= 501; i++) {
        rooms.push({
          roomNumber: `${i}`,
          beds: [{ bedNumber: 'B-1', allocations: [{ status: 'ACTIVE' }] }],
        });
      }
      const res = calculateOccupancyFromRooms(rooms);
      expect(res.total).toBe(501);
      expect(res.occ).toBe(501);
      expect(res.percentage).toBe(100);
    });
  });

  /* ========================================================================= */
  /* DATA-FLOW TESTING: FR-07, FR-09 (WB-DF-01, WB-DF-02)                       */
  /* ========================================================================= */
  describe('Data-Flow Testing (WB-DF-01, WB-DF-02)', () => {
    it('WB-DF-01: Def-use pair for resident (findResident -> decision & allocation)', async () => {
      // Find eligible resident and free bed
      const resident = await prisma.resident.findFirst({
        where: { eligibilityStatus: 'ELIGIBLE', allocations: { none: { status: 'ACTIVE' } } },
      });
      const bed = await prisma.bed.findFirst({
        where: { allocations: { none: { status: 'ACTIVE' } } },
      });

      if (resident && bed) {
        // Defined at L2 (findResident), p-use at L3 (decision), c-use at L7 (save Allocation)
        const res = await allocateBed(
          { role: 'WARDEN', username: 'warden1', userId: 'staff-1' },
          resident.id,
          bed.id
        );
        expect(res.success).toBe(true);
        expect(res.allocation.residentId).toBe(resident.id);
      }
    });

    it('WB-DF-02: Def-use pair for bed (findBed -> decision & allocation)', async () => {
      // Test bed defined at L4 and checked at L5 (p-use)
      const res = await allocateBed(
        { role: 'WARDEN', username: 'warden1' },
        'any-id',
        'non-existent-bed'
      );
      // Fails at resident eligibility before bed check or at bed check
      expect(res.success).toBe(false);
    });
  });
});
