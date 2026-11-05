import { describe, it, expect, beforeAll } from 'vitest';
import prisma from '../src/lib/prisma';
import { registerResident, updateResident } from '../src/services/residentService';
import { saveRoom, saveBed } from '../src/services/structureService';
import { getAvailability, computeBedStatus } from '../src/services/availabilityService';
import { checkIn } from '../src/services/allocationService';
import { recordPayment } from '../src/services/feeService';
import { reviewLeave, submitLeave } from '../src/services/leaveService';
import { notify } from '../src/services/notificationService';
import { submitComplaint, updateComplaintStatus } from '../src/services/complaintService';
import { createMaintenance } from '../src/services/maintenanceService';
import { recordVisitor } from '../src/services/visitorService';
import { search } from '../src/services/searchService';

describe('White-Box Unit Test Groups', () => {
  let sampleFloor: any;
  let sampleRoom: any;
  let sampleResident: any;
  let sampleAlloc: any;
  let sampleFeeRecord: any;

  beforeAll(async () => {
    sampleFloor = await prisma.floor.findFirst();
    sampleRoom = await prisma.room.findFirst({ include: { beds: true } });
    sampleResident = await prisma.resident.findFirst({ where: { studentId: 'R101' } });
    sampleAlloc = await prisma.allocation.findFirst({ where: { status: 'ACTIVE' } });
    sampleFeeRecord = await prisma.feeRecord.findFirst({ where: { status: { not: 'PAID' } } });
  });

  /* ========================================================================= */
  /* RESIDENTS: WB-RR-01 to WB-RR-03                                            */
  /* ========================================================================= */
  describe('Resident Registration (WB-RR-01 to WB-RR-03)', () => {
    it('WB-RR-01: mandatory field missing rejected and field flagged', async () => {
      const res = await registerResident(
        { role: 'WARDEN', username: 'warden1' },
        {
          studentId: 'R999',
          name: '', // missing
          email: 'test@student.edu',
          phone: '+91 9999999999',
          department: 'CSE',
          course: 'B.Tech',
        }
      );
      expect(res.success).toBe(false);
      expect(res.code).toBe('ERR_MANDATORY');
      expect(res.field).toBe('name');
    });

    it('WB-RR-02: duplicate resident ID rejected', async () => {
      const res = await registerResident(
        { role: 'WARDEN', username: 'warden1' },
        {
          studentId: 'R101', // already exists
          name: 'Duplicate Student',
          email: 'unique_email_123@student.edu',
          phone: '+91 9999999999',
          department: 'CSE',
          course: 'B.Tech',
        }
      );
      expect(res.success).toBe(false);
      expect(res.code).toBe('ERR_DUPLICATE');
    });

    it('WB-RR-03: valid data saved and searchable', async () => {
      const uniqueId = `R${Date.now().toString().slice(-4)}`;
      const res = await registerResident(
        { role: 'WARDEN', username: 'warden1' },
        {
          studentId: uniqueId,
          name: 'Tarun Verma',
          email: `tarun.${uniqueId}@student.edu`,
          phone: '+91 98765 99999',
          department: 'Computer Science',
          course: 'B.Tech CSE',
          gender: 'MALE',
        }
      );
      expect(res.success).toBe(true);
      expect(res.code).toBe('SUCCESS');
      expect(res.resident.studentId).toBe(uniqueId);
    });
  });

  /* ========================================================================= */
  /* STRUCTURE: WB-HS-01 to WB-HS-03                                            */
  /* ========================================================================= */
  describe('Hostel Structure (WB-HS-01 to WB-HS-03)', () => {
    it('WB-HS-01: duplicate room number on same floor rejected', async () => {
      const res = await saveRoom(
        { role: 'WARDEN', username: 'warden1' },
        { floorId: sampleFloor.id, roomNumber: '101' }
      );
      expect(res.success).toBe(false);
      expect(res.code).toBe('ERR_DUPLICATE');
    });

    it('WB-HS-02: save bed to existing room saved as AVAILABLE', async () => {
      const uniqueBedNum = `B-TEST-${Date.now().toString().slice(-4)}`;
      const res = await saveBed(
        { role: 'WARDEN', username: 'warden1' },
        { roomId: sampleRoom.id, bedNumber: uniqueBedNum }
      );
      expect(res.success).toBe(true);
      expect(res.code).toBe('SUCCESS');
      expect(res.bed.configuredStatus).toBe('AVAILABLE');
    });

    it('WB-HS-03: save bed to missing room rejected', async () => {
      const res = await saveBed(
        { role: 'WARDEN', username: 'warden1' },
        { roomId: 'non_existent_room_999', bedNumber: 'B-99' }
      );
      expect(res.success).toBe(false);
      expect(res.code).toBe('ERR_NOT_FOUND');
    });
  });

  /* ========================================================================= */
  /* AVAILABILITY: WB-AV-01 to WB-AV-02                                         */
  /* ========================================================================= */
  describe('Availability Calculation (WB-AV-01 to WB-AV-02)', () => {
    it('WB-AV-01: allocated bed computed status is ALLOCATED or CHECKED_IN', () => {
      const status = computeBedStatus({
        configuredStatus: 'AVAILABLE',
        allocations: [{ status: 'ACTIVE', checkInDate: null }],
      });
      expect(status).toBe('ALLOCATED');

      const checkedInStatus = computeBedStatus({
        configuredStatus: 'AVAILABLE',
        allocations: [{ status: 'ACTIVE', checkInDate: new Date() }],
      });
      expect(checkedInStatus).toBe('CHECKED_IN');
    });

    it('WB-AV-02: free bed computed status is AVAILABLE', () => {
      const status = computeBedStatus({
        configuredStatus: 'AVAILABLE',
        allocations: [],
      });
      expect(status).toBe('AVAILABLE');
    });
  });

  /* ========================================================================= */
  /* CHECK-IN: WB-CI-01 to WB-CI-03                                             */
  /* ========================================================================= */
  describe('Check-In (WB-CI-01 to WB-CI-03)', () => {
    it('WB-CI-01: check-in with no active allocation rejected', async () => {
      const res = await checkIn(
        { role: 'WARDEN', username: 'warden1' },
        'non_existent_alloc_id'
      );
      expect(res.success).toBe(false);
      expect(res.code).toBe('NO_ACTIVE_ALLOCATION');
    });

    it('WB-CI-02: valid check-in records check-in date', async () => {
      // Find an active allocation not yet checked in
      let uncheckAlloc = await prisma.allocation.findFirst({
        where: { status: 'ACTIVE', checkInDate: null },
      });

      if (!uncheckAlloc) {
        // Create one for this test
        const resR = await prisma.resident.findFirst({
          where: { eligibilityStatus: 'ELIGIBLE', allocations: { none: { status: 'ACTIVE' } } },
        });
        const freeB = await prisma.bed.findFirst({
          where: { allocations: { none: { status: 'ACTIVE' } } },
        });
        uncheckAlloc = await prisma.allocation.create({
          data: {
            residentId: resR!.id,
            bedId: freeB!.id,
            activeBedId: freeB!.id,
            status: 'ACTIVE',
            allocatedBy: 'warden1',
          },
        });
      }

      const res = await checkIn(
        { role: 'WARDEN', username: 'warden1' },
        uncheckAlloc.id
      );
      expect(res.success).toBe(true);
      expect(res.code).toBe('SUCCESS');
      expect(res.allocation.checkInDate).toBeDefined();
    });

    it('WB-CI-03: second check-in on already checked-in allocation rejected', async () => {
      const checkedInAlloc = await prisma.allocation.findFirst({
        where: { status: 'ACTIVE', checkInDate: { not: null } },
      });
      const res = await checkIn(
        { role: 'WARDEN', username: 'warden1' },
        checkedInAlloc!.id
      );
      expect(res.success).toBe(false);
      expect(res.code).toBe('ALREADY_CHECKED_IN');
    });
  });

  /* ========================================================================= */
  /* FEES: WB-FE-01 to WB-FE-03                                                 */
  /* ========================================================================= */
  describe('Fee Payments (WB-FE-01 to WB-FE-03)', () => {
    it('WB-FE-01: payment amount <= 0 rejected', async () => {
      const res1 = await recordPayment(
        { role: 'WARDEN', username: 'warden1' },
        { feeRecordId: sampleFeeRecord.id, amount: 0 }
      );
      expect(res1.success).toBe(false);
      expect(res1.code).toBe('ERR_AMOUNT');

      const res2 = await recordPayment(
        { role: 'WARDEN', username: 'warden1' },
        { feeRecordId: sampleFeeRecord.id, amount: -500 }
      );
      expect(res2.success).toBe(false);
      expect(res2.code).toBe('ERR_AMOUNT');
    });

    it('WB-FE-02: partial payment leaves status PARTIALLY_PAID and computes balance', async () => {
      // Create fresh fee record
      const fee = await prisma.feeRecord.create({
        data: {
          residentId: sampleResident.id,
          feeType: 'Test Term Fee',
          totalAmount: 10000,
          amountPaid: 0,
          balance: 10000,
          status: 'PENDING',
          dueDate: new Date('2026-12-31'),
        },
      });

      const res = await recordPayment(
        { role: 'WARDEN', username: 'warden1' },
        { feeRecordId: fee.id, amount: 4000 }
      );
      expect(res.success).toBe(true);
      expect(res.feeRecord.status).toBe('PARTIALLY_PAID');
      expect(res.feeRecord.balance).toBe(6000);
    });

    it('WB-FE-03: full payment sets status PAID and balance 0', async () => {
      const fee = await prisma.feeRecord.create({
        data: {
          residentId: sampleResident.id,
          feeType: 'Test Clearance Fee',
          totalAmount: 5000,
          amountPaid: 0,
          balance: 5000,
          status: 'PENDING',
          dueDate: new Date('2026-12-31'),
        },
      });

      const res = await recordPayment(
        { role: 'WARDEN', username: 'warden1' },
        { feeRecordId: fee.id, amount: 5000 }
      );
      expect(res.success).toBe(true);
      expect(res.feeRecord.status).toBe('PAID');
      expect(res.feeRecord.balance).toBe(0);
    });
  });

  /* ========================================================================= */
  /* LEAVE REVIEW: WB-LR-01 to WB-LR-04                                         */
  /* ========================================================================= */
  describe('Leave Review (WB-LR-01 to WB-LR-04)', () => {
    it('WB-LR-01: resident attempting to review leave is DENIED', async () => {
      const res = await reviewLeave(
        { role: 'RESIDENT', username: 'student1' },
        'sample-id',
        'APPROVED'
      );
      expect(res.success).toBe(false);
      expect(res.code).toBe('DENIED');
    });

    it('WB-LR-02: reviewing already approved/rejected leave rejected', async () => {
      const approvedLeave = await prisma.leaveRequest.findFirst({
        where: { status: 'APPROVED' },
      });
      const res = await reviewLeave(
        { role: 'WARDEN', username: 'warden1' },
        approvedLeave!.id,
        'REJECTED'
      );
      expect(res.success).toBe(false);
      expect(res.code).toBe('NOT_PENDING');
    });

    it('WB-LR-03: warden approves pending leave and notifies resident', async () => {
      const pendingLeave = await prisma.leaveRequest.create({
        data: {
          residentId: sampleResident.id,
          fromDate: new Date('2026-11-20'),
          toDate: new Date('2026-11-22'),
          reason: 'Family visit',
          status: 'PENDING',
        },
      });

      const res = await reviewLeave(
        { role: 'WARDEN', username: 'warden1' },
        pendingLeave.id,
        'APPROVED',
        'Valid reason'
      );
      expect(res.success).toBe(true);
      expect(res.code).toBe('SUCCESS');
      expect(res.leaveRequest.status).toBe('APPROVED');
    });

    it('WB-LR-04: warden rejects pending leave and notifies resident', async () => {
      const pendingLeave = await prisma.leaveRequest.create({
        data: {
          residentId: sampleResident.id,
          fromDate: new Date('2026-11-25'),
          toDate: new Date('2026-11-27'),
          reason: 'Weekend trip',
          status: 'PENDING',
        },
      });

      const res = await reviewLeave(
        { role: 'WARDEN', username: 'warden1' },
        pendingLeave.id,
        'REJECTED',
        'Exam period scheduled'
      );
      expect(res.success).toBe(true);
      expect(res.code).toBe('SUCCESS');
      expect(res.leaveRequest.status).toBe('REJECTED');
    });
  });

  /* ========================================================================= */
  /* NOTIFICATIONS: WB-NT-01 to WB-NT-02                                        */
  /* ========================================================================= */
  describe('Notifications (WB-NT-01 to WB-NT-02)', () => {
    it('WB-NT-01: creates notification on status change', async () => {
      const user = await prisma.user.findFirst();
      const n = await notify({
        userId: user!.id,
        title: 'Status Update',
        message: 'Your request was processed',
        type: 'INFO',
      });
      expect(n).toBeDefined();
      expect(n!.title).toBe('Status Update');
    });

    it('WB-NT-02: notification failure does not crash core operation', async () => {
      const n = await notify({
        userId: 'invalid_user_id_which_foreign_key_might_reject',
        title: 'Test',
        message: 'Test message',
      });
      // Should gracefully return null instead of throwing unhandled exception
      expect(n).toBeNull();
    });
  });

  /* ========================================================================= */
  /* COMPLAINTS & MAINTENANCE: WB-RQ-01 to WB-RQ-04                             */
  /* ========================================================================= */
  describe('Complaints & Maintenance (WB-RQ-01 to WB-RQ-04)', () => {
    it('WB-RQ-01: submitComplaint valid saved as OPEN', async () => {
      const res = await submitComplaint(
        { role: 'RESIDENT', username: 'student1', residentId: sampleResident.id },
        {
          residentId: sampleResident.id,
          category: 'Facilities',
          title: 'Ceiling fan regulator noisy',
          description: 'Speed 3 vibrates heavily',
        }
      );
      expect(res.success).toBe(true);
      expect(res.complaint.status).toBe('OPEN');
    });

    it('WB-RQ-02: updateRequestStatus staff sets RESOLVED', async () => {
      const comp = await prisma.complaint.findFirst({ where: { status: 'OPEN' } });
      const res = await updateComplaintStatus(
        { role: 'WARDEN', username: 'warden1' },
        comp!.id,
        'RESOLVED',
        'Replaced regulator switch'
      );
      expect(res.success).toBe(true);
      expect(res.complaint.status).toBe('RESOLVED');
    });

    it('WB-RQ-03: updateRequestStatus resident sets RESOLVED is DENIED', async () => {
      const comp = await prisma.complaint.findFirst();
      const res = await updateComplaintStatus(
        { role: 'RESIDENT', username: 'student1' },
        comp!.id,
        'RESOLVED'
      );
      expect(res.success).toBe(false);
      expect(res.code).toBe('DENIED');
    });

    it('WB-RQ-04: createMaintenance request trackable until closed', async () => {
      const res = await createMaintenance(
        { role: 'WARDEN', username: 'warden1' },
        {
          category: 'PLUMBING',
          location: 'Floor 1 Common Area',
          description: 'Water faucet washer replacement',
          assignedTo: 'Plumbing Staff',
        }
      );
      expect(res.success).toBe(true);
      expect(res.request.status).toBe('PENDING');
    });
  });

  /* ========================================================================= */
  /* VISITORS: WB-VS-01 to WB-VS-03                                             */
  /* ========================================================================= */
  describe('Visitors (WB-VS-01 to WB-VS-03)', () => {
    it('WB-VS-01: visitorName missing rejected', async () => {
      const res = await recordVisitor(
        { role: 'WARDEN', username: 'warden1' },
        {
          residentId: sampleResident.id,
          visitorName: '',
          phone: '9876543210',
          purpose: 'Delivery',
        }
      );
      expect(res.success).toBe(false);
      expect(res.code).toBe('ERR_MANDATORY');
    });

    it('WB-VS-02: valid visitor saved with visit time', async () => {
      const res = await recordVisitor(
        { role: 'WARDEN', username: 'warden1' },
        {
          residentId: sampleResident.id,
          visitorName: 'Mr. Arvind Sharma',
          phone: '9876543210',
          purpose: 'Family visit',
        }
      );
      expect(res.success).toBe(true);
      expect(res.visitor.visitorName).toBe('Mr. Arvind Sharma');
      expect(res.visitor.checkInTime).toBeDefined();
    });

    it('WB-VS-03: visitor for missing resident rejected', async () => {
      const res = await recordVisitor(
        { role: 'WARDEN', username: 'warden1' },
        {
          residentId: 'non_existent_resident_999',
          visitorName: 'Mr. Test',
          phone: '9876543210',
          purpose: 'Delivery',
        }
      );
      expect(res.success).toBe(false);
      expect(res.code).toBe('RESIDENT_NOT_FOUND');
    });
  });

  /* ========================================================================= */
  /* SEARCH: WB-SR-01 to WB-SR-04                                               */
  /* ========================================================================= */
  describe('Search (WB-SR-01 to WB-SR-04)', () => {
    it('WB-SR-01: empty keyword returns ERR_EMPTY prompt', async () => {
      const res = await search({ role: 'WARDEN', username: 'warden1', userId: '1', name: 'Warden' }, '');
      expect(res.success).toBe(false);
      expect(res.code).toBe('ERR_EMPTY');
    });

    it('WB-SR-02: no match returns empty list, no error', async () => {
      const res = await search(
        { role: 'WARDEN', username: 'warden1', userId: '1', name: 'Warden' },
        'zzzz_completely_nonexistent_keyword'
      );
      expect(res.success).toBe(true);
      expect(res.residents.length).toBe(0);
      expect(res.rooms.length).toBe(0);
    });

    it('WB-SR-03: matches returns only matching records', async () => {
      const res = await search(
        { role: 'WARDEN', username: 'warden1', userId: '1', name: 'Warden' },
        'Rahul'
      );
      expect(res.success).toBe(true);
      expect(res.residents.some((r) => r.name.includes('Rahul'))).toBe(true);
    });

    it('WB-SR-04: resident role search returns only own data', async () => {
      const res = await search(
        {
          role: 'RESIDENT',
          username: 'student1',
          userId: 'student1-id',
          name: 'Rahul Sharma',
          residentId: sampleResident.id,
        },
        'Rahul'
      );
      expect(res.success).toBe(true);
      // Only own profile returned, cannot see other students
      expect(res.residents.length).toBeLessThanOrEqual(1);
      expect(res.rooms.length).toBe(0); // Cannot search all rooms
    });
  });

  /* ========================================================================= */
  /* UPDATES: WB-UP-01 to WB-UP-02                                              */
  /* ========================================================================= */
  describe('Record Updates (WB-UP-01 to WB-UP-02)', () => {
    it('WB-UP-01: unauthorized resident updating record is DENIED', async () => {
      const res = await updateResident(
        { role: 'RESIDENT', username: 'student1' },
        sampleResident.id,
        { department: 'Hacked Department' }
      );
      expect(res.success).toBe(false);
      expect(res.code).toBe('DENIED');
    });

    it('WB-UP-02: two consecutive updates keep latest valid value', async () => {
      await updateResident(
        { role: 'WARDEN', username: 'warden1' },
        sampleResident.id,
        { phone: '+91 99999 11111' }
      );

      const res2 = await updateResident(
        { role: 'WARDEN', username: 'warden1' },
        sampleResident.id,
        { phone: '+91 99999 22222' }
      );
      expect(res2.success).toBe(true);
      expect(res2.resident.phone).toBe('+91 99999 22222');
    });
  });
});
