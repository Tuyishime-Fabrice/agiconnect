/**
 * Finds the database connection string on Vercel when DATABASE_URL itself is not set. Connecting a Neon (or
 * Vercel Postgres) database to a project adds several variables, and their names change with the integration and
 * with the optional prefix chosen in the dashboard (POSTGRES_PRISMA_URL, POSTGRES_URL, STORAGE_DATABASE_URL, ...).
 *
 * Variables are recognised by their value (a postgres:// address), so any prefix works. "Pooled" addresses suit the
 * running API, which opens many short connections; "direct" ones suit migrations. Only node builtins may be used
 * here: main.ts loads this file before the API's packages can be found.
 */

type Env = Record<string, string | undefined>;

const DIRECT = /UNPOOLED|NON_POOLING|DIRECT/i;

function isPostgres(value: string | undefined): value is string {
  return /^postgres(ql)?:\/\//i.test(value?.trim() ?? '');
}

/** Lower is better: Prisma's own variable first, then the DATABASE_URL style, then any other postgres address. */
function rank(name: string): number {
  if (name === 'DATABASE_URL') return 0;
  if (/PRISMA/i.test(name)) return 1;
  if (/DATABASE_URL$/i.test(name)) return 2;
  if (/POSTGRES_URL$/i.test(name)) return 3;
  return 4;
}

/** Names of the variables that hold a postgres address, best first. Names only: safe to log or show. */
export function databaseVariables(env: Env, kind: 'pooled' | 'direct'): string[] {
  return Object.keys(env)
    .filter((name) => isPostgres(env[name]) && DIRECT.test(name) === (kind === 'direct'))
    .sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
}

/**
 * The address to use and the variable it came from. For "direct" it falls back to a pooled address, which works
 * for migrations on Neon, only more slowly.
 */
export function findDatabaseUrl(env: Env, kind: 'pooled' | 'direct' = 'pooled'): { name: string; url: string } | undefined {
  const name = databaseVariables(env, kind)[0] ?? databaseVariables(env, kind === 'pooled' ? 'direct' : 'pooled')[0];
  return name ? { name, url: env[name]!.trim() } : undefined;
}
