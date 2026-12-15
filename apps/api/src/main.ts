import 'reflect-metadata';
import { createServer } from 'node:http';

/**
 * Entry point. It imports nothing of the app at the top, so that a failure while loading any module (a missing
 * package, a missing Prisma engine) is caught below like any other startup error.
 */
async function main() {
  const { start } = await import('./server');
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
