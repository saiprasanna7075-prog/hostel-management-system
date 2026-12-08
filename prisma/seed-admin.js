const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  const existingAdmin = await prisma.user.findUnique({ where: { username: 'admin' } });
  if (existingAdmin) {
    console.log('Administrator account already exists — skipping.');
    return;
  }

  const adminHash = await bcrypt.hash('Admin@123', 10);
  await prisma.user.create({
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

  console.log('Clean initial Administrator account created (username: admin).');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
