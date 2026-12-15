import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { findDatabaseUrl } from '../database-url';

/**
 * Runs at the end of the API's Vercel build (vercel.json) and prepares the demo database, so a demo deployment
 * needs no commands run by hand: it applies the migrations (non-destructive, prisma migrate deploy) and loads the
 * reference and demo data (the seed only adds what is missing).
 *
 * It only acts on a Vercel build with DEMO_MODE=true. A real production database is never touched here: its
 * migrations are run on purpose (docs/BACKUP-AND-RESTORE.md, back up first). Set VERCEL_SKIP_DB_PREPARE=true to
 * skip it. A failure stops the build, so a broken database never goes live and the build log says why.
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
  if (process.env.DEMO_MODE !== 'true') return log('DEMO_MODE is not true: the database is left as it is (run the migrations yourself).');

  const pooled = process.env.DATABASE_URL?.trim() ? { name: 'DATABASE_URL', url: process.env.DATABASE_URL.trim() } : findDatabaseUrl(process.env);
  const direct = findDatabaseUrl(process.env, 'direct') ?? pooled;
  if (!pooled || !direct) {
    return log('No database address found for this environment: connect the database to the project, then redeploy. Skipped.');
  }
  log(`Using ${direct.name} for the migrations and ${pooled.name} for the data.`);

  run('Applying the database migrations', process.execPath, [require.resolve('prisma/build/index.js', { paths: [apiRoot] }), 'migrate', 'deploy'], {
    ...process.env,
    DATABASE_URL: direct.url,
  });
  // Same rules as the running API (NODE_ENV production, DEMO_MODE), so the seed encrypts with the deployment's key.
  run('Loading the reference and demo data', process.execPath, [join(apiRoot, 'dist', 'seed', 'seed.js')], {
    ...process.env,
    DATABASE_URL: pooled.url,
    NODE_ENV: 'production',
    SEED_DEMO: 'true',
  });
  log('Database ready.');
}

main();
