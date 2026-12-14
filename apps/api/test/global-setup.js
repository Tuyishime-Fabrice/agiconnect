const { execSync } = require('node:child_process');

// Applies migrations to the test database without deleting anything. Tests create their own uniquely named
// data, so they pass on a fresh database (CI) and on one that earlier runs have used.
module.exports = async () => {
  const url = process.env.TEST_DATABASE_URL || 'postgresql://agi@localhost:5432/agi_test';
  execSync('npx prisma migrate deploy', { env: { ...process.env, DATABASE_URL: url, PRISMA_HIDE_UPDATE_MESSAGE: '1' }, stdio: 'pipe' });
};
