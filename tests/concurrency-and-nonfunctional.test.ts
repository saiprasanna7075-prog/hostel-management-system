import { describe, it, expect, beforeAll } from 'vitest';
import prisma from '../src/lib/prisma';
import { allocateBed, checkOut } from '../src/services/allocationService';
import { hashPassword, verifyPassword } from '../src/lib/auth';

describe('Non-Functional Checks (WB-NF-01 to WB-NF-05) & Concurrency Tests', () => {
  /* ========================================================================= */
  /* WB-NF-01: SECURE PASSWORD STORAGE (SRS 6.1)                                */
  /* ========================================================================= */
  it('WB-NF-01: Passwords stored as salted hashes, never in plain-text', async () => {
    const users = await prisma.user.findMany({ take: 5 });
    expect(users.length).toBeGreaterThan(0);

    for (const u of users) {
      // Must not match known plain-text passwords
      expect(u.passwordHash).not.toBe('Admin@123');
      expect(u.passwordHash).not.toBe('Warden@123');
      expect(u.passwordHash).not.toBe('Student@123');
      // Must start with bcrypt hash prefix ($2a$ or $2b$)
      expect(u.passwordHash.startsWith('$2a$') || u.passwordHash.startsWith('$2b$')).toBe(true);
    }
  });

  /* ========================================================================= */
  /* WB-NF-02: CONCURRENT ALLOCATION TESTING                                    */
  /* ========================================================================= */
  it('WB-NF-02: Concurrency test - two simultaneous allocations for the same bed (1 SUCCESS, 1 BED_OCCUPIED)', async () => {
    // 1. Create a dedicated isolated test bed and two eligible residents
    const room = await prisma.room.findFirst();
    const testBed = await prisma.bed.create({
      data: {
        roomId: room!.id,
        bedNumber: `B-RACE-${Date.now().toString().slice(-4)}`,
        configuredStatus: 'AVAILABLE',
      },
    });

    const res1 = await prisma.resident.create({
      data: {
        studentId: `R-RACE1-${Date.now().toString().slice(-4)}`,
        name: 'Race Resident 1',
        email: `race1.${Date.now()}@student.edu`,
        phone: '1234567890',
        department: 'CSE',
        course: 'B.Tech',
        eligibilityStatus: 'ELIGIBLE',
      },
    });

    const res2 = await prisma.resident.create({
      data: {
        studentId: `R-RACE2-${Date.now().toString().slice(-4)}`,
        name: 'Race Resident 2',
        email: `race2.${Date.now()}@student.edu`,
        phone: '1234567891',
        department: 'CSE',
        course: 'B.Tech',
        eligibilityStatus: 'ELIGIBLE',
      },
    });

    // 2. Fire both allocation requests concurrently
    const [result1, result2] = await Promise.all([
      allocateBed({ role: 'WARDEN', username: 'warden1' }, res1.id, testBed.id),
      allocateBed({ role: 'WARDEN', username: 'warden2' }, res2.id, testBed.id),
    ]);

    // 3. Exactly one must succeed and one must be rejected with BED_OCCUPIED
    const successCount = (result1.success ? 1 : 0) + (result2.success ? 1 : 0);
    const occupiedCount =
      (result1.code === 'BED_OCCUPIED' ? 1 : 0) + (result2.code === 'BED_OCCUPIED' ? 1 : 0);

    expect(successCount).toBe(1);
    expect(occupiedCount).toBe(1);

    // 4. Verify only one active allocation exists in the database
    const activeAllocations = await prisma.allocation.findMany({
      where: { bedId: testBed.id, status: 'ACTIVE' },
    });
    expect(activeAllocations.length).toBe(1);
  });

  /* ========================================================================= */
  /* MULTI-OPERATION STATE CYCLE VERIFICATION                                   */
  /* ========================================================================= */
  it('Allocation state lifecycle: Allocate -> Reject second -> Check out -> Re-allocate succeeds', async () => {
    // 1. Setup isolated bed and two residents
    const room = await prisma.room.findFirst();
    const cycleBed = await prisma.bed.create({
      data: {
        roomId: room!.id,
        bedNumber: `B-CYCLE-${Date.now().toString().slice(-4)}`,
        configuredStatus: 'AVAILABLE',
      },
    });

    const r1 = await prisma.resident.create({
      data: {
        studentId: `R-CYC1-${Date.now().toString().slice(-4)}`,
        name: 'Cycle Resident 1',
        email: `cyc1.${Date.now()}@student.edu`,
        phone: '1234567890',
        department: 'CSE',
        course: 'B.Tech',
        eligibilityStatus: 'ELIGIBLE',
      },
    });

    const r2 = await prisma.resident.create({
      data: {
        studentId: `R-CYC2-${Date.now().toString().slice(-4)}`,
        name: 'Cycle Resident 2',
        email: `cyc2.${Date.now()}@student.edu`,
        phone: '1234567891',
        department: 'CSE',
        course: 'B.Tech',
        eligibilityStatus: 'ELIGIBLE',
      },
    });

    // Step 1: Allocate cycleBed to R1
    const alloc1 = await allocateBed({ role: 'WARDEN', username: 'warden1' }, r1.id, cycleBed.id);
    expect(alloc1.success).toBe(true);
    expect(alloc1.allocation.status).toBe('ACTIVE');

    // Step 2 & 3: Attempt to allocate cycleBed to R2 -> must be rejected
    const alloc2 = await allocateBed({ role: 'WARDEN', username: 'warden1' }, r2.id, cycleBed.id);
    expect(alloc2.success).toBe(false);
    expect(alloc2.code).toBe('BED_OCCUPIED');

    // Step 4: Check out R1
    const co = await checkOut({ role: 'WARDEN', username: 'warden1' }, alloc1.allocation.id);
    expect(co.success).toBe(true);
    expect(co.allocation.status).toBe('CLOSED');

    // Step 5 & 6: Allocate cycleBed to R2 -> must now SUCCEED
    const alloc3 = await allocateBed({ role: 'WARDEN', username: 'warden1' }, r2.id, cycleBed.id);
    expect(alloc3.success).toBe(true);
    expect(alloc3.code).toBe('SUCCESS');
    expect(alloc3.allocation.residentId).toBe(r2.id);
  });

  /* ========================================================================= */
  /* WB-NF-03: AUDIT TRAIL VERIFICATION                                         */
  /* ========================================================================= */
  it('WB-NF-03: Critical administrative operations write entries to audit log', async () => {
    const logs = await prisma.auditLog.findMany({
      where: { action: { in: ['ALLOCATION', 'CHECK_OUT', 'RESIDENT_REGISTRATION'] } },
      orderBy: { createdAt: 'desc' },
      take: 5,
    });
    expect(logs.length).toBeGreaterThan(0);
    const log = logs[0];
    expect(log.username).toBeDefined();
    expect(log.action).toBeDefined();
    expect(log.createdAt).toBeDefined();
  });

  /* ========================================================================= */
  /* WB-NF-05: ROLE GUARDS ON SERVICES                                         */
  /* ========================================================================= */
  it('WB-NF-05: Role guard denies resident from executing staff-only services', async () => {
    const staffResident = { role: 'RESIDENT', username: 'student1' };
    const room = await prisma.room.findFirst();

    // Resident tries allocateBed
    const allocRes = await allocateBed(staffResident, 'any-res-id', 'any-bed-id');
    expect(allocRes.code).toBe('DENIED');

    // Resident tries checkOut
    const coRes = await checkOut(staffResident, 'any-alloc-id');
    expect(coRes.code).toBe('DENIED');
  });
});
