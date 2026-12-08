import { describe, it, expect, beforeAll } from 'vitest';
import prisma from '../src/lib/prisma';
import {
  createUser,
  updateUserStatus,
  getUsers,
  resetUserPassword,
  getUnprovisionedResidents,
  bulkProvisionStudentAccounts,
} from '../src/services/userService';
import { formatCurrency, formatDate, formatDateTime, cn } from '../src/lib/utils';
import { getReportData, convertToCSV } from '../src/services/reportService';
import { updateMaintenanceStatus, getMaintenanceRequests } from '../src/services/maintenanceService';
import { checkOutVisitor, getVisitors } from '../src/services/visitorService';
import { createFeeRecord, getFeeRecords } from '../src/services/feeService';
import { getResidents, getResidentById } from '../src/services/residentService';
import { getHostelStructure, saveHostel } from '../src/services/structureService';
import { getAllocations } from '../src/services/allocationService';
import { getUserNotifications, markNotificationAsRead, markAllNotificationsAsRead } from '../src/services/notificationService';
import { changePassword, activateStudentAccount } from '../src/services/authService';
import { getStudentSelectableBlocks, chooseStudentBed } from '../src/services/studentBlockService';
import { hashPassword } from '../src/lib/auth';

describe('Admin User Management & Comprehensive Service Integration', () => {
  let adminSession: any;
  let sampleUser: any;

  beforeAll(async () => {
    const admin = await prisma.user.findFirst({ where: { role: 'ADMIN' } });
    adminSession = {
      userId: admin!.id,
      username: admin!.username,
      role: 'ADMIN' as const,
      name: admin!.name,
    };
    // Create dedicated user for toggle testing to avoid race conditions with parallel tests
    sampleUser = await prisma.user.create({
      data: {
        username: `toggle_user_${Date.now().toString().slice(-4)}`,
        passwordHash: 'dummy-hash',
        name: 'Toggle Test User',
        role: 'WARDEN',
        status: 'ACTIVE',
      },
    });
  });

  /* ========================================================================= */
  /* USER SERVICE TESTS                                                        */
  /* ========================================================================= */
  it('createUser: Admin can create new Warden account', async () => {
    const uName = `wtest_${Date.now().toString().slice(-4)}`;
    const res = await createUser(adminSession, {
      username: uName,
      password: 'Warden@123',
      name: 'Test Warden Staff',
      role: 'WARDEN',
      email: `${uName}@hostel.edu`,
    });
    expect(res.success).toBe(true);
    expect(res.user?.username).toBe(uName);
  });

  it('createUser: non-admin caller is DENIED', async () => {
    const res = await createUser(
      { userId: '1', username: 'warden1', role: 'WARDEN', name: 'Warden' },
      { username: 'test', password: '123', name: 'Test', role: 'WARDEN' }
    );
    expect(res.success).toBe(false);
    expect(res.code).toBe('DENIED');
  });

  it('updateUserStatus: Admin can activate and deactivate user', async () => {
    const res = await updateUserStatus(adminSession, sampleUser.id, 'INACTIVE');
    expect(res.success).toBe(true);
    expect(res.user?.status).toBe('INACTIVE');

    const res2 = await updateUserStatus(adminSession, sampleUser.id, 'ACTIVE');
    expect(res2.success).toBe(true);
    expect(res2.user?.status).toBe('ACTIVE');
  });

  it('getUsers: returns user accounts with roles', async () => {
    const users = await getUsers();
    expect(users.length).toBeGreaterThan(0);
    expect(users.some((u) => u.role === 'ADMIN')).toBe(true);
  });

  it('resetUserPassword: Admin can reset password; non-admin is DENIED', async () => {
    // Non-admin denied
    const nonAdminRes = await resetUserPassword(
      { userId: '1', username: 'warden1', role: 'WARDEN', name: 'Warden' },
      sampleUser.id,
      'NewPass@123'
    );
    expect(nonAdminRes.success).toBe(false);
    expect(nonAdminRes.code).toBe('DENIED');

    // Password length validation
    const shortRes = await resetUserPassword(adminSession, sampleUser.id, '123');
    expect(shortRes.success).toBe(false);
    expect(shortRes.code).toBe('ERR_VALIDATION');

    // Successful reset
    const okRes = await resetUserPassword(adminSession, sampleUser.id, 'UpdatedPass@123');
    expect(okRes.success).toBe(true);
    expect(okRes.code).toBe('SUCCESS');
  });

  it('bulkProvisionStudentAccounts: Admin can query unprovisioned and bulk provision', async () => {
    const unprovisioned = await getUnprovisionedResidents();
    expect(Array.isArray(unprovisioned)).toBe(true);

    const bulkRes = await bulkProvisionStudentAccounts(adminSession, 'TestStudent@123');
    expect(bulkRes.success).toBe(true);
  });

  /* ========================================================================= */
  /* UTILS TESTS                                                               */
  /* ========================================================================= */
  it('Utils: formatCurrency, formatDate, formatDateTime, cn', () => {
    expect(formatCurrency(35000)).toContain('35,000');
    expect(formatDate(new Date('2026-11-05T10:00:00Z'))).toContain('Nov');
    expect(formatDateTime(new Date('2026-11-05T10:00:00Z'))).toBeDefined();
    expect(formatDate(null)).toBe('-');
    expect(cn('class-a', 'class-b')).toBe('class-a class-b');
  });

  /* ========================================================================= */
  /* REPORTS AND CSV EXPORT TESTS                                              */
  /* ========================================================================= */
  it('getReportData: generates all 10 reports without error', async () => {
    const repTypes = [
      'occupancy',
      'residents',
      'available_beds',
      'occupied_beds',
      'fees',
      'pending_payments',
      'leave_requests',
      'complaints',
      'maintenance',
      'visitors',
    ];

    for (const type of repTypes) {
      const data = await getReportData(type);
      expect(data).toBeDefined();
    }
  });

  it('convertToCSV: converts array data into valid CSV string', () => {
    const sample = [
      { id: '1', name: 'Rahul', role: 'Resident' },
      { id: '2', name: 'Priya', role: 'Resident' },
    ];
    const csv = convertToCSV(sample);
    expect(csv).toContain('id,name,role');
    expect(csv).toContain('"Rahul"');
  });

  /* ========================================================================= */
  /* ADDITIONAL SERVICE INTEGRATION TESTS                                      */
  /* ========================================================================= */
  it('Maintenance: updateMaintenanceStatus and getMaintenanceRequests', async () => {
    const list = await getMaintenanceRequests();
    expect(list.length).toBeGreaterThan(0);
    const m = list[0];
    const updated = await updateMaintenanceStatus(
      { role: 'WARDEN', username: 'warden1' },
      m.id,
      'IN_PROGRESS',
      'Inspected by senior technician'
    );
    expect(updated.success).toBe(true);
  });

  it('Visitors: checkOutVisitor and getVisitors', async () => {
    const vList = await getVisitors();
    expect(vList.length).toBeGreaterThan(0);
    const v = vList.find((item) => item.checkOutTime === null) || vList[0];
    const co = await checkOutVisitor({ role: 'WARDEN', username: 'warden1' }, v.id);
    expect(co.success).toBe(true);
  });

  it('Fees: createFeeRecord and getFeeRecords', async () => {
    const r = await prisma.resident.findFirst();
    const feeRes = await createFeeRecord(
      { role: 'WARDEN', username: 'warden1' },
      {
        residentId: r!.id,
        feeType: 'Semester Mess Fee',
        totalAmount: 18000,
        dueDate: '2026-12-15',
      }
    );
    expect(feeRes.success).toBe(true);

    const records = await getFeeRecords({ residentId: r!.id });
    expect(records.length).toBeGreaterThan(0);
  });

  it('Notifications: get, mark read, mark all read', async () => {
    const user = await prisma.user.findFirst();
    const notifs = await getUserNotifications(user!.id);
    expect(Array.isArray(notifs)).toBe(true);

    if (notifs.length > 0) {
      await markNotificationAsRead(notifs[0].id, user!.id);
    }
    await markAllNotificationsAsRead(user!.id);
  });

  it('changePassword: verifies current password, rejects short/mismatch, updates securely', async () => {
    const tempHash = await hashPassword('Initial@123');
    const pwUser = await prisma.user.create({
      data: {
        username: `pw_test_${Date.now().toString().slice(-5)}`,
        passwordHash: tempHash,
        name: 'Password Change User',
        role: 'WARDEN',
        status: 'ACTIVE',
      },
    });

    const wrongCurr = await changePassword(pwUser.id, 'WrongPass', 'NewPass@123');
    expect(wrongCurr.success).toBe(false);
    expect(wrongCurr.code).toBe('ERR_INVALID');

    const tooShort = await changePassword(pwUser.id, 'Initial@123', '123');
    expect(tooShort.success).toBe(false);
    expect(tooShort.code).toBe('ERR_VALIDATION');

    const samePass = await changePassword(pwUser.id, 'Initial@123', 'Initial@123');
    expect(samePass.success).toBe(false);
    expect(samePass.code).toBe('ERR_VALIDATION');

    const ok = await changePassword(pwUser.id, 'Initial@123', 'StrongNew@456');
    expect(ok.success).toBe(true);
    expect(ok.code).toBe('SUCCESS');
  });

  it('activateStudentAccount: lets registered student create password with Roll Number as username', async () => {
    const rollNo = `24CS${Date.now().toString().slice(-4)}`;
    const email = `student.${rollNo.toLowerCase()}@college.edu`;

    const resRecord = await prisma.resident.create({
      data: {
        studentId: rollNo,
        name: 'Roll Test Student',
        email,
        phone: '9988776655',
        department: 'CSE',
        course: 'B.Tech',
        eligibilityStatus: 'ELIGIBLE',
        status: 'ACTIVE',
      },
    });

    // Unregistered roll number rejected
    const missingRes = await activateStudentAccount({
      rollNumber: 'UNKNOWN-9999',
      email,
      password: 'MyPassword@1',
    });
    expect(missingRes.success).toBe(false);
    expect(missingRes.code).toBe('ERR_NOT_FOUND');

    // Wrong verification email rejected
    const wrongEmailRes = await activateStudentAccount({
      rollNumber: rollNo,
      email: 'wrong@college.edu',
      password: 'MyPassword@1',
    });
    expect(wrongEmailRes.success).toBe(false);
    expect(wrongEmailRes.code).toBe('ERR_INVALID');

    // Valid roll number + matching email creates user with username = Roll Number
    const okRes = await activateStudentAccount({
      rollNumber: rollNo.toLowerCase(), // verifies case-insensitive lookup preserves official rollNo
      email,
      password: 'MyPassword@1',
    });
    expect(okRes.success).toBe(true);
    expect(okRes.username).toBe(rollNo);

    // Duplicate activation rejected
    const dupRes = await activateStudentAccount({
      rollNumber: rollNo,
      email,
      password: 'AnotherPassword@1',
    });
    expect(dupRes.success).toBe(false);
    expect(dupRes.code).toBe('ERR_ALREADY_ACTIVATED');

    // Cleanup test resident/user
    await prisma.user.deleteMany({ where: { residentId: resRecord.id } });
    await prisma.resident.delete({ where: { id: resRecord.id } });
  });

  it('studentBlockService: enforces male-only and female-only block restrictions', async () => {
    const suffix = Date.now().toString().slice(-4);
    const hostel = await prisma.hostel.create({
      data: { name: `Test Hostel ${suffix}`, code: `TH-${suffix}` },
    });
    const maleBlock = await prisma.block.create({
      data: { hostelId: hostel.id, name: `Boys Wing ${suffix}`, code: `MB-${suffix}`, gender: 'MALE' },
    });
    const femaleBlock = await prisma.block.create({
      data: { hostelId: hostel.id, name: `Girls Wing ${suffix}`, code: `FB-${suffix}`, gender: 'FEMALE' },
    });
    const mFloor = await prisma.floor.create({
      data: { blockId: maleBlock.id, floorNumber: 1, name: 'Floor 1' },
    });
    const fFloor = await prisma.floor.create({
      data: { blockId: femaleBlock.id, floorNumber: 1, name: 'Floor 1' },
    });
    const mRoom = await prisma.room.create({ data: { floorId: mFloor.id, roomNumber: '101' } });
    const fRoom = await prisma.room.create({ data: { floorId: fFloor.id, roomNumber: '201' } });
    const mBed = await prisma.bed.create({ data: { roomId: mRoom.id, bedNumber: 'B-1' } });
    const fBed = await prisma.bed.create({ data: { roomId: fRoom.id, bedNumber: 'B-2' } });

    const maleStudent = await prisma.resident.create({
      data: {
        studentId: `M${suffix}`,
        name: 'Male Test Student',
        email: `male.${suffix}@college.edu`,
        phone: '9000000001',
        department: 'CSE',
        course: 'B.Tech',
        gender: 'MALE',
      },
    });
    const maleSession = {
      userId: 'u-male',
      username: maleStudent.studentId,
      role: 'RESIDENT' as const,
      name: maleStudent.name,
      residentId: maleStudent.id,
    };

    const blocksRes = await getStudentSelectableBlocks(maleSession);
    expect(blocksRes.success).toBe(true);
    expect(blocksRes.blocks?.some((b) => b.id === maleBlock.id)).toBe(true);
    expect(blocksRes.blocks?.some((b) => b.id === femaleBlock.id)).toBe(false);

    // Male cannot select Female bed
    const deniedFemale = await chooseStudentBed(maleSession, fBed.id);
    expect(deniedFemale.success).toBe(false);
    expect(deniedFemale.code).toBe('ERR_GENDER_RESTRICTED');

    // Male can select Male bed
    const okMale = await chooseStudentBed(maleSession, mBed.id);
    expect(okMale.success).toBe(true);

    // Cleanup
    await prisma.allocation.deleteMany({ where: { residentId: maleStudent.id } });
    await prisma.resident.delete({ where: { id: maleStudent.id } });
    await prisma.hostel.delete({ where: { id: hostel.id } });
  });
});
