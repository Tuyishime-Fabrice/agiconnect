import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { configureApp } from './bootstrap';
import { createServer } from 'node:http';
import { config } from './config';
import { startupReason } from './startup';

async function main() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bodyParser: false, bufferLogs: false, abortOnError: false });
  configureApp(app);
  app.enableShutdownHooks();
  await app.listen(config().PORT, '0.0.0.0');
  new Logger('API').log(`listening on ${config().PORT} (${config().NODE_ENV}, payments: ${config().PAYMENT_PROVIDER})`);
}

main().catch((e: unknown) => {
  new Logger('API').error(`could not start: ${(e as Error)?.stack ?? String(e)}`);
  if (!process.env.VERCEL) process.exit(1);
  // On Vercel a crash shows only FUNCTION_INVOCATION_FAILED. Answer every request with the reason instead, so the
  // problem can be seen and fixed. Nothing else is served, so no production rail is bypassed.
  const body = JSON.stringify({ status: 'unavailable', reason: startupReason(e) });
  createServer((_req, res) => {
    res.writeHead(503, { 'content-type': 'application/json', 'cache-control': 'no-store' });
    res.end(body);
  }).listen(Number(process.env.PORT) || 4000, '0.0.0.0');
});
