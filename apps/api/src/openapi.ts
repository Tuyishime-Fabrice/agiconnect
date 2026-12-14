import 'reflect-metadata';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { configureApp } from './bootstrap';

/**
 * Writes docs/architecture/openapi.json from the controllers. Request bodies are validated by the Zod
 * schemas in packages/shared/src/schemas.ts, which stay the source of truth for field rules.
 * Run after a build: pnpm --filter @agi/api openapi (needs DATABASE_URL, like the API).
 */
async function main() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bodyParser: false, logger: false });
  configureApp(app);
  const doc = SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle('AGI Connect API')
      .setDescription('MVP endpoints. Cookie session (agi_session) plus the x-csrf-token header on every non-GET request. Errors are RFC 7807 problem objects. Bodies follow the Zod schemas in packages/shared.')
      .setVersion('0.1.0')
      .addCookieAuth('agi_session')
      .build(),
  );
  const out = { ...doc, openapi: '3.1.0' };
  const file = join(__dirname, '../../../docs/architecture/openapi.json');
  writeFileSync(file, JSON.stringify(out, null, 2) + '\n');
  console.log(`${Object.keys(out.paths).length} paths written to ${file}`);
  await app.close();
}

void main();
