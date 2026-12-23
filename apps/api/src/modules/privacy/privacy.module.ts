import { BadRequestException, Body, Controller, Get, HttpCode, Injectable, Logger, Module, Param, ParseUUIDPipe, Post, Put, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import { verify } from '@node-rs/argon2';
import { z } from 'zod';
import { PrismaService } from '../../common/prisma.service';
import { SettingsService } from '../../common/settings.service';
import { AuditService } from '../../common/audit.service';
import { SessionService } from '../../common/session.service';
import { RateLimitService } from '../../common/rate-limit.service';
import { NotificationService } from '../../infra/notifications.service';
import { StorageService } from '../../infra/storage.service';
import { AllowUnverified, Auth, ClientIp, Perm } from '../../common/decorators';
import { ZodPipe } from '../../common/zod.pipe';
import type { AuthContext } from '../../common/auth.types';

const DAY = 86400_000;
const deleteSchema = z.object({ password: z.string().max(200).optional(), confirm: z.literal('DELETE') });
const requestSchema = z.object({ type: z.enum(['correction', 'objection', 'restriction', 'other']), notes: z.string().trim().min(5).max(2000) });
const handleSchema = z.object({ status: z.enum(['open', 'in_progress', 'completed', 'rejected']), outcome: z.string().max(1000).optional(), notes: z.string().max(2000).optional() });

/**
 * Data subject rights under Rwanda's Law No. 058/2021 (PRV-S01 to PRV-S06): access and export, correction,
 * deletion with a grace period, consent history, and retention clean-up.
 */
@Injectable()
export class PrivacyService {
  private log = new Logger('Privacy');
  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: SettingsService,
    private readonly audit: AuditService,
    private readonly sessions: SessionService,
    private readonly rl: RateLimitService,
    private readonly notify: NotificationService,
    private readonly storage: StorageService,
  ) {}

  async exportData(auth: AuthContext) {
    await this.rl.enforce(`export:${auth.userId}`, 3, 86400);
    const id = auth.userId;
    const [user, profile, memberships, payments, receipts, registrations, saved, outcomes, submissions, introsSent, introsReceived, circles, certificates, cpd, points, notifications, preferences, consents, channelConsents, verifications] = await Promise.all([
      this.prisma.user.findUniqueOrThrow({ where: { id }, select: { id: true, email: true, phone: true, status: true, locale: true, createdAt: true, lastLoginAt: true, emailVerifiedAt: true, phoneVerifiedAt: true } }),
      this.prisma.memberProfile.findUnique({ where: { userId: id } }),
      this.prisma.membership.findMany({ where: { userId: id } }),
      this.prisma.payment.findMany({ where: { userId: id }, select: { id: true, purpose: true, amountRwf: true, method: true, status: true, createdAt: true, paidAt: true } }),
      this.prisma.receipt.findMany({ where: { userId: id } }),
      this.prisma.eventRegistration.findMany({ where: { userId: id }, include: { event: { select: { title: true, startsAt: true } } } }),
      this.prisma.savedItem.findMany({ where: { userId: id } }),
      this.prisma.opportunityOutcome.findMany({ where: { userId: id } }),
      this.prisma.opportunity.findMany({ where: { submittedBy: id }, select: { title: true, status: true, createdAt: true } }),
      this.prisma.introductionRequest.findMany({ where: { requesterId: id } }),
      this.prisma.introductionRequest.findMany({ where: { recipientId: id } }),
      this.prisma.circleMembership.findMany({ where: { userId: id } }),
      this.prisma.certificate.findMany({ where: { userId: id } }),
      this.prisma.cpdEntry.findMany({ where: { userId: id } }),
      this.prisma.pointsLedger.findMany({ where: { userId: id } }),
      this.prisma.notification.findMany({ where: { userId: id } }),
      this.prisma.notificationPreference.findMany({ where: { userId: id } }),
      this.prisma.consentRecord.findMany({ where: { userId: id } }),
      this.prisma.channelConsent.findMany({ where: { userId: id } }),
      this.prisma.verificationRequest.findMany({ where: { userId: id }, select: { kind: true, status: true, createdAt: true, decidedAt: true, reason: true } }),
    ]);
    const newsletter = await this.prisma.newsletterSubscriber.findUnique({ where: { email: user.email.toLowerCase() }, select: { email: true, topics: true, status: true, consentText: true, consentAt: true, confirmedAt: true, unsubscribedAt: true, source: true } });
    const [oneToOneSessions, stories, courses, quizAttempts, lessonProgress, teaching] = await Promise.all([
      this.prisma.memberSession.findMany({ where: { userId: id }, select: { kind: true, topic: true, preferredTimes: true, status: true, monthKey: true, scheduledAt: true, staffNote: true, createdAt: true } }),
      this.prisma.story.findMany({ where: { userId: id }, select: { name: true, role: true, outcome: true, quote: true, body: true, status: true, consentAt: true, consentNote: true, consentWithdrawnAt: true, publishedAt: true, createdAt: true } }),
      this.prisma.courseEnrolment.findMany({ where: { userId: id }, select: { course: { select: { title: true } }, lastLessonId: true, bestScore: true, passedAt: true, startedAt: true } }),
      this.prisma.courseAttempt.findMany({ where: { userId: id }, select: { course: { select: { title: true } }, score: true, passed: true, createdAt: true } }),
      // AGI Learn: per-lesson progress and saved video positions, and the courses this person teaches.
      this.prisma.lessonProgress.findMany({ where: { userId: id }, select: { lesson: { select: { title: true, course: { select: { title: true } } } }, completedAt: true, videoSeconds: true, videoPercent: true, updatedAt: true } }),
      this.prisma.courseInstructor.findMany({ where: { userId: id }, select: { course: { select: { title: true } }, createdAt: true } }),
    ]);
    // AGI Learn Phase 2: lesson quiz attempts and assignment versions (file names and sizes; the files are downloadable from the lesson).
    const [lessonQuizAttempts, assignments] = await Promise.all([
      this.prisma.quizAttempt.findMany({ where: { userId: id }, orderBy: { startedAt: 'asc' }, select: { lesson: { select: { title: true, course: { select: { title: true } } } }, answers: true, startedAt: true, submittedAt: true, autoSubmitted: true, score: true, passed: true } }),
      this.prisma.assignmentSubmission.findMany({
        where: { userId: id },
        orderBy: [{ lessonId: 'asc' }, { version: 'asc' }],
        select: { lesson: { select: { title: true, course: { select: { title: true } } } }, version: true, status: true, text: true, link: true, submittedAt: true, reviewedAt: true, feedback: true, grade: true, files: { select: { name: true, contentType: true, bytes: true, createdAt: true } } },
      }),
    ]);
    await this.prisma.dataSubjectRequest.create({ data: { userId: id, type: 'access', status: 'completed', dueAt: new Date(), completedAt: new Date(), outcome: 'Self-service export' } });
    return { exportedAt: new Date(), user, profile, memberships, payments, receipts, registrations, saved, outcomes, submissions, introsSent, introsReceived, circles, certificates, cpd, points, notifications, preferences, consents, channelConsents, verifications, newsletter, oneToOneSessions, stories, courses, quizAttempts, lessonProgress, teaching, lessonQuizAttempts, assignments };
  }

  async consents(auth: AuthContext) {
    const [consents, channels] = await Promise.all([
      this.prisma.consentRecord.findMany({ where: { userId: auth.userId }, orderBy: { createdAt: 'desc' } }),
      this.prisma.channelConsent.findMany({ where: { userId: auth.userId }, orderBy: { createdAt: 'desc' }, select: { channel: true, granted: true, wordingVersion: true, source: true, createdAt: true } }),
    ]);
    const requests = await this.prisma.dataSubjectRequest.findMany({ where: { userId: auth.userId }, orderBy: { createdAt: 'desc' } });
    return { consents, channels, requests };
  }

  async requestDeletion(auth: AuthContext, password?: string) {
    const u = await this.prisma.user.findUniqueOrThrow({ where: { id: auth.userId } });
    if (u.passwordHash && !(password && (await verify(u.passwordHash, password).catch(() => false)))) {
      throw new BadRequestException({ title: 'Enter your password to confirm.', errors: [{ field: 'password', message: 'Password is not right' }] });
    }
    const grace = await this.settings.get('privacy.deletionGraceDays');
    const due = new Date(Date.now() + grace * DAY);
    await this.prisma.user.update({ where: { id: u.id }, data: { status: 'pending_deletion', deletionRequestedAt: new Date() } });
    await this.prisma.dataSubjectRequest.create({ data: { userId: u.id, type: 'deletion', dueAt: due } });
    await this.notify.notify(u.id, { category: 'account', type: 'deletion_requested', title: 'Your account will be deleted', body: `We will delete your account on ${due.toISOString().slice(0, 10)}. Sign in before then to cancel.` });
    await this.sessions.revokeAll(u.id);
    await this.audit.log({ actorId: u.id, action: 'privacy.deletion_requested', entity: 'user', entityId: u.id });
    return { status: 'pending_deletion', deleteOn: due };
  }

  async request(auth: AuthContext, type: string, notes: string) {
    const days = await this.settings.get('privacy.dsrDueDays');
    return this.prisma.dataSubjectRequest.create({ data: { userId: auth.userId, type, notes, dueAt: new Date(Date.now() + days * DAY) } });
  }

  /** Anonymise: personal data is removed; payments and receipts stay for accounting, linked to the anonymous record. */
  async anonymise(userId: string, by: string | null) {
    const u = await this.prisma.user.findUnique({ where: { id: userId }, include: { profile: true } });
    if (!u || u.status === 'deleted') return;
    if (u.profile?.photoKey) await this.storage.remove(u.profile.photoKey);
    const files = await this.prisma.verificationRequest.findMany({ where: { userId, fileKey: { not: null }, fileDeletedAt: null } });
    for (const f of files) await this.storage.remove(f.fileKey!);
    // Stories are personal: an erased member's stories are deleted, not anonymised.
    const stories = await this.prisma.story.findMany({ where: { userId, photoKey: { not: null } }, select: { photoKey: true } });
    for (const st of stories) await this.storage.remove(st.photoKey!);
    // Assignment work is the member's own writing and files: deleted, not anonymised.
    const workFiles = await this.prisma.assignmentFile.findMany({ where: { submission: { userId } }, select: { key: true }, distinct: ['key'] });
    for (const f of workFiles) await this.storage.remove(f.key);
    await this.prisma.$transaction([
      this.prisma.assignmentSubmission.deleteMany({ where: { userId } }),
      this.prisma.quizAttempt.deleteMany({ where: { userId } }),
      this.prisma.newsletterSubscriber.deleteMany({ where: { email: u.email.toLowerCase() } }),
      this.prisma.story.deleteMany({ where: { userId } }),
      this.prisma.memberSession.updateMany({ where: { userId }, data: { topic: '', preferredTimes: null, staffNote: null, meetingUrl: null } }),
      this.prisma.verificationRequest.updateMany({ where: { userId }, data: { fileDeletedAt: new Date(), note: null } }),
      this.prisma.session.deleteMany({ where: { userId } }),
      this.prisma.authIdentity.deleteMany({ where: { userId } }),
      this.prisma.notification.deleteMany({ where: { userId } }),
      this.prisma.savedItem.deleteMany({ where: { userId } }),
      this.prisma.introductionRequest.deleteMany({ where: { OR: [{ requesterId: userId }, { recipientId: userId }] } }),
      this.prisma.userBlock.deleteMany({ where: { OR: [{ blockerId: userId }, { blockedId: userId }] } }),
      this.prisma.outboundMessage.updateMany({ where: { userId }, data: { toAddress: 'deleted', body: '', subject: null } }),
      this.prisma.channelConsent.updateMany({ where: { userId }, data: { address: null } }),
      this.prisma.memberProfile.update({
        where: { userId },
        data: { firstName: 'Deleted', lastName: 'member', photoKey: null, headline: null, organisation: null, jobTitle: null, country: null, city: null, bio: null, skills: [], goals: [], education: null, linkedinUrl: null, languages: [], directoryVisible: false, openToIntros: false, introTopics: [], mentorTopics: [] },
      }),
      this.prisma.user.update({ where: { id: userId }, data: { email: `deleted+${userId}@invalid.local`, phone: null, passwordHash: null, totpSecret: null, recoveryCodeHashes: [], status: 'deleted', anonymisedAt: new Date() } }),
      this.prisma.dataSubjectRequest.updateMany({ where: { userId, type: 'deletion', status: 'open' }, data: { status: 'completed', completedAt: new Date(), outcome: 'Account anonymised', handledBy: by } }),
    ]);
    await this.audit.log({ actorId: by, action: 'privacy.anonymised', entity: 'user', entityId: userId });
  }

  /** Worker, daily: finish deletions after the grace period and apply retention rules (docs/architecture/RETENTION.md). */
  async dailyRetention() {
    const now = Date.now();
    const pending = await this.prisma.user.findMany({ where: { status: 'pending_deletion' }, select: { id: true, deletionRequestedAt: true } });
    const grace = await this.settings.get('privacy.deletionGraceDays');
    let anonymised = 0;
    for (const u of pending) {
      if (u.deletionRequestedAt && u.deletionRequestedAt.getTime() + grace * DAY < now) {
        await this.anonymise(u.id, null);
        anonymised++;
      }
    }
    const oldFiles = await this.prisma.verificationRequest.findMany({ where: { status: { not: 'pending' }, decidedAt: { lt: new Date(now - 90 * DAY) }, fileKey: { not: null }, fileDeletedAt: null } });
    for (const f of oldFiles) {
      await this.storage.remove(f.fileKey!);
      await this.prisma.verificationRequest.update({ where: { id: f.id }, data: { fileDeletedAt: new Date() } });
    }
    const [sessions, tokens, otps, messages, analytics] = await Promise.all([
      this.prisma.session.deleteMany({ where: { OR: [{ expiresAt: { lt: new Date(now - 30 * DAY) } }, { revokedAt: { lt: new Date(now - 30 * DAY) } }] } }),
      this.prisma.oneTimeToken.deleteMany({ where: { expiresAt: { lt: new Date(now - 7 * DAY) } } }),
      this.prisma.phoneOtp.deleteMany({ where: { expiresAt: { lt: new Date(now - DAY) } } }),
      this.prisma.outboundMessage.updateMany({ where: { createdAt: { lt: new Date(now - 180 * DAY) }, body: { not: '' } }, data: { body: '' } }),
      this.prisma.analyticsEvent.deleteMany({ where: { createdAt: { lt: new Date(now - 2 * 365 * DAY) } } }),
    ]);
    const auditDays = await this.settings.get('audit.retentionDays');
    const audit = await this.prisma.$transaction(async (tx) => {
      await tx.$executeRawUnsafe(`set local agi.retention = 'on'`);
      return tx.$executeRaw`delete from audit_log where "createdAt" < ${new Date(now - auditDays * DAY)}`;
    });
    const r = { anonymised, verificationFiles: oldFiles.length, sessions: sessions.count, tokens: tokens.count, otps: otps.count, messageBodies: messages.count, analytics: analytics.count, audit };
    this.log.log(`retention: ${JSON.stringify(r)}`);
    return r;
  }
}

@Controller()
export class PrivacyController {
  constructor(
    private readonly privacy: PrivacyService,
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  @AllowUnverified()
  @Get('me/data-export')
  async export(@Auth() auth: AuthContext, @Res() res: Response) {
    const data = await this.privacy.exportData(auth);
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="agi-connect-my-data-${new Date().toISOString().slice(0, 10)}.json"`);
    res.send(JSON.stringify(data, null, 2));
  }

  @AllowUnverified()
  @Get('me/consents')
  consents(@Auth() auth: AuthContext) {
    return this.privacy.consents(auth);
  }

  @AllowUnverified()
  @Post('me/delete-account')
  @HttpCode(200)
  del(@Auth() auth: AuthContext, @Body(new ZodPipe(deleteSchema)) b: z.infer<typeof deleteSchema>) {
    return this.privacy.requestDeletion(auth, b.password);
  }

  @Post('me/privacy-requests')
  request(@Auth() auth: AuthContext, @Body(new ZodPipe(requestSchema)) b: z.infer<typeof requestSchema>) {
    return this.privacy.request(auth, b.type, b.notes);
  }

  @Perm('privacy.requests')
  @Get('admin/privacy/requests')
  list(@Query('status') status?: string) {
    return this.prisma.dataSubjectRequest.findMany({ where: status ? { status } : { status: { in: ['open', 'in_progress'] } }, orderBy: { dueAt: 'asc' } });
  }

  @Perm('privacy.requests')
  @Put('admin/privacy/requests/:id')
  async handle(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(handleSchema)) b: z.infer<typeof handleSchema>, @ClientIp() ip?: string) {
    const r = await this.prisma.dataSubjectRequest.update({ where: { id }, data: { status: b.status, outcome: b.outcome, notes: b.notes, handledBy: auth.userId, completedAt: ['completed', 'rejected'].includes(b.status) ? new Date() : null } });
    await this.audit.log({ actorId: auth.userId, action: 'privacy.request_update', entity: 'data_subject_request', entityId: id, after: b, ip });
    return r;
  }

  @Perm('privacy.requests')
  @Post('admin/privacy/anonymise/:userId')
  @HttpCode(200)
  async anonymise(@Auth() auth: AuthContext, @Param('userId', ParseUUIDPipe) userId: string) {
    await this.privacy.anonymise(userId, auth.userId);
    return { ok: true };
  }
}

@Module({ controllers: [PrivacyController], providers: [PrivacyService], exports: [PrivacyService] })
export class PrivacyModule {}
