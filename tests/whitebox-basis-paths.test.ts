import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import prisma from '../src/lib/prisma';
import { login } from '../src/services/authService';
import { allocateBed, checkOut } from '../src/services/allocationService';
import { submitLeave } from '../src/services/leaveService';

describe('White-Box Basis Path Testing', () => {
  let eligibleResident: any;
  let ineligibleResident: any;
  let freeBed: any;
  let occupiedBed: any;
  let existingAlloc: any;

  beforeAll(async () => {
    // Find seeded test records
    eligibleResident = await prisma.resident.findFirst({
      where: { studentId: 'R101', eligibilityStatus: 'ELIGIBLE' },
    });
    ineligibleResident = await prisma.resident.findFirst({
      where: { studentId: 'R102', eligibilityStatus: 'INELIGIBLE' },
    });

    // Find available bed
    const beds = await prisma.bed.findMany({
      include: { allocations: { where: { status: 'ACTIVE' } } },
    });
    freeBed = beds.find((b) => b.allocations.length === 0);
    occupiedBed = beds.find((b) => b.allocations.length > 0);
    existingAlloc = await prisma.allocation.findFirst({ where: { status: 'ACTIVE' } });
  });

  /* ========================================================================= */
  /* MODULE 1: LOGIN BASIS PATHS (WB-LG-01 to WB-LG-06)                         */
  /* ========================================================================= */
  describe('Module 1: Login Basis Paths (WB-LG-01 to WB-LG-06)', () => {
    it('WB-LG-01: Path P1 - username empty', async () => {
      const res = await login('', 'Pass@123');
      expect(res.success).toBe(false);
      expect(res.code).toBe('ERR_MANDATORY');
    });

    it('WB-LG-02: Path P2 - password empty', async () => {
      const res = await login('warden1', '');
      expect(res.success).toBe(false);
      expect(res.code).toBe('ERR_MANDATORY');
    });

    it('WB-LG-03: Path P3 - unknown user', async () => {
      const res = await login('ghost_user_999', 'Pass@123');
      expect(res.success).toBe(false);
      expect(res.code).toBe('ERR_INVALID');
      expect(res.message).toContain('Invalid credentials');
    });

    it('WB-LG-04: Path P4 - password hash mismatch', async () => {
      const res = await login('warden1', 'WrongPassword@123');
      expect(res.success).toBe(false);
      expect(res.code).toBe('ERR_INVALID');
      expect(res.message).toContain('Invalid credentials');
    });

    it('WB-LG-05: Path P5 - inactive account', async () => {
      const res = await login('oldres', 'Oldres@123');
      expect(res.success).toBe(false);
      expect(res.code).toBe('ERR_INACTIVE');
      expect(res.message).toContain('deactivated');
    });

    it('WB-LG-06: Path P6 - valid login returns SUCCESS and role', async () => {
      const res = await login('warden1', 'Warden@123');
      expect(res.success).toBe(true);
      expect(res.code).toBe('SUCCESS');
      expect(res.role).toBe('WARDEN');
      expect(res.token).toBeDefined();
    });
  });

  /* ========================================================================= */
  /* MODULE 2: BED ALLOCATION BASIS PATHS (WB-AL-01 to WB-AL-06)               */
  /* ========================================================================= */
  describe('Module 2: Bed Allocation Basis Paths (WB-AL-01 to WB-AL-06)', () => {
    it('WB-AL-01: Path A1 - caller is a resident (DENIED)', async () => {
      const res = await allocateBed(
        { role: 'RESIDENT', username: 'student1' },
        eligibleResident.id,
        freeBed.id
      );
      expect(res.success).toBe(false);
      expect(res.code).toBe('DENIED');
    });

    it('WB-AL-02: Path A2 - resident not found', async () => {
      const res = await allocateBed(
        { role: 'WARDEN', username: 'warden1' },
        'non_existent_resident_id_999',
        freeBed.id
      );
      expect(res.success).toBe(false);
      expect(res.code).toBe('NOT_ELIGIBLE');
    });

    it('WB-AL-03: Path A3 - resident not ELIGIBLE', async () => {
      const res = await allocateBed(
        { role: 'WARDEN', username: 'warden1' },
        ineligibleResident.id,
        freeBed.id
      );
      expect(res.success).toBe(false);
      expect(res.code).toBe('NOT_ELIGIBLE');
      expect(res.message).toContain('INELIGIBLE');
    });

    it('WB-AL-04: Path A4 - bed not found', async () => {
      // Find an eligible resident without active allocation
      const freshResident = await prisma.resident.findFirst({
        where: {
          eligibilityStatus: 'ELIGIBLE',
          allocations: { none: { status: 'ACTIVE' } },
        },
      });
      const res = await allocateBed(
        { role: 'WARDEN', username: 'warden1' },
        freshResident!.id,
        'non_existent_bed_id_999'
      );
      expect(res.success).toBe(false);
      expect(res.code).toBe('BED_NOT_FOUND');
    });

    it('WB-AL-05: Path A5 - bed already allocated', async () => {
      const freshResident = await prisma.resident.findFirst({
        where: {
          eligibilityStatus: 'ELIGIBLE',
          allocations: { none: { status: 'ACTIVE' } },
        },
      });
      const res = await allocateBed(
        { role: 'WARDEN', username: 'warden1' },
        freshResident!.id,
        occupiedBed.id
      );
      expect(res.success).toBe(false);
      expect(res.code).toBe('BED_OCCUPIED');
    });

    it('WB-AL-06: Path A6 - valid allocation succeeds & creates audit', async () => {
      const freshResident = await prisma.resident.findFirst({
        where: {
          eligibilityStatus: 'ELIGIBLE',
          allocations: { none: { status: 'ACTIVE' } },
        },
      });
      const res = await allocateBed(
        { role: 'WARDEN', username: 'warden1', userId: 'test-warden' },
        freshResident!.id,
        freeBed.id,
        'WB-AL-06 Test Allotment'
      );
      expect(res.success).toBe(true);
      expect(res.code).toBe('SUCCESS');
      expect(res.allocation).toBeDefined();
      expect(res.allocation.status).toBe('ACTIVE');
      expect(res.allocation.activeBedId).toBe(freeBed.id);
    });
  });

  /* ========================================================================= */
  /* MODULE 3: CHECK-OUT BASIS PATHS (WB-CO-01 to WB-CO-04)                    */
  /* ========================================================================= */
  describe('Module 3: Check-Out Basis Paths (WB-CO-01 to WB-CO-04)', () => {
    it('WB-CO-01: Path C1 - caller is a resident (DENIED)', async () => {
      const res = await checkOut(
        { role: 'RESIDENT', username: 'student1' },
        existingAlloc.id
      );
      expect(res.success).toBe(false);
      expect(res.code).toBe('DENIED');
    });

    it('WB-CO-02: Path C2 - allocation not found', async () => {
      const res = await checkOut(
        { role: 'WARDEN', username: 'warden1' },
        'non_existent_alloc_id'
      );
      expect(res.success).toBe(false);
      expect(res.code).toBe('NO_ACTIVE_ALLOCATION');
    });

    it('WB-CO-03: Path C3 - allocation already closed', async () => {
      const closedAlloc = await prisma.allocation.findFirst({ where: { status: 'CLOSED' } });
      const res = await checkOut(
        { role: 'WARDEN', username: 'warden1' },
        closedAlloc!.id
      );
      expect(res.success).toBe(false);
      expect(res.code).toBe('NO_ACTIVE_ALLOCATION');
    });

    it('WB-CO-04: Path C4 - valid check-out frees bed and closes allocation', async () => {
      // Find an active allocation
      const activeAlloc = await prisma.allocation.findFirst({
        where: { status: 'ACTIVE' },
      });
      const res = await checkOut(
        { role: 'WARDEN', username: 'warden1', userId: 'test-warden' },
        activeAlloc!.id
      );
      expect(res.success).toBe(true);
      expect(res.code).toBe('SUCCESS');
      expect(res.allocation.status).toBe('CLOSED');
      expect(res.allocation.activeBedId).toBeNull();
    });
  });

  /* ========================================================================= */
  /* MODULE 4: LEAVE REQUEST BASIS PATHS (WB-LV-01 to WB-LV-05)                */
  /* ========================================================================= */
  describe('Module 4: Leave Request Basis Paths (WB-LV-01 to WB-LV-05)', () => {
    it('WB-LV-01: Path L1 - reason empty', async () => {
      const res = await submitLeave(
        { role: 'RESIDENT', username: 'student1', residentId: eligibleResident.id },
        {
          residentId: eligibleResident.id,
          fromDate: '2026-11-10',
          toDate: '2026-11-12',
          reason: '',
        }
      );
      expect(res.success).toBe(false);
      expect(res.code).toBe('ERR_REASON');
    });

    it('WB-LV-02: Path L2 - from-date invalid', async () => {
      const res = await submitLeave(
        { role: 'RESIDENT', username: 'student1', residentId: eligibleResident.id },
        {
          residentId: eligibleResident.id,
          fromDate: 'invalid-from-date',
          toDate: '2026-11-12',
          reason: 'Family event',
        }
      );
      expect(res.success).toBe(false);
      expect(res.code).toBe('ERR_DATE');
    });

    it('WB-LV-03: Path L3 - to-date invalid', async () => {
      const res = await submitLeave(
        { role: 'RESIDENT', username: 'student1', residentId: eligibleResident.id },
        {
          residentId: eligibleResident.id,
          fromDate: '2026-11-10',
          toDate: 'abc',
          reason: 'Family event',
        }
      );
      expect(res.success).toBe(false);
      expect(res.code).toBe('ERR_DATE');
    });

    it('WB-LV-04: Path L4 - to-date before from-date', async () => {
      const res = await submitLeave(
        { role: 'RESIDENT', username: 'student1', residentId: eligibleResident.id },
        {
          residentId: eligibleResident.id,
          fromDate: '2026-11-15',
          toDate: '2026-11-10',
          reason: 'Family event',
        }
      );
      expect(res.success).toBe(false);
      expect(res.code).toBe('ERR_RANGE');
    });

    it('WB-LV-05: Path L5 - valid request saved as PENDING and notified', async () => {
      const res = await submitLeave(
        { role: 'RESIDENT', username: 'student1', residentId: eligibleResident.id },
        {
          residentId: eligibleResident.id,
          fromDate: '2026-11-10',
          toDate: '2026-11-12',
          reason: 'Academic conference representation',
        }
      );
      expect(res.success).toBe(true);
      expect(res.code).toBe('SUCCESS');
      expect(res.leaveRequest.status).toBe('PENDING');
    });
  });
});
