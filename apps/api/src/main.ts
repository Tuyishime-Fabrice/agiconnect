import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { configureApp } from './bootstrap';
import { config } from './config';

async function main() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bodyParser: false, bufferLogs: false });
  configureApp(app);
  app.enableShutdownHooks();
  await app.listen(config().PORT, '0.0.0.0');
  new Logger('API').log(`listening on ${config().PORT} (${config().NODE_ENV}, payments: ${config().PAYMENT_PROVIDER})`);
}

void main();
