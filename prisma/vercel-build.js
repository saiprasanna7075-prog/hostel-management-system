const { execSync } = require('child_process');

function run(cmd) {
  console.log(`> ${cmd}`);
  execSync(cmd, { stdio: 'inherit' });
}

run('npx prisma generate');

if (process.env.VERCEL === '1') {
  console.log('Vercel cloud environment detected — syncing schema and verifying seed data...');
  run('npx prisma db push --skip-generate');
  run('node prisma/seed-if-empty.js');
}

run('npx next build');
