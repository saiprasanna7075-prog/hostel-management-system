const { PrismaClient } = require('@prisma/client');
const { execSync } = require('child_process');

const prisma = new PrismaClient();

async function run() {
  try {
    // Detect one-time demo seed data ('oldres' + 'R101') and wipe it cleanly
    const demoMarker = await prisma.user.findUnique({ where: { username: 'oldres' } });
    const demoResident = await prisma.resident.findUnique({ where: { studentId: 'R101' } });

    if (demoMarker && demoResident) {
      console.log('Detected demo sample records — cleaning database for fresh production use...');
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

      execSync('node prisma/seed-admin.js', { stdio: 'inherit' });
      return;
    }

    const userCount = await prisma.user.count();
    if (userCount === 0) {
      console.log('Database is empty — initializing Administrator account...');
      execSync('node prisma/seed-admin.js', { stdio: 'inherit' });
    } else {
      console.log(`Database already initialized (${userCount} user account(s) found) — preserving existing data.`);
    }
  } finally {
    await prisma.$disconnect();
  }
}

run().catch((err) => {
  console.error('Initialization check error:', err);
  process.exit(1);
});
