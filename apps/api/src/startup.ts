import { findDatabaseUrl } from './database-url';
import { ConfigError } from './config';

/**
 * Why the API could not start, in words that are safe to show anyone: setting names and error codes only, never
 * values, hosts or stack traces.
 */
export function startupReason(e: unknown): string {
  if (e instanceof ConfigError) {
    if (/DATABASE_URL/.test(e.message) && !findDatabaseUrl(process.env)) {
      return `${e.message}. No database address was found in any variable: connect the database to this project for this environment (Production or Preview), then redeploy, because new variables only reach new deployments.`;
    }
    return e.message;
  }
  const err = e as { name?: string; message?: string; constructor?: { name?: string }; errorCode?: string };
  const kind = err?.constructor?.name ?? err?.name ?? '';
  // The message is only matched, never shown: it can hold hosts and paths.
  if (/Query Engine|query engine library/i.test(err?.message ?? '')) {
    return 'The Prisma query engine is missing from the deployment. The API build must run prisma generate on the same platform it runs on.';
  }
  const missing = /Cannot find module '([^']+)'/.exec(err?.message ?? '')?.[1];
  if (missing) {
    // A package name is safe to show. A file path is cut to the part after node_modules or packages (for example
    // shared/dist/index.js), never the server's own folders.
    const shown = missing.startsWith('.') || missing.startsWith('/') ? (/(?:node_modules|packages)\/(.+)$/.exec(missing)?.[1] ?? missing.split('/').pop()) : missing;
    return `A module is missing from the deployment: ${shown}. Check that the build ran (the shared package and prisma generate) and that the files were included.`;
  }
  if (kind === 'UnknownDependenciesException') {
    return 'NestJS could not connect its services: the API was compiled without decorator metadata. Build it with tsc (pnpm --filter @agi/api build).';
  }
  if (err?.constructor?.name === 'PrismaClientInitializationError' || err?.name === 'PrismaClientInitializationError') {
    return `The database could not be reached or refused the connection${err.errorCode ? ` (${err.errorCode})` : ''}. Check DATABASE_URL (use the pooled connection string) and that the migrations have run.`;
  }
  return 'The API failed while starting. The function logs have the details.';
}
