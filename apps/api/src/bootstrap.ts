import { json, urlencoded, type Request } from 'express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { randomUUID } from 'node:crypto';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { ProblemFilter } from './common/problem.filter';
import { config } from './config';

/** Shared by the server and the integration tests so both run the same middleware. */
export function configureApp(app: NestExpressApplication) {
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(helmet({ contentSecurityPolicy: false, crossOriginResourcePolicy: { policy: 'same-site' } }));
  app.use((req: Request, res: import('express').Response, next: () => void) => {
    req.id = (req.headers['x-request-id'] as string) || randomUUID();
    res.setHeader('X-Request-Id', req.id);
    next();
  });
  // Raw body is kept for signed webhooks (payments, WhatsApp).
  app.use(json({ limit: '1mb', verify: (req: Request, _res, buf) => (req.rawBody = Buffer.from(buf)) }));
  app.use(urlencoded({ extended: false, limit: '1mb' }));
  app.use(cookieParser());
  app.setGlobalPrefix('api');
  app.useGlobalFilters(new ProblemFilter());
  if (config().NODE_ENV !== 'production') {
    const doc = SwaggerModule.createDocument(app, new DocumentBuilder().setTitle('AGI Connect API').setVersion('1.0').addCookieAuth('agi_session').build());
    SwaggerModule.setup('api/docs', app, doc);
  }
}
