import { existsSync } from 'node:fs';
import { createServer } from 'node:http';
import Module from 'node:module';
import { delimiter, join } from 'node:path';
import { findDatabaseUrl } from './database-url';

/**
 * On Vercel the compiled files are moved from apps/api/dist to the top of the function, while pnpm keeps the API's
 * packages in apps/api/node_modules (also packed). From the new place Node cannot find them, so add that folder to
 * the module search path before anything else loads. Elsewhere the folder does not exist and nothing changes.
 */
function useVercelPackagePaths() {
  const dir = join(__dirname, 'apps', 'api', 'node_modules');
  if (!process.env.VERCEL || !existsSync(dir)) return;
  process.env.NODE_PATH = [dir, process.env.NODE_PATH].filter(Boolean).join(delimiter);
  (Module as unknown as { _initPaths(): void })._initPaths();
}

/**
 * Connecting a Neon database in the Vercel dashboard may add the address under another name (for example
 * POSTGRES_PRISMA_URL, or with a prefix). Use it when DATABASE_URL is not set. Only on Vercel: elsewhere the setting
 * is always given by name.
 */
function useVercelDatabaseUrl() {
  if (!process.env.VERCEL || process.env.DATABASE_URL?.trim()) return;
  const found = findDatabaseUrl(process.env);
  if (!found) return;
  process.env.DATABASE_URL = found.url;
  console.log(`DATABASE_URL is not set: using ${found.name}`);
}

/**
 * Entry point. It imports nothing of the app at the top (database-url uses only node builtins), so that a failure while loading any module (a missing
 * package, a missing Prisma engine) is caught below like any other startup error.
 */
async function main() {
  useVercelPackagePaths();
  useVercelDatabaseUrl();
  const { start } = await import('./start');
  await start();
}

main().catch(async (e: unknown) => {
  console.error('API could not start:', (e as Error)?.stack ?? String(e));
  if (!process.env.VERCEL) process.exit(1);
  // On Vercel a crash shows only FUNCTION_INVOCATION_FAILED. Answer every request with a safe reason instead, so
  // the problem can be seen and fixed. Nothing else is served, so no production rail is bypassed.
  let reason = 'The API failed while starting. The function logs have the details.';
  try {
    reason = (await import('./startup')).startupReason(e);
  } catch {
    // keep the generic reason
  }
  const body = JSON.stringify({ status: 'unavailable', reason });
  createServer((_req, res) => {
    res.writeHead(503, { 'content-type': 'application/json', 'cache-control': 'no-store' });
    res.end(body);
  }).listen(Number(process.env.PORT) || 4000, '0.0.0.0');
});
