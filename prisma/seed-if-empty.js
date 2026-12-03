const { PrismaClient } = require('@prisma/client');
const { execSync } = require('child_process');

const prisma = new PrismaClient();

async function run() {
  try {
    const userCount = await prisma.user.count();
    if (userCount === 0) {
      console.log('Database is empty — running prisma/seed.js...');
      execSync('node prisma/seed.js', { stdio: 'inherit' });
    } else {
      console.log(`Database already initialized (${userCount} users found) — skipping seed.`);
    }
  } finally {
    await prisma.$disconnect();
  }
}

run().catch((err) => {
  console.error('Seed check error:', err);
  process.exit(1);
});
