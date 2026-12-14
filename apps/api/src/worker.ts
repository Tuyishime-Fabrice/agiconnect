import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { Queue, Worker } from 'bullmq';
import IORedis from 'ioredis';
import { AppModule } from './app.module';
import { config } from './config';
import { PrismaService } from './common/prisma.service';
import { NotificationService } from './infra/notifications.service';
import { PaymentsService } from './modules/payments/payments.service';
import { MembershipService } from './modules/payments/membership.service';
import { EventsService } from './modules/events/events.service';
import { OpportunitiesService } from './modules/opportunities/opportunities.service';
import { AdminService } from './modules/admin/admin.service';
import { PrivacyService } from './modules/privacy/privacy.module';
import { DigestService } from './jobs/digest.service';

/**
 * Background jobs. Times are UTC in cron patterns; Kigali is UTC+2 with no daylight saving.
 * With Redis, BullMQ schedules and retries jobs; without it (local single process), simple timers run them.
 */
async function main() {
  const log = new Logger('Worker');
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['log', 'warn', 'error'] });
  const prisma = app.get(PrismaService);
  const jobs: Record<string, { every?: number; cron?: string; run: () => Promise<unknown> }> = {
    'dispatch-messages': { every: 10_000, run: () => app.get(NotificationService).dispatchDue(100) },
    'expire-payments': { every: 60_000, run: () => app.get(PaymentsService).expireStale() },
    'event-reminders': { every: 5 * 60_000, run: () => app.get(EventsService).sendReminders() },
    'scheduled-announcements': { every: 60_000, run: () => app.get(AdminService).sendScheduledAnnouncements() },
    'membership-expiry': { every: 60 * 60_000, run: () => app.get(MembershipService).expireDue() },
    'renewal-reminders': { cron: '0 7 * * *', run: () => app.get(MembershipService).remindRenewals() }, // 09:00 Kigali
    'opportunity-daily': { cron: '0 6 * * *', run: () => app.get(OpportunitiesService).dailyJobs() }, // 08:00 Kigali
    'weekly-digest': { cron: '0 5 * * 1', run: () => app.get(DigestService).sendWeekly() }, // Monday 07:00 Kigali
    reconciliation: { cron: '30 0 * * *', run: () => app.get(PaymentsService).reconcile(new Date(Date.now() - 86400_000)) }, // 02:30 Kigali
    retention: { cron: '0 1 * * *', run: () => app.get(PrivacyService).dailyRetention() }, // 03:00 Kigali
  };

  const record = async (name: string, e: unknown) => {
    log.error(`${name} failed: ${(e as Error).message}`);
    await prisma.jobFailure.create({ data: { queue: 'agi', jobName: name, error: String((e as Error).message).slice(0, 1000) } }).catch(() => undefined);
  };

  const url = config().REDIS_URL;
  if (url) {
    const connection = new IORedis(url, { maxRetriesPerRequest: null });
    const queue = new Queue('agi', { connection });
    for (const [name, j] of Object.entries(jobs)) {
      await queue.upsertJobScheduler(name, j.cron ? { pattern: j.cron, tz: 'UTC' } : { every: j.every! }, { name, opts: { attempts: 3, backoff: { type: 'exponential', delay: 10_000 }, removeOnComplete: 100, removeOnFail: 500 } });
    }
    const worker = new Worker(
      'agi',
      async (job) => {
        const j = jobs[job.name];
        if (!j) return;
        return j.run();
      },
      { connection, concurrency: 2 },
    );
    worker.on('failed', (job, e) => {
      if (job && job.attemptsMade >= (job.opts.attempts ?? 1)) void record(job.name, e);
    });
    log.log(`BullMQ worker started with ${Object.keys(jobs).length} schedules`);
    const stop = async () => {
      await worker.close();
      await queue.close();
      await app.close();
      process.exit(0);
    };
    process.on('SIGTERM', stop);
    process.on('SIGINT', stop);
  } else {
    log.warn('REDIS_URL not set: running jobs on simple timers (development only)');
    for (const [name, j] of Object.entries(jobs)) {
      const run = () => j.run().catch((e) => record(name, e));
      setInterval(run, j.every ?? 60 * 60_000).unref();
      if (j.every) void run();
    }
    setInterval(() => undefined, 1 << 30);
  }
}

void main();
