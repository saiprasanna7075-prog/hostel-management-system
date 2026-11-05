const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('Clearing existing data...');
  await prisma.auditLog.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.visitor.deleteMany();
  await prisma.maintenanceRequest.deleteMany();
  await prisma.complaint.deleteMany();
  await prisma.leaveRequest.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.feeRecord.deleteMany();
  await prisma.allocation.deleteMany();
  await prisma.bed.deleteMany();
  await prisma.room.deleteMany();
  await prisma.floor.deleteMany();
  await prisma.block.deleteMany();
  await prisma.hostel.deleteMany();
  await prisma.user.deleteMany();
  await prisma.resident.deleteMany();

  console.log('Seeding password hashes...');
  const adminHash = await bcrypt.hash('Admin@123', 10);
  const wardenHash = await bcrypt.hash('Warden@123', 10);
  const studentHash = await bcrypt.hash('Student@123', 10);
  const oldresHash = await bcrypt.hash('Oldres@123', 10);

  // 1. Create Hostel Structure
  console.log('Seeding Hostel & Blocks...');
  const hostel = await prisma.hostel.create({
    data: {
      name: 'Premier University Hostel',
      code: 'PUH-01',
      description: 'Main campus residential complex with modern student amenities',
      address: 'North Campus, Knowledge Park, Block 4',
    },
  });

  const blockA = await prisma.block.create({
    data: {
      hostelId: hostel.id,
      name: 'Ganga Block (Men)',
      code: 'BLK-A',
      gender: 'MALE',
      description: 'North Wing undergraduate and postgraduate residence',
    },
  });

  const blockB = await prisma.block.create({
    data: {
      hostelId: hostel.id,
      name: 'Yamuna Block (Women)',
      code: 'BLK-B',
      gender: 'FEMALE',
      description: 'South Wing undergraduate residence',
    },
  });

  // Floors for Block A
  const floorA1 = await prisma.floor.create({
    data: { blockId: blockA.id, floorNumber: 1, name: 'First Floor' },
  });
  const floorA2 = await prisma.floor.create({
    data: { blockId: blockA.id, floorNumber: 2, name: 'Second Floor' },
  });

  // Floors for Block B
  const floorB1 = await prisma.floor.create({
    data: { blockId: blockB.id, floorNumber: 1, name: 'Ground Floor' },
  });
  const floorB2 = await prisma.floor.create({
    data: { blockId: blockB.id, floorNumber: 2, name: 'First Floor' },
  });

  // Rooms and Beds for Block A Floor 1
  const room101 = await prisma.room.create({
    data: {
      floorId: floorA1.id,
      roomNumber: '101',
      capacity: 2,
      roomType: 'DOUBLE',
      status: 'ACTIVE',
    },
  });

  const bedA101_1 = await prisma.bed.create({
    data: { roomId: room101.id, bedNumber: 'B-1', configuredStatus: 'AVAILABLE' },
  });
  const bedA101_2 = await prisma.bed.create({
    data: { roomId: room101.id, bedNumber: 'B-2', configuredStatus: 'AVAILABLE' },
  });
  const bedA101_12 = await prisma.bed.create({
    data: { roomId: room101.id, bedNumber: 'B-12', configuredStatus: 'AVAILABLE' },
  });

  const room102 = await prisma.room.create({
    data: {
      floorId: floorA1.id,
      roomNumber: '102',
      capacity: 2,
      roomType: 'DOUBLE',
      status: 'ACTIVE',
    },
  });
  const bedA102_1 = await prisma.bed.create({
    data: { roomId: room102.id, bedNumber: 'B-1', configuredStatus: 'AVAILABLE' },
  });
  const bedA102_2 = await prisma.bed.create({
    data: { roomId: room102.id, bedNumber: 'B-2', configuredStatus: 'AVAILABLE' },
  });

  // Room 103 (Single room)
  const room103 = await prisma.room.create({
    data: {
      floorId: floorA1.id,
      roomNumber: '103',
      capacity: 1,
      roomType: 'SINGLE',
      status: 'ACTIVE',
    },
  });
  const bedA103_1 = await prisma.bed.create({
    data: { roomId: room103.id, bedNumber: 'B-1', configuredStatus: 'AVAILABLE' },
  });

  // Room 201 in Floor A2
  const room201 = await prisma.room.create({
    data: {
      floorId: floorA2.id,
      roomNumber: '201',
      capacity: 2,
      roomType: 'DOUBLE',
      status: 'ACTIVE',
    },
  });
  const bedA201_1 = await prisma.bed.create({
    data: { roomId: room201.id, bedNumber: 'B-1', configuredStatus: 'AVAILABLE' },
  });
  const bedA201_2 = await prisma.bed.create({
    data: { roomId: room201.id, bedNumber: 'B-2', configuredStatus: 'AVAILABLE' },
  });

  // Room 101 in Block B Floor 1
  const roomB101 = await prisma.room.create({
    data: {
      floorId: floorB1.id,
      roomNumber: '101',
      capacity: 2,
      roomType: 'DOUBLE',
      status: 'ACTIVE',
    },
  });
  const bedB101_1 = await prisma.bed.create({
    data: { roomId: roomB101.id, bedNumber: 'B-1', configuredStatus: 'AVAILABLE' },
  });
  const bedB101_2 = await prisma.bed.create({
    data: { roomId: roomB101.id, bedNumber: 'B-2', configuredStatus: 'AVAILABLE' },
  });

  // Room B201 in Block B Floor 2
  const roomB201 = await prisma.room.create({
    data: {
      floorId: floorB2.id,
      roomNumber: '201',
      capacity: 2,
      roomType: 'DOUBLE',
      status: 'ACTIVE',
    },
  });
  const bedB201_1 = await prisma.bed.create({
    data: { roomId: roomB201.id, bedNumber: 'B-1', configuredStatus: 'AVAILABLE' },
  });
  const bedB201_2 = await prisma.bed.create({
    data: { roomId: roomB201.id, bedNumber: 'B-2', configuredStatus: 'AVAILABLE' },
  });

  // 2. Create Users
  console.log('Seeding Administrator and Wardens...');
  const adminUser = await prisma.user.create({
    data: {
      username: 'admin',
      passwordHash: adminHash,
      role: 'ADMIN',
      status: 'ACTIVE',
      name: 'System Administrator',
      email: 'admin@hostel.edu',
      phone: '+91 98765 00001',
    },
  });

  const warden1User = await prisma.user.create({
    data: {
      username: 'warden1',
      passwordHash: wardenHash,
      role: 'WARDEN',
      status: 'ACTIVE',
      name: 'Dr. Rajesh Sharma (Chief Warden)',
      email: 'warden1@hostel.edu',
      phone: '+91 98765 00002',
    },
  });

  const warden2User = await prisma.user.create({
    data: {
      username: 'warden2',
      passwordHash: wardenHash,
      role: 'WARDEN',
      status: 'ACTIVE',
      name: 'Mrs. Sunita Verma (Assistant Warden)',
      email: 'warden2@hostel.edu',
      phone: '+91 98765 00003',
    },
  });

  // Inactive user for testing WB-LG-05
  await prisma.user.create({
    data: {
      username: 'oldres',
      passwordHash: oldresHash,
      role: 'RESIDENT',
      status: 'INACTIVE',
      name: 'Former Resident',
      email: 'oldres@hostel.edu',
      phone: '+91 98765 00099',
    },
  });

  // 3. Create Residents (10+ residents)
  console.log('Seeding Residents...');
  const residentsData = [
    { studentId: 'R101', name: 'Rahul Sharma', email: 'rahul.s@student.edu', phone: '+91 98765 10001', department: 'Computer Science', course: 'B.Tech CSE', gender: 'MALE', emergencyContact: '+91 98765 20001', eligibilityStatus: 'ELIGIBLE' },
    { studentId: 'R102', name: 'Priya Patel', email: 'priya.p@student.edu', phone: '+91 98765 10002', department: 'Electronics Engineering', course: 'B.Tech ECE', gender: 'FEMALE', emergencyContact: '+91 98765 20002', eligibilityStatus: 'INELIGIBLE' }, // Ineligible for test cases WB-AL-03
    { studentId: 'R103', name: 'Amit Kumar', email: 'amit.k@student.edu', phone: '+91 98765 10003', department: 'Mechanical Engineering', course: 'B.Tech ME', gender: 'MALE', emergencyContact: '+91 98765 20003', eligibilityStatus: 'ELIGIBLE' },
    { studentId: 'R104', name: 'Sneha Reddy', email: 'sneha.r@student.edu', phone: '+91 98765 10004', department: 'Information Technology', course: 'B.Tech IT', gender: 'FEMALE', emergencyContact: '+91 98765 20004', eligibilityStatus: 'ELIGIBLE' },
    { studentId: 'R105', name: 'Vikram Singh', email: 'vikram.s@student.edu', phone: '+91 98765 10005', department: 'Civil Engineering', course: 'B.Tech CE', gender: 'MALE', emergencyContact: '+91 98765 20005', eligibilityStatus: 'ELIGIBLE' },
    { studentId: 'R106', name: 'Ananya Das', email: 'ananya.d@student.edu', phone: '+91 98765 10006', department: 'Computer Science', course: 'M.Tech CSE', gender: 'FEMALE', emergencyContact: '+91 98765 20006', eligibilityStatus: 'ELIGIBLE' },
    { studentId: 'R107', name: 'Karthik Raman', email: 'karthik.r@student.edu', phone: '+91 98765 10007', department: 'Chemical Engineering', course: 'B.Tech Chem', gender: 'MALE', emergencyContact: '+91 98765 20007', eligibilityStatus: 'ELIGIBLE' },
    { studentId: 'R108', name: 'Pooja Iyer', email: 'pooja.i@student.edu', phone: '+91 98765 10008', department: 'Biotechnology', course: 'B.Tech Bio', gender: 'FEMALE', emergencyContact: '+91 98765 20008', eligibilityStatus: 'ELIGIBLE' },
    { studentId: 'R109', name: 'Rohan Mehta', email: 'rohan.m@student.edu', phone: '+91 98765 10009', department: 'Electrical Engineering', course: 'B.Tech EEE', gender: 'MALE', emergencyContact: '+91 98765 20009', eligibilityStatus: 'ELIGIBLE' },
    { studentId: 'R110', name: 'Deepa Nair', email: 'deepa.n@student.edu', phone: '+91 98765 10010', department: 'Aerospace Engineering', course: 'B.Tech Aero', gender: 'FEMALE', emergencyContact: '+91 98765 20010', eligibilityStatus: 'ELIGIBLE' },
    { studentId: 'R111', name: 'Siddharth Joshi', email: 'sid.j@student.edu', phone: '+91 98765 10011', department: 'Computer Applications', course: 'MCA', gender: 'MALE', emergencyContact: '+91 98765 20011', eligibilityStatus: 'ELIGIBLE' },
    { studentId: 'R112', name: 'Meera Sengupta', email: 'meera.s@student.edu', phone: '+91 98765 10012', department: 'Mathematics & Computing', course: 'M.Sc Math', gender: 'FEMALE', emergencyContact: '+91 98765 20012', eligibilityStatus: 'ELIGIBLE' },
  ];

  const createdResidents = [];
  for (let i = 0; i < residentsData.length; i++) {
    const rData = residentsData[i];
    const resident = await prisma.resident.create({ data: rData });
    createdResidents.push(resident);

    // Create user account for resident
    const username = `student${i + 1}`;
    await prisma.user.create({
      data: {
        username,
        passwordHash: studentHash,
        role: 'RESIDENT',
        status: 'ACTIVE',
        name: resident.name,
        email: resident.email,
        phone: resident.phone,
        residentId: resident.id,
      },
    });
  }

  const [res1, res2, res3, res4, res5, res6] = createdResidents;

  // 4. Create Allocations (Checked In, Allocated, Closed)
  console.log('Seeding Allocations...');
  // Checked In: Rahul (res1) in bedA101_1
  const alloc1 = await prisma.allocation.create({
    data: {
      residentId: res1.id,
      bedId: bedA101_1.id,
      activeBedId: bedA101_1.id,
      status: 'ACTIVE',
      allocationDate: new Date('2026-08-01T10:00:00Z'),
      checkInDate: new Date('2026-08-02T14:30:00Z'),
      allocatedBy: warden1User.name,
      notes: 'Standard academic year allocation',
    },
  });

  // Allocated but not checked in yet: Amit (res3) in bedA102_1
  const alloc2 = await prisma.allocation.create({
    data: {
      residentId: res3.id,
      bedId: bedA102_1.id,
      activeBedId: bedA102_1.id,
      status: 'ACTIVE',
      allocationDate: new Date('2026-10-15T09:00:00Z'),
      allocatedBy: warden1User.name,
      notes: 'Awaiting student check-in inspection',
    },
  });

  // Checked in: Sneha (res4) in bedB101_1
  const alloc3 = await prisma.allocation.create({
    data: {
      residentId: res4.id,
      bedId: bedB101_1.id,
      activeBedId: bedB101_1.id,
      status: 'ACTIVE',
      allocationDate: new Date('2026-08-01T11:00:00Z'),
      checkInDate: new Date('2026-08-03T11:00:00Z'),
      allocatedBy: warden2User.name,
      notes: 'Confirmed semester check-in',
    },
  });

  // Historical Closed Allocation: Vikram (res5) checked out from bedA103_1, so bedA103_1 is now free
  await prisma.allocation.create({
    data: {
      residentId: res5.id,
      bedId: bedA103_1.id,
      activeBedId: null, // null because CLOSED
      status: 'CLOSED',
      allocationDate: new Date('2026-01-10T10:00:00Z'),
      checkInDate: new Date('2026-01-12T10:00:00Z'),
      checkOutDate: new Date('2026-06-30T16:00:00Z'),
      allocatedBy: warden1User.name,
      notes: 'Completed spring term; vacated room in good standing',
    },
  });

  // 5. Fee Records & Payments
  console.log('Seeding Fee Records...');
  // res1: Fully Paid
  const fee1 = await prisma.feeRecord.create({
    data: {
      residentId: res1.id,
      feeType: 'Hostel Rent & Utilities',
      academicTerm: '2026-Fall',
      totalAmount: 35000.0,
      amountPaid: 35000.0,
      balance: 0.0,
      status: 'PAID',
      dueDate: new Date('2026-08-15T23:59:59Z'),
    },
  });
  await prisma.payment.create({
    data: {
      feeRecordId: fee1.id,
      residentId: res1.id,
      amount: 35000.0,
      paymentDate: new Date('2026-08-10T12:00:00Z'),
      paymentMethod: 'UPI',
      referenceNumber: 'UPI/20260810/889911',
      recordedBy: warden1User.name,
      notes: 'Full semester payment received',
    },
  });

  // res3: Partially Paid
  const fee2 = await prisma.feeRecord.create({
    data: {
      residentId: res3.id,
      feeType: 'Hostel Rent & Utilities',
      academicTerm: '2026-Fall',
      totalAmount: 35000.0,
      amountPaid: 20000.0,
      balance: 15000.0,
      status: 'PARTIALLY_PAID',
      dueDate: new Date('2026-11-20T23:59:59Z'),
    },
  });
  await prisma.payment.create({
    data: {
      feeRecordId: fee2.id,
      residentId: res3.id,
      amount: 20000.0,
      paymentDate: new Date('2026-10-16T14:30:00Z'),
      paymentMethod: 'BANK_TRANSFER',
      referenceNumber: 'NEFT/SBIN0029348',
      recordedBy: warden1User.name,
      notes: 'First installment cleared',
    },
  });

  // res4: Pending Payment
  await prisma.feeRecord.create({
    data: {
      residentId: res4.id,
      feeType: 'Hostel Rent & Utilities',
      academicTerm: '2026-Fall',
      totalAmount: 35000.0,
      amountPaid: 0.0,
      balance: 35000.0,
      status: 'PENDING',
      dueDate: new Date('2026-11-25T23:59:59Z'),
    },
  });

  // 6. Leave Requests
  console.log('Seeding Leave Requests...');
  // Pending request for res1
  await prisma.leaveRequest.create({
    data: {
      residentId: res1.id,
      fromDate: new Date('2026-11-15T08:00:00Z'),
      toDate: new Date('2026-11-18T20:00:00Z'),
      reason: 'Attending elder sister wedding ceremony in hometown',
      status: 'PENDING',
    },
  });

  // Approved request for res4
  await prisma.leaveRequest.create({
    data: {
      residentId: res4.id,
      fromDate: new Date('2026-11-08T06:00:00Z'),
      toDate: new Date('2026-11-10T22:00:00Z'),
      reason: 'Attending national inter-college technical symposium',
      status: 'APPROVED',
      reviewedBy: warden2User.name,
      reviewComments: 'Approved on verification of conference invitation',
      reviewedAt: new Date('2026-11-04T15:00:00Z'),
    },
  });

  // 7. Complaints
  console.log('Seeding Complaints...');
  await prisma.complaint.create({
    data: {
      residentId: res1.id,
      category: 'Facilities',
      title: 'Water pressure low in 1st floor washrooms',
      description: 'Morning hot water pressure is insufficient during peak hours (7 AM - 9 AM).',
      status: 'OPEN',
      priority: 'MEDIUM',
    },
  });

  await prisma.complaint.create({
    data: {
      residentId: res4.id,
      category: 'Internet',
      title: 'Wi-Fi access point intermittently dropping connections',
      description: 'The Wi-Fi router on Block B 1st floor corridor disconnects every 20 minutes.',
      status: 'IN_PROGRESS',
      priority: 'HIGH',
    },
  });

  // 8. Maintenance Requests
  console.log('Seeding Maintenance Requests...');
  await prisma.maintenanceRequest.create({
    data: {
      residentId: res1.id,
      category: 'ELECTRICAL',
      location: 'Block A - Room 101',
      description: 'Study table reading lamp socket requires replacement.',
      status: 'PENDING',
      priority: 'MEDIUM',
      assignedTo: 'Campus Maintenance Electrician Team',
    },
  });

  await prisma.maintenanceRequest.create({
    data: {
      category: 'PLUMBING',
      location: 'Block B - Ground Floor Corridor',
      description: 'Water dispenser drain pipe clogging.',
      status: 'RESOLVED',
      priority: 'LOW',
      assignedTo: 'Plumbing Staff Suresh',
      resolutionNotes: 'Drain unclogged and tested for free flow.',
      resolvedAt: new Date('2026-11-03T16:00:00Z'),
    },
  });

  // 9. Visitors
  console.log('Seeding Visitors...');
  await prisma.visitor.create({
    data: {
      residentId: res1.id,
      visitorName: 'Mr. Ramesh Sharma',
      phone: '+91 94432 12345',
      relationship: 'Father',
      visitDate: new Date('2026-11-02T11:00:00Z'),
      checkInTime: new Date('2026-11-02T11:15:00Z'),
      checkOutTime: new Date('2026-11-02T13:45:00Z'),
      purpose: 'Deliver academic study materials and seasonal clothing',
      idProofType: 'Aadhaar Card',
      idProofNumber: 'XXXX-XXXX-4512',
      recordedBy: warden1User.name,
    },
  });

  // 10. Notifications
  console.log('Seeding Notifications...');
  const res1User = await prisma.user.findFirst({ where: { residentId: res1.id } });
  if (res1User) {
    await prisma.notification.create({
      data: {
        userId: res1User.id,
        title: 'Bed Allocation Confirmed',
        message: 'Your room allocation for Ganga Block Room 101 Bed B-1 has been confirmed.',
        type: 'SUCCESS',
        isRead: false,
        link: '/dashboard',
      },
    });
    await prisma.notification.create({
      data: {
        userId: res1User.id,
        title: 'Fee Payment Received',
        message: 'Payment of ₹35,000 for Fall 2026 term has been recorded.',
        type: 'INFO',
        isRead: true,
        link: '/dashboard/fees',
      },
    });
  }

  // 11. Audit Logs
  console.log('Seeding Audit Logs...');
  await prisma.auditLog.create({
    data: {
      userId: warden1User.id,
      username: warden1User.username,
      action: 'ALLOCATION',
      entityType: 'Allocation',
      entityId: alloc1.id,
      previousValue: JSON.stringify({ bedId: bedA101_1.id, status: 'AVAILABLE' }),
      newValue: JSON.stringify({ bedId: bedA101_1.id, residentId: res1.id, status: 'ACTIVE' }),
    },
  });

  await prisma.auditLog.create({
    data: {
      userId: warden1User.id,
      username: warden1User.username,
      action: 'CHECK_IN',
      entityType: 'Allocation',
      entityId: alloc1.id,
      previousValue: JSON.stringify({ status: 'ALLOCATED' }),
      newValue: JSON.stringify({ status: 'CHECKED_IN', checkInDate: alloc1.checkInDate }),
    },
  });

  console.log('Seed completed successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
