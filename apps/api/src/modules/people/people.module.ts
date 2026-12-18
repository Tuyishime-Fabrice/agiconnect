import { BadRequestException, Body, ConflictException, Controller, Delete, ForbiddenException, Get, HttpCode, Injectable, Module, NotFoundException, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { z } from 'zod';
import { introRequestSchema, kigaliMonthKey, reportSchema } from '@agi/shared';
import { PrismaService } from '../../common/prisma.service';
import { SettingsService } from '../../common/settings.service';
import { NotificationService } from '../../infra/notifications.service';
import { AnalyticsService } from '../../infra/analytics.service';
import { StorageService } from '../../infra/storage.service';
import { Auth, Entitled } from '../../common/decorators';
import { ZodPipe } from '../../common/zod.pipe';
import type { AuthContext } from '../../common/auth.types';
import { M } from '../../i18n/messages';

const mentorsSchema = z.object({
  q: z.string().trim().max(80).optional(),
  pillar: z.string().uuid().optional(),
});

/** Start of the current calendar month in Kigali (UTC+2), for monthly mentoring limits. */
const kigaliMonthStart = (now = new Date()) => new Date(`${kigaliMonthKey(now)}-01T00:00:00+02:00`);

const searchSchema = z.object({
  q: z.string().trim().max(80).optional(),
  pillar: z.string().uuid().optional(),
  skill: z.string().trim().max(50).optional(),
  country: z.string().trim().max(80).optional(),
  openToIntros: z.enum(['true']).optional(),
  page: z.coerce.number().int().min(1).default(1),
});

/** Member directory, introductions with consent, blocking and reporting (PPL-S01 to PPL-S05, D-10). */
@Injectable()
export class PeopleService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: SettingsService,
    private readonly notify: NotificationService,
    private readonly analytics: AnalyticsService,
    private readonly storage: StorageService,
  ) {}

  private async blockedIds(userId: string) {
    const rows = await this.prisma.userBlock.findMany({ where: { OR: [{ blockerId: userId }, { blockedId: userId }] } });
    return rows.map((r) => (r.blockerId === userId ? r.blockedId : r.blockerId));
  }

  async search(auth: AuthContext, q: z.infer<typeof searchSchema>) {
    const exclude = [auth.userId, ...(await this.blockedIds(auth.userId))];
    const where: Prisma.MemberProfileWhereInput = {
      directoryVisible: true,
      userId: { notIn: exclude },
      user: { status: 'active', emailVerifiedAt: { not: null } },
      ...(q.pillar ? { pillarIds: { has: q.pillar } } : {}),
      ...(q.skill ? { skills: { has: q.skill } } : {}),
      ...(q.country ? { country: { equals: q.country, mode: 'insensitive' } } : {}),
      ...(q.openToIntros ? { openToIntros: true } : {}),
      ...(q.q
        ? { OR: [{ firstName: { contains: q.q, mode: 'insensitive' } }, { lastName: { contains: q.q, mode: 'insensitive' } }, { headline: { contains: q.q, mode: 'insensitive' } }, { jobTitle: { contains: q.q, mode: 'insensitive' } }] }
        : {}),
    };
    const [rows, total] = await Promise.all([
      this.prisma.memberProfile.findMany({ where, orderBy: [{ completeness: 'desc' }, { updatedAt: 'desc' }], take: 20, skip: (q.page - 1) * 20 }),
      this.prisma.memberProfile.count({ where }),
    ]);
    await this.analytics.track('directory_search', auth.userId, { results: total });
    return { items: await Promise.all(rows.map((p) => this.card(p))), total, page: q.page, pageSize: 20 };
  }

  private async card(p: Prisma.MemberProfileGetPayload<object>) {
    return {
      id: p.userId,
      name: `${p.firstName} ${p.lastName}`,
      headline: p.headline,
      jobTitle: p.jobTitle,
      organisation: p.showOrganisation ? p.organisation : null,
      country: p.country,
      city: p.city,
      pillarIds: p.pillarIds,
      skills: p.skills.slice(0, 8),
      openToIntros: p.openToIntros,
      introTopics: p.introTopics,
      mentor: p.mentorStatus === 'approved',
      photoUrl: p.photoKey ? await this.storage.signedUrl(p.photoKey, 3600) : null,
    };
  }

  async profile(auth: AuthContext, id: string) {
    if ((await this.blockedIds(auth.userId)).includes(id)) throw new NotFoundException({ title: M.people.notFound });
    const p = await this.prisma.memberProfile.findUnique({ where: { userId: id }, include: { user: { select: { status: true } } } });
    if (!p || !p.directoryVisible || p.user.status !== 'active') throw new NotFoundException({ title: M.people.notFound });
    const pending = await this.prisma.introductionRequest.findFirst({ where: { requesterId: auth.userId, recipientId: id, status: 'pending' } });
    return { ...(await this.card(p)), bio: p.bio, languages: p.languages, goals: p.goals, education: p.education, mentorTopics: p.mentorStatus === 'approved' ? p.mentorTopics : [], introPending: !!pending };
  }

  /** Mentoring requests a mentor has received this month that are waiting or accepted. */
  private async mentoringThisMonth(mentorIds: string[]) {
    if (!mentorIds.length) return new Map<string, number>();
    const rows = await this.prisma.introductionRequest.groupBy({
      by: ['recipientId'],
      where: { recipientId: { in: mentorIds }, reason: 'mentoring', status: { in: ['pending', 'accepted'] }, createdAt: { gte: kigaliMonthStart() } },
      _count: true,
    });
    return new Map(rows.map((r) => [r.recipientId, r._count]));
  }

  /**
   * Approved mentors who show in the directory, with how many mentoring requests they can still take
   * this month (their own monthly limit). Any signed-in member can see the list.
   */
  async mentors(auth: AuthContext, q: z.infer<typeof mentorsSchema>) {
    const exclude = [auth.userId, ...(await this.blockedIds(auth.userId))];
    const where: Prisma.MemberProfileWhereInput = {
      mentorStatus: 'approved',
      directoryVisible: true,
      userId: { notIn: exclude },
      user: { status: 'active' },
      ...(q.pillar ? { pillarIds: { has: q.pillar } } : {}),
      ...(q.q
        ? { OR: [{ mentorTopics: { has: q.q } }, { firstName: { contains: q.q, mode: 'insensitive' } }, { lastName: { contains: q.q, mode: 'insensitive' } }, { headline: { contains: q.q, mode: 'insensitive' } }, { jobTitle: { contains: q.q, mode: 'insensitive' } }] }
        : {}),
    };
    const rows = await this.prisma.memberProfile.findMany({ where, orderBy: [{ completeness: 'desc' }, { updatedAt: 'desc' }], take: 60 });
    const used = await this.mentoringThisMonth(rows.map((r) => r.userId));
    const pending = await this.prisma.introductionRequest.findMany({ where: { requesterId: auth.userId, reason: 'mentoring', status: 'pending', recipientId: { in: rows.map((r) => r.userId) } }, select: { recipientId: true } });
    const asked = new Set(pending.map((p) => p.recipientId));
    return {
      items: await Promise.all(
        rows.map(async (p) => ({
          ...(await this.card(p)),
          mentorTopics: p.mentorTopics,
          spacesLeft: Math.max(0, p.mentorMonthlyCap - (used.get(p.userId) ?? 0)),
          requested: asked.has(p.userId),
        })),
      ),
      canRequest: auth.entitlements.has('introductions.send'),
    };
  }

  async requestIntro(auth: AuthContext, input: z.infer<typeof introRequestSchema>) {
    if (input.recipientId === auth.userId) throw new BadRequestException({ title: M.people.selfIntro });
    if ((await this.blockedIds(auth.userId)).includes(input.recipientId)) throw new NotFoundException({ title: M.people.notFound });
    const r = await this.prisma.memberProfile.findUnique({ where: { userId: input.recipientId } });
    if (!r || !r.directoryVisible) throw new NotFoundException({ title: M.people.notFound });
    // An approved mentor takes mentoring requests up to their own monthly limit, even with general introductions off.
    const mentoring = input.reason === 'mentoring' && r.mentorStatus === 'approved';
    if (!r.openToIntros && !mentoring) throw new BadRequestException({ title: M.people.notOpen });
    if (mentoring && ((await this.mentoringThisMonth([r.userId])).get(r.userId) ?? 0) >= r.mentorMonthlyCap) {
      throw new BadRequestException({ title: M.people.mentorFull, code: 'mentor_full' });
    }
    const maxPending = await this.settings.get('intros.maxPending');
    const maxMonth = await this.settings.get('intros.maxPerMonth');
    const [dup, pending, month] = await Promise.all([
      this.prisma.introductionRequest.count({ where: { requesterId: auth.userId, recipientId: input.recipientId, status: 'pending' } }),
      this.prisma.introductionRequest.count({ where: { requesterId: auth.userId, status: 'pending' } }),
      this.prisma.introductionRequest.count({ where: { requesterId: auth.userId, createdAt: { gte: new Date(Date.now() - 30 * 86400_000) } } }),
    ]);
    if (dup) throw new ConflictException({ title: M.people.pendingExists });
    if (pending >= maxPending) throw new BadRequestException({ title: M.people.tooManyPending(maxPending), code: 'intro_limit' });
    if (month >= maxMonth) throw new BadRequestException({ title: M.people.tooManyMonth(maxMonth), code: 'intro_limit' });
    const req = await this.prisma.introductionRequest.create({ data: { requesterId: auth.userId, recipientId: input.recipientId, reason: input.reason, note: input.note } });
    const me = await this.prisma.memberProfile.findUniqueOrThrow({ where: { userId: auth.userId } });
    await this.notify.notify(input.recipientId, {
      category: 'introductions',
      type: 'intro_request',
      title: M.people.requestTitle(me.firstName),
      body: M.people.requestBody(M.people.reasons[input.reason] ?? input.reason, input.note),
      link: '/me/introductions',
      whatsapp: { template: 'introduction_request', params: [me.firstName], pricing: 'utility' },
    });
    await this.analytics.track('intro_requested', auth.userId, { reason: input.reason });
    return req;
  }

  async mine(auth: AuthContext) {
    const [sent, received] = await Promise.all([
      this.prisma.introductionRequest.findMany({ where: { requesterId: auth.userId }, orderBy: { createdAt: 'desc' }, take: 50, include: { recipient: { select: { profile: { select: { firstName: true, lastName: true } } } } } }),
      this.prisma.introductionRequest.findMany({ where: { recipientId: auth.userId }, orderBy: { createdAt: 'desc' }, take: 50, include: { requester: { select: { profile: { select: { firstName: true, lastName: true, headline: true } } } } } }),
    ]);
    return {
      sent: sent.map((s) => ({ id: s.id, status: s.status, reason: s.reason, note: s.note, createdAt: s.createdAt, name: `${s.recipient.profile?.firstName} ${s.recipient.profile?.lastName}`, personId: s.recipientId })),
      received: received.map((s) => ({ id: s.id, status: s.status, reason: s.reason, note: s.note, createdAt: s.createdAt, name: `${s.requester.profile?.firstName} ${s.requester.profile?.lastName}`, headline: s.requester.profile?.headline, personId: s.requesterId })),
    };
  }

  async decide(auth: AuthContext, id: string, accept: boolean) {
    const r = await this.prisma.introductionRequest.findUnique({ where: { id } });
    if (!r || r.recipientId !== auth.userId) throw new NotFoundException();
    if (r.status !== 'pending') return r;
    const upd = await this.prisma.introductionRequest.update({ where: { id }, data: { status: accept ? 'accepted' : 'declined', decidedAt: new Date() } });
    if (accept) {
      const me = await this.prisma.user.findUniqueOrThrow({ where: { id: auth.userId }, include: { profile: true } });
      const p = me.profile!;
      const how = p.introContact === 'linkedin' && p.linkedinUrl ? p.linkedinUrl : p.introContact === 'phone' && me.phone && me.phoneVerifiedAt ? `+${me.phone}` : me.email;
      await this.notify.notify(r.requesterId, { category: 'introductions', type: 'intro_accepted', title: M.people.acceptedTitle(p.firstName), body: M.people.acceptedBody(how), link: `/people/${auth.userId}` });
      await this.analytics.track('intro_accepted', auth.userId);
    } else {
      await this.notify.notify(r.requesterId, { category: 'introductions', type: 'intro_declined', title: M.people.declinedTitle, body: M.people.declinedBody, link: '/people', email: false });
    }
    return { ...upd, contactShared: accept };
  }

  async block(auth: AuthContext, id: string) {
    if (id === auth.userId) throw new BadRequestException();
    await this.prisma.userBlock.upsert({ where: { blockerId_blockedId: { blockerId: auth.userId, blockedId: id } }, create: { blockerId: auth.userId, blockedId: id }, update: {} });
    await this.prisma.introductionRequest.updateMany({ where: { OR: [{ requesterId: id, recipientId: auth.userId }, { requesterId: auth.userId, recipientId: id }], status: 'pending' }, data: { status: 'withdrawn' } });
    return { ok: true, message: M.people.blocked };
  }

  async unblock(auth: AuthContext, id: string) {
    await this.prisma.userBlock.deleteMany({ where: { blockerId: auth.userId, blockedId: id } });
    return { ok: true };
  }

  async report(auth: AuthContext, id: string, reason: string, details?: string) {
    await this.prisma.moderationReport.create({ data: { targetType: 'member', targetId: id, reporterId: auth.userId, reason, details } });
    return { ok: true };
  }
}

@Controller()
export class PeopleController {
  constructor(private readonly people: PeopleService) {}

  @Entitled('directory.search')
  @Get('people')
  search(@Auth() auth: AuthContext, @Query(new ZodPipe(searchSchema)) q: z.infer<typeof searchSchema>) {
    return this.people.search(auth, q);
  }

  @Entitled('directory.search')
  @Get('people/:id')
  profile(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string) {
    return this.people.profile(auth, id);
  }

  @Get('mentors')
  mentors(@Auth() auth: AuthContext, @Query(new ZodPipe(mentorsSchema)) q: z.infer<typeof mentorsSchema>) {
    return this.people.mentors(auth, q);
  }

  @Entitled('introductions.send')
  @Post('introductions')
  request(@Auth() auth: AuthContext, @Body(new ZodPipe(introRequestSchema)) b: z.infer<typeof introRequestSchema>) {
    return this.people.requestIntro(auth, b);
  }

  @Get('me/introductions')
  mine(@Auth() auth: AuthContext) {
    return this.people.mine(auth);
  }

  @Post('introductions/:id/accept')
  @HttpCode(200)
  accept(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string) {
    return this.people.decide(auth, id, true);
  }

  @Post('introductions/:id/decline')
  @HttpCode(200)
  decline(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string) {
    return this.people.decide(auth, id, false);
  }

  @Post('people/:id/block')
  @HttpCode(200)
  block(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string) {
    return this.people.block(auth, id);
  }

  @Delete('people/:id/block')
  unblock(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string) {
    return this.people.unblock(auth, id);
  }

  @Post('people/:id/report')
  @HttpCode(200)
  report(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(reportSchema)) b: z.infer<typeof reportSchema>) {
    if (!b.reason) throw new ForbiddenException();
    return this.people.report(auth, id, b.reason, b.details);
  }
}

@Module({ controllers: [PeopleController], providers: [PeopleService] })
export class PeopleModule {}
