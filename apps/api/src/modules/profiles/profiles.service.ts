import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { z } from 'zod';
import {
  normaliseRwPhone,
  onboardingSchema,
  privacySchema,
  profileCompleteness,
  profileSchema,
  preferencesSchema,
  NOTIFICATION_CATEGORIES,
  CHANNELS,
  TRANSACTIONAL_CATEGORIES,
} from '@agi/shared';
import { PrismaService } from '../../common/prisma.service';
import { SettingsService } from '../../common/settings.service';
import { StorageService } from '../../infra/storage.service';
import { NotificationService, defaultChannelEnabled } from '../../infra/notifications.service';
import { AnalyticsService } from '../../infra/analytics.service';
import { RateLimitService } from '../../common/rate-limit.service';
import type { AuthContext } from '../../common/auth.types';
import { randomToken, sha256 } from '../../common/crypto';
import { config } from '../../config';
import { M } from '../../i18n/messages';

@Injectable()
export class ProfilesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: SettingsService,
    private readonly storage: StorageService,
    private readonly notify: NotificationService,
    private readonly analytics: AnalyticsService,
    private readonly rl: RateLimitService,
  ) {}

  private async assertPillars(ids: string[]) {
    if (!ids.length) return;
    const n = await this.prisma.pillar.count({ where: { id: { in: ids }, archivedAt: null } });
    if (n !== new Set(ids).size) throw new BadRequestException({ title: M.profile.pillarsUnknown, errors: [{ field: 'pillarIds', message: M.profile.pillarsUnknown }] });
  }

  private async recompute(userId: string) {
    const p = await this.prisma.memberProfile.findUniqueOrThrow({ where: { userId } });
    const { score } = profileCompleteness(p as unknown as Record<string, unknown>);
    if (score !== p.completeness) await this.prisma.memberProfile.update({ where: { userId }, data: { completeness: score } });
    return score;
  }

  async get(auth: AuthContext) {
    const p = await this.prisma.memberProfile.findUniqueOrThrow({ where: { userId: auth.userId } });
    const { score, missing } = profileCompleteness(p as unknown as Record<string, unknown>);
    const pending = await this.prisma.verificationRequest.findFirst({ where: { userId: auth.userId }, orderBy: { createdAt: 'desc' } });
    const wa = await this.notify.whatsappConsent(auth.userId);
    return {
      ...p,
      photoUrl: p.photoKey ? await this.storage.signedUrl(p.photoKey, 3600) : null,
      completeness: score,
      missing,
      verification: pending ? { kind: pending.kind, status: pending.status, reason: pending.reason, createdAt: pending.createdAt } : null,
      whatsapp: { optedIn: wa.granted },
    };
  }

  async update(auth: AuthContext, input: z.infer<typeof profileSchema>) {
    await this.assertPillars(input.pillarIds);
    await this.prisma.memberProfile.update({
      where: { userId: auth.userId },
      data: { ...input, linkedinUrl: input.linkedinUrl || null },
    });
    await this.recompute(auth.userId);
    return this.get(auth);
  }

  async onboard(auth: AuthContext, input: z.infer<typeof onboardingSchema>) {
    await this.assertPillars(input.pillarIds);
    const { whatsappOptIn, whatsappPhone, ...rest } = input;
    let phone: string | null = null;
    if (whatsappOptIn) {
      phone = whatsappPhone ? normaliseRwPhone(whatsappPhone) : null;
      if (!phone) throw new BadRequestException({ title: M.profile.whatsappPhoneNeeded, errors: [{ field: 'whatsappPhone', message: M.profile.whatsappPhoneNeeded }] });
    }
    const first = !auth.onboarded;
    await this.prisma.memberProfile.update({
      where: { userId: auth.userId },
      data: { ...rest, onboardingCompletedAt: new Date(), cocAcceptedAt: new Date() },
    });
    if (whatsappOptIn || !first) await this.setWhatsapp(auth, whatsappOptIn, phone, 'onboarding');
    await this.recompute(auth.userId);
    if (first) {
      await this.analytics.track('onboarding_completed', auth.userId, { pillars: input.pillarIds.length, whatsapp: whatsappOptIn });
      await this.notify.notify(auth.userId, { category: 'account', type: 'welcome', title: M.profile.welcomeTitle, body: M.profile.welcomeBody, link: '/home', email: false });
    }
    return { ok: true };
  }

  async setWhatsapp(auth: AuthContext, granted: boolean, phoneInput: string | null, source: string) {
    const phone = phoneInput ? normaliseRwPhone(phoneInput) : null;
    if (granted && !phone) throw new BadRequestException({ title: M.profile.whatsappPhoneNeeded });
    await this.prisma.channelConsent.create({
      data: { userId: auth.userId, channel: 'whatsapp', granted, address: granted ? phone : null, wordingVersion: await this.settings.get('privacy.wordingVersion'), source },
    });
    await this.analytics.track(granted ? 'whatsapp_opt_in' : 'whatsapp_opt_out', auth.userId, { source });
    return { optedIn: granted };
  }

  async updatePrivacy(auth: AuthContext, input: z.infer<typeof privacySchema>) {
    await this.prisma.memberProfile.update({ where: { userId: auth.userId }, data: input });
    await this.prisma.consentRecord.create({
      data: { userId: auth.userId, purpose: 'directory_listing', version: await this.settings.get('privacy.wordingVersion'), granted: input.directoryVisible },
    });
    return { ok: true };
  }

  async uploadPhoto(auth: AuthContext, file?: Express.Multer.File) {
    if (!file) throw new BadRequestException({ title: M.profile.fileMissing });
    const err = this.storage.validate('photo', file.mimetype, file.buffer);
    if (err) throw new BadRequestException({ title: err });
    const p = await this.prisma.memberProfile.findUniqueOrThrow({ where: { userId: auth.userId } });
    const key = await this.storage.put('photo', auth.userId, file.mimetype, file.buffer, file.mimetype.split('/')[1]);
    await this.prisma.memberProfile.update({ where: { userId: auth.userId }, data: { photoKey: key } });
    if (p.photoKey) await this.storage.remove(p.photoKey);
    await this.recompute(auth.userId);
    return { photoUrl: await this.storage.signedUrl(key, 3600) };
  }

  async removePhoto(auth: AuthContext) {
    const p = await this.prisma.memberProfile.findUniqueOrThrow({ where: { userId: auth.userId } });
    if (p.photoKey) await this.storage.remove(p.photoKey);
    await this.prisma.memberProfile.update({ where: { userId: auth.userId }, data: { photoKey: null } });
    await this.recompute(auth.userId);
    return { ok: true };
  }

  async preferences(auth: AuthContext) {
    const rows = await this.prisma.notificationPreference.findMany({ where: { userId: auth.userId } });
    const map = new Map(rows.map((r) => [`${r.category}:${r.channel}`, r.enabled]));
    const wa = await this.notify.whatsappConsent(auth.userId);
    return {
      whatsappOptedIn: wa.granted,
      phoneVerified: auth.phoneVerified,
      items: NOTIFICATION_CATEGORIES.flatMap((category) =>
        CHANNELS.map((channel) => ({
          category,
          channel,
          enabled: map.get(`${category}:${channel}`) ?? defaultChannelEnabled(category, channel),
          locked: TRANSACTIONAL_CATEGORIES.includes(category) && (channel === 'in_app' || channel === 'email'),
        })),
      ),
    };
  }

  async setPreferences(auth: AuthContext, input: z.infer<typeof preferencesSchema>) {
    for (const i of input.items) {
      if (TRANSACTIONAL_CATEGORIES.includes(i.category) && (i.channel === 'in_app' || i.channel === 'email') && !i.enabled) {
        throw new BadRequestException({ title: M.profile.transactionalLocked });
      }
    }
    await this.prisma.$transaction(
      input.items.map((i) =>
        this.prisma.notificationPreference.upsert({
          where: { userId_category_channel: { userId: auth.userId, category: i.category, channel: i.channel } },
          create: { userId: auth.userId, category: i.category, channel: i.channel, enabled: i.enabled },
          update: { enabled: i.enabled },
        }),
      ),
    );
    return this.preferences(auth);
  }

  async requestVerification(auth: AuthContext, kind: 'student_proof' | 'professional_claim', note: string | undefined, file?: Express.Multer.File) {
    const open = await this.prisma.verificationRequest.findFirst({ where: { userId: auth.userId, status: 'pending' } });
    if (open) throw new ConflictException({ title: M.profile.verificationPending });
    let fileKey: string | null = null;
    if (file) {
      const err = this.storage.validate('verification', file.mimetype, file.buffer);
      if (err) throw new BadRequestException({ title: err });
      fileKey = await this.storage.put('verification', auth.userId, file.mimetype, file.buffer, file.mimetype === 'application/pdf' ? 'pdf' : file.mimetype.split('/')[1]);
    } else if (kind === 'student_proof') throw new BadRequestException({ title: M.profile.fileMissing });
    return this.prisma.verificationRequest.create({ data: { userId: auth.userId, kind, fileKey, note: note?.slice(0, 1000) } });
  }

  async startInstitutionEmail(auth: AuthContext, email: string) {
    await this.rl.enforce(`inst:${auth.userId}`, 5, 3600);
    const domain = email.split('@')[1]?.toLowerCase();
    const inst = domain ? await this.prisma.institutionDomain.findFirst({ where: { domain, active: true } }) : null;
    if (!inst) throw new BadRequestException({ title: M.profile.institutionUnknown, code: 'institution_unknown' });
    const token = randomToken(32);
    await this.prisma.oneTimeToken.create({
      data: { kind: 'institution_verify', tokenHash: sha256(token), userId: auth.userId, meta: { email, institution: inst.institutionName }, expiresAt: new Date(Date.now() + 24 * 3600_000) },
    });
    await this.notify.emailAddress(email, M.profile.institutionSubject, M.profile.institutionBody(`${config().APP_URL}/me/verify-student?token=${token}`), 'institution_verify');
    return { status: 'check_email', institution: inst.institutionName };
  }

  async confirmInstitutionEmail(auth: AuthContext, token: string) {
    const t = await this.prisma.oneTimeToken.findUnique({ where: { tokenHash: sha256(token) } });
    if (!t || t.kind !== 'institution_verify' || t.usedAt || t.expiresAt < new Date() || t.userId !== auth.userId) throw new NotFoundException({ title: M.auth.linkExpired });
    const until = new Date();
    until.setUTCFullYear(until.getUTCFullYear() + 1);
    await this.prisma.$transaction([
      this.prisma.oneTimeToken.update({ where: { id: t.id }, data: { usedAt: new Date() } }),
      this.prisma.memberProfile.update({ where: { userId: auth.userId }, data: { studentVerifiedUntil: until, careerStage: 'student' } }),
      this.prisma.verificationRequest.create({ data: { userId: auth.userId, kind: 'institution_email', status: 'approved', decidedAt: new Date(), note: (t.meta as { institution?: string })?.institution } }),
    ]);
    return { ok: true, studentVerifiedUntil: until };
  }

  async applyMentor(auth: AuthContext, topics: string[], monthlyCap: number) {
    const p = await this.prisma.memberProfile.findUniqueOrThrow({ where: { userId: auth.userId } });
    if (p.completeness < 70) throw new BadRequestException({ title: M.profile.mentorNeedsProfile });
    await this.prisma.memberProfile.update({ where: { userId: auth.userId }, data: { mentorStatus: 'applied', mentorTopics: topics, mentorMonthlyCap: monthlyCap } });
    return { mentorStatus: 'applied' };
  }

  pillars() {
    return this.prisma.pillar.findMany({ where: { archivedAt: null }, orderBy: [{ kind: 'asc' }, { order: 'asc' }] });
  }
}
