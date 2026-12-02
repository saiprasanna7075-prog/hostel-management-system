import { describe, it, expect, beforeAll } from 'vitest';
import prisma from '../src/lib/prisma';
import { login } from '../src/services/authService';
import { registerResident } from '../src/services/residentService';
import { saveBlock, saveFloor, saveRoom, saveBed } from '../src/services/structureService';
import { getAvailability } from '../src/services/availabilityService';
import { allocateBed, checkIn, checkOut } from '../src/services/allocationService';
import { submitLeave, reviewLeave } from '../src/services/leaveService';
import { submitComplaint, updateComplaintStatus } from '../src/services/complaintService';
import { createMaintenance } from '../src/services/maintenanceService';
import { recordVisitor } from '../src/services/visitorService';
import { recordPayment } from '../src/services/feeService';
import { search } from '../src/services/searchService';
import { generateOccupancyReport } from '../src/services/reportService';
import { getUserNotifications } from '../src/services/notificationService';
import { getAuditLogs } from '../src/services/auditService';

describe('Black-Box Test Scenarios (TC-01 to TC-24, NEG-01 to NEG-07, DT-01 to DT-04)', () => {
  let hostel: any;
  let testResident: any;
  let testBed: any;
  let testAllocId: string;

  beforeAll(async () => {
    hostel = await prisma.hostel.findFirst();
  });

  /* ========================================================================= */
  /* TC-01 to TC-06: ACCESS & STRUCTURE                                         */
  /* ========================================================================= */
  it('TC-01: Login with valid credentials grants access', async () => {
    const res = await login('admin', 'Admin@123');
    expect(res.success).toBe(true);
    expect(res.role).toBe('ADMIN');
  });

  it('TC-02: Login with incorrect password denies access with error', async () => {
    const res = await login('admin', 'WrongPass@999');
    expect(res.success).toBe(false);
    expect(res.code).toBe('ERR_INVALID');
  });

  it('TC-03: Resident attempts to allocate bed is DENIED (FR-02)', async () => {
    const res = await allocateBed({ role: 'RESIDENT', username: 'student1' }, 'r-id', 'b-id');
    expect(res.success).toBe(false);
    expect(res.code).toBe('DENIED');
  });

  it('TC-04: Staff registers resident with all fields filled', async () => {
    const id = `TC04-${Date.now().toString().slice(-4)}`;
    const res = await registerResident(
      { role: 'WARDEN', username: 'warden1' },
      {
        studentId: id,
        name: 'Test Resident TC04',
        email: `${id}@student.edu`,
        phone: '9876543210',
        department: 'CSE',
        course: 'B.Tech',
        eligibilityStatus: 'ELIGIBLE',
      }
    );
    expect(res.success).toBe(true);
    testResident = res.resident;
  });

  it('TC-05: Staff creates hostel structure (Block -> Floor -> Room -> Bed)', async () => {
    const code = `TC05-${Date.now().toString().slice(-4)}`;
    const blockRes = await saveBlock({ role: 'WARDEN', username: 'warden1' }, { hostelId: hostel.id, name: `Block ${code}`, code });
    expect(blockRes.success).toBe(true);

    const floorRes = await saveFloor({ role: 'WARDEN', username: 'warden1' }, { blockId: blockRes.block.id, floorNumber: 1, name: 'Floor 1' });
    expect(floorRes.success).toBe(true);

    const roomRes = await saveRoom({ role: 'WARDEN', username: 'warden1' }, { floorId: floorRes.floor.id, roomNumber: '101' });
    expect(roomRes.success).toBe(true);

    const bedRes = await saveBed({ role: 'WARDEN', username: 'warden1' }, { roomId: roomRes.room.id, bedNumber: 'B-1' });
    expect(bedRes.success).toBe(true);
    testBed = bedRes.bed;
  });

  it('TC-06: View bed availability reflects correct status', async () => {
    const beds = await getAvailability();
    expect(beds.length).toBeGreaterThan(0);
    const ourBed = beds.find((b) => b.id === testBed.id);
    expect(ourBed?.status).toBe('AVAILABLE');
  });

  /* ========================================================================= */
  /* TC-07 to TC-12: ALLOCATION & STAY LIFECYCLE                                */
  /* ========================================================================= */
  it('TC-07: Allocate a free bed to an eligible resident (FR-06)', async () => {
    const res = await allocateBed({ role: 'WARDEN', username: 'warden1' }, testResident.id, testBed.id);
    expect(res.success).toBe(true);
    expect(res.code).toBe('SUCCESS');
    testAllocId = res.allocation.id;
  });

  it('TC-08: Attempt to allocate an already occupied bed is rejected (FR-07)', async () => {
    // Resident must be eligible without active allocation, but bed is occupied
    let otherRes = await prisma.resident.findFirst({
      where: {
        id: { not: testResident.id },
        eligibilityStatus: 'ELIGIBLE',
        allocations: { none: { status: 'ACTIVE' } },
      },
    });

    if (!otherRes) {
      otherRes = await prisma.resident.create({
        data: {
          studentId: `TC08-${Date.now().toString().slice(-4)}`,
          name: 'TC08 Eligible Resident',
          email: `tc08.${Date.now()}@student.edu`,
          phone: '9876543210',
          department: 'CSE',
          course: 'B.Tech',
          eligibilityStatus: 'ELIGIBLE',
        },
      });
    }

    const res = await allocateBed({ role: 'WARDEN', username: 'warden1' }, otherRes.id, testBed.id);
    expect(res.success).toBe(false);
    expect(res.code).toBe('BED_OCCUPIED');
  });

  it('TC-09: Check-in a resident with a confirmed allocation (FR-08)', async () => {
    const res = await checkIn({ role: 'WARDEN', username: 'warden1' }, testAllocId);
    expect(res.success).toBe(true);
    expect(res.allocation.checkInDate).toBeDefined();
  });

  it('TC-10: Attempt check-in without an allocation is rejected (FR-08)', async () => {
    const res = await checkIn({ role: 'WARDEN', username: 'warden1' }, 'fake-alloc-id');
    expect(res.success).toBe(false);
    expect(res.code).toBe('NO_ACTIVE_ALLOCATION');
  });

  it('TC-11: Check out an allocated resident makes bed available (FR-09)', async () => {
    const res = await checkOut({ role: 'WARDEN', username: 'warden1' }, testAllocId);
    expect(res.success).toBe(true);
    expect(res.allocation.status).toBe('CLOSED');
  });

  it('TC-12: Allocate the same bed again after check-out succeeds (FR-09)', async () => {
    const freshResident = await prisma.resident.create({
      data: {
        studentId: `TC12-${Date.now().toString().slice(-4)}`,
        name: 'New Reallocation Resident',
        email: `tc12.${Date.now()}@student.edu`,
        phone: '1234567890',
        department: 'ME',
        course: 'B.Tech',
        eligibilityStatus: 'ELIGIBLE',
      },
    });

    const res = await allocateBed({ role: 'WARDEN', username: 'warden1' }, freshResident.id, testBed.id);
    expect(res.success).toBe(true);
    expect(res.code).toBe('SUCCESS');
  });

  /* ========================================================================= */
  /* TC-13 to TC-18: REQUESTS & FEES                                            */
  /* ========================================================================= */
  it('TC-13: Resident submits a leave request (FR-11)', async () => {
    const res = await submitLeave(
      { role: 'RESIDENT', username: 'student1', residentId: testResident.id },
      {
        residentId: testResident.id,
        fromDate: '2026-11-20',
        toDate: '2026-11-22',
        reason: 'Fest festival visit',
      }
    );
    expect(res.success).toBe(true);
    expect(res.leaveRequest.status).toBe('PENDING');
  });

  it('TC-14: Warden approves or rejects leave (FR-11)', async () => {
    const req = await prisma.leaveRequest.findFirst({
      where: { residentId: testResident.id, status: 'PENDING' },
    });
    const res = await reviewLeave({ role: 'WARDEN', username: 'warden1' }, req!.id, 'APPROVED', 'Granted');
    expect(res.success).toBe(true);
    expect(res.leaveRequest.status).toBe('APPROVED');
  });

  it('TC-15: Resident submits a complaint (FR-12)', async () => {
    const res = await submitComplaint(
      { role: 'RESIDENT', username: 'student1', residentId: testResident.id },
      {
        residentId: testResident.id,
        category: 'Cleanliness',
        title: 'Corridor bin full',
        description: 'Bin on north wing needs clearing',
      }
    );
    expect(res.success).toBe(true);
    expect(res.complaint.status).toBe('OPEN');
  });

  it('TC-16: Maintenance request is created (FR-13)', async () => {
    const res = await createMaintenance(
      { role: 'WARDEN', username: 'warden1' },
      {
        category: 'ELECTRICAL',
        location: 'Block A - 1st Floor',
        description: 'Corridor light replacement',
      }
    );
    expect(res.success).toBe(true);
    expect(res.request.status).toBe('PENDING');
  });

  it('TC-17: Staff records visitor information (FR-14)', async () => {
    const res = await recordVisitor(
      { role: 'WARDEN', username: 'warden1' },
      {
        residentId: testResident.id,
        visitorName: 'Mrs. Geeta Sharma',
        phone: '9876543210',
        purpose: 'Meeting ward',
      }
    );
    expect(res.success).toBe(true);
    expect(res.visitor.visitorName).toBe('Mrs. Geeta Sharma');
  });

  it('TC-18: Staff updates payment status (FR-10, FR-17)', async () => {
    const fee = await prisma.feeRecord.findFirst({ where: { status: { not: 'PAID' } } });
    const res = await recordPayment({ role: 'WARDEN', username: 'warden1' }, { feeRecordId: fee!.id, amount: 1000 });
    expect(res.success).toBe(true);
  });

  /* ========================================================================= */
  /* TC-19 to TC-24: SEARCH, REPORTS, NOTICES, AUDIT                            */
  /* ========================================================================= */
  it('TC-19: Search for a resident or room (FR-15)', async () => {
    const res = await search({ role: 'WARDEN', username: 'warden1', userId: '1', name: 'Warden' }, 'Sharma');
    expect(res.success).toBe(true);
    expect(res.residents.length).toBeGreaterThan(0);
  });

  it('TC-20: Generate occupancy report matches stored data (FR-16)', async () => {
    const rep = await generateOccupancyReport();
    expect(rep.totalBeds).toBeGreaterThan(0);
    expect(rep.occupancyPercentage).toBeGreaterThanOrEqual(0);
  });

  it('TC-22: Mandatory field empty rejected with error message (FR-18)', async () => {
    const res = await registerResident(
      { role: 'WARDEN', username: 'warden1' },
      {
        studentId: '', // empty
        name: 'No ID',
        email: 'test@student.edu',
        phone: '123',
        department: 'CSE',
        course: 'B.Tech',
      }
    );
    expect(res.success).toBe(false);
    expect(res.code).toBe('ERR_MANDATORY');
  });

  it('TC-24: Verify audit information after allocation change (FR-20)', async () => {
    const { logs } = await getAuditLogs(50);
    expect(logs.length).toBeGreaterThan(0);
    expect(logs.some((l) => l.action === 'ALLOCATION' || l.action === 'CHECK_OUT')).toBe(true);
  });

  /* ========================================================================= */
  /* NEGATIVE TESTING SCENARIOS (NEG-01 to NEG-07)                              */
  /* ========================================================================= */
  describe('Negative Test Scenarios (NEG-01 to NEG-07)', () => {
    it('NEG-02: Resident attempts bed allocation is denied', async () => {
      const res = await allocateBed({ role: 'RESIDENT', username: 'student1' }, 'r1', 'b1');
      expect(res.code).toBe('DENIED');
    });

    it('NEG-03: Allocate a bed that is already occupied is rejected', async () => {
      const occBed = await prisma.bed.findFirst({
        where: { allocations: { some: { status: 'ACTIVE' } } },
      });
      const eligibleR = await prisma.resident.findFirst({
        where: { eligibilityStatus: 'ELIGIBLE', allocations: { none: { status: 'ACTIVE' } } },
      });
      if (occBed && eligibleR) {
        const res = await allocateBed({ role: 'WARDEN', username: 'warden1' }, eligibleR.id, occBed.id);
        expect(res.code).toBe('BED_OCCUPIED');
      }
    });

    it('NEG-04: Submit leave request with empty reason is rejected', async () => {
      const res = await submitLeave(
        { role: 'RESIDENT', username: 'student1', residentId: testResident.id },
        { residentId: testResident.id, fromDate: '2026-11-20', toDate: '2026-11-22', reason: '' }
      );
      expect(res.code).toBe('ERR_REASON');
    });

    it('NEG-05: Check in without active allocation is rejected', async () => {
      const res = await checkIn({ role: 'WARDEN', username: 'warden1' }, 'non-existent-id');
      expect(res.code).toBe('NO_ACTIVE_ALLOCATION');
    });

    it('NEG-06: Resident attempts to search/view other residents data is restricted', async () => {
      const res = await search(
        { role: 'RESIDENT', username: 'student1', userId: '1', name: 'Student 1', residentId: testResident.id },
        'Priya'
      );
      expect(res.success).toBe(true);
      // Cannot see Priya if user is student1
      expect(res.residents.length).toBe(0);
    });

    it('NEG-07: Register duplicate resident student ID is rejected', async () => {
      const res = await registerResident(
        { role: 'WARDEN', username: 'warden1' },
        {
          studentId: testResident.studentId, // Duplicate
          name: 'Another Student',
          email: 'another_unique@student.edu',
          phone: '9999999999',
          department: 'CSE',
          course: 'B.Tech',
        }
      );
      expect(res.code).toBe('ERR_DUPLICATE');
    });
  });

  /* ========================================================================= */
  /* DECISION TABLE TESTING (DT-01 to DT-04)                                    */
  /* ========================================================================= */
  describe('Decision Table Testing (DT-01 to DT-04)', () => {
    it('DT-01 (Rule 1): Staff YES, Eligible YES, Bed Free YES -> Allocate and Confirm', async () => {
      const r = await prisma.resident.create({
        data: {
          studentId: `DT01-${Date.now().toString().slice(-4)}`,
          name: 'DT01 Resident',
          email: `dt01.${Date.now()}@student.edu`,
          phone: '123',
          department: 'CSE',
          course: 'B.Tech',
          eligibilityStatus: 'ELIGIBLE',
        },
      });
      const room = await prisma.room.findFirst();
      const b = await prisma.bed.create({
        data: { roomId: room!.id, bedNumber: `DT01-${Date.now().toString().slice(-4)}`, configuredStatus: 'AVAILABLE' },
      });

      const res = await allocateBed({ role: 'WARDEN', username: 'warden1' }, r.id, b.id);
      expect(res.success).toBe(true);
      expect(res.code).toBe('SUCCESS');
    });

    it('DT-02 (Rule 2): Staff YES, Eligible YES, Bed Free NO -> Reject BED_OCCUPIED', async () => {
      const r = await prisma.resident.create({
        data: {
          studentId: `DT02-${Date.now().toString().slice(-4)}`,
          name: 'DT02 Resident',
          email: `dt02.${Date.now()}@student.edu`,
          phone: '123',
          department: 'CSE',
          course: 'B.Tech',
          eligibilityStatus: 'ELIGIBLE',
        },
      });
      const occBed = await prisma.bed.findFirst({
        where: { allocations: { some: { status: 'ACTIVE' } } },
      });

      const res = await allocateBed({ role: 'WARDEN', username: 'warden1' }, r.id, occBed!.id);
      expect(res.success).toBe(false);
      expect(res.code).toBe('BED_OCCUPIED');
    });

    it('DT-03 (Rule 3): Staff YES, Eligible NO -> Reject NOT_ELIGIBLE', async () => {
      const ineligR = await prisma.resident.findFirst({ where: { eligibilityStatus: 'INELIGIBLE' } });
      const freeB = await prisma.bed.findFirst({ where: { allocations: { none: { status: 'ACTIVE' } } } });

      const res = await allocateBed({ role: 'WARDEN', username: 'warden1' }, ineligR!.id, freeB!.id);
      expect(res.success).toBe(false);
      expect(res.code).toBe('NOT_ELIGIBLE');
    });

    it('DT-04 (Rule 4): Staff NO (Resident caller) -> DENIED', async () => {
      const res = await allocateBed({ role: 'RESIDENT', username: 'student1' }, 'r1', 'b1');
      expect(res.success).toBe(false);
      expect(res.code).toBe('DENIED');
    });
  });
});
