import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { findDatabaseUrl } from '../database-url';
import { config } from '../config';

/**
 * Runs at the end of the API's Vercel build (vercel.json) and prepares the database, so a deployment needs no
 * commands run by hand. Every step only adds what is missing, so it is safe on every deploy:
 *
 * - DEMO_MODE=true (the public demo): migrations, reference data and demo data.
 * - Otherwise (the live service on Vercel, A-28): migrations (additive, prisma migrate deploy), reference data,
 *   the Super Administrators named in SEED_SUPER_ADMIN_EMAIL, and removal of any demo data left from the demo
 *   (src/tools/remove-demo.ts). Demo data is never loaded.
 *
 * Set VERCEL_SKIP_DB_PREPARE=true to leave the database alone (for example to run a migration by hand after a
 * backup, docs/BACKUP-AND-RESTORE.md). A failure stops the build, so a broken database never goes live and the build
 * log says why.
 */

const apiRoot = join(__dirname, '..', '..');

function log(message: string) {
  console.log(`[vercel-prepare] ${message}`);
}

function run(what: string, command: string, args: string[], env: NodeJS.ProcessEnv) {
  log(`${what}...`);
  try {
    execFileSync(command, args, { cwd: apiRoot, stdio: 'inherit', env });
  } catch {
    log(`${what} failed. The lines above say why. Check the database variables and the settings in docs/DEPLOY-VERCEL.md.`);
    process.exit(1);
  }
}

function main() {
  if (!process.env.VERCEL) return log('Not a Vercel build: nothing to do.');
  if (process.env.VERCEL_SKIP_DB_PREPARE === 'true') return log('VERCEL_SKIP_DB_PREPARE is set: the database is left as it is.');
  const demo = process.env.DEMO_MODE === 'true';
  const pooled = process.env.DATABASE_URL?.trim() ? { name: 'DATABASE_URL', url: process.env.DATABASE_URL.trim() } : findDatabaseUrl(process.env);
  const direct = findDatabaseUrl(process.env, 'direct') ?? pooled;
  if (!pooled || !direct) {
    return log('No database address found for this environment: connect the database to the project, then redeploy. Skipped.');
  }
  // Check the settings with the running API's production rules first. A deploy the API would refuse to start (for
  // example DEMO_MODE removed while PAYMENT_PROVIDER is still mock) stops here, and the live site stays as it is.
  try {
    process.env.NODE_ENV = 'production';
    process.env.DATABASE_URL = pooled.url;
    config();
  } catch (e) {
    log(`The API would not start with these settings: ${(e as Error).message}. Fix them in Vercel (docs/DEPLOY-VERCEL.md), then redeploy.`);
    process.exit(1);
  }

  log(`Using ${direct.name} for the migrations and ${pooled.name} for the data.`);

  run('Applying the database migrations', process.execPath, [require.resolve('prisma/build/index.js', { paths: [apiRoot] }), 'migrate', 'deploy'], {
    ...process.env,
    DATABASE_URL: direct.url,
  });
  // Same rules as the running API (NODE_ENV production, DEMO_MODE), so the seed encrypts with the deployment's key.
  run(demo ? 'Loading the reference and demo data' : 'Loading the reference data and the Super Administrators', process.execPath, [join(apiRoot, 'dist', 'seed', 'seed.js')], {
    ...process.env,
    DATABASE_URL: pooled.url,
    NODE_ENV: 'production',
    SEED_DEMO: demo ? 'true' : 'false',
  });
  if (!demo) {
    run('Removing demo data left from the demo', process.execPath, [join(apiRoot, 'dist', 'tools', 'remove-demo.js')], {
      ...process.env,
      DATABASE_URL: pooled.url,
      NODE_ENV: 'production',
    });
  }
  log('Database ready.');
}

main();
