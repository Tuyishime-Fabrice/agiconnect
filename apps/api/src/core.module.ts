import { Global, Module } from '@nestjs/common';
import { PrismaService } from './common/prisma.service';
import { SettingsService } from './common/settings.service';
import { AuditService } from './common/audit.service';
import { RateLimitService } from './common/rate-limit.service';
import { SessionService } from './common/session.service';
import { StorageService } from './infra/storage.service';
import { EmailAdapter, SmsAdapter, WhatsAppAdapter } from './infra/channels';
import { NotificationService } from './infra/notifications.service';
import { PdfService } from './infra/pdf.service';
import { AnalyticsService } from './infra/analytics.service';

const providers = [
  PrismaService,
  SettingsService,
  AuditService,
  RateLimitService,
  SessionService,
  StorageService,
  EmailAdapter,
  SmsAdapter,
  WhatsAppAdapter,
  NotificationService,
  PdfService,
  AnalyticsService,
];

@Global()
@Module({ providers, exports: providers })
export class CoreModule {}
