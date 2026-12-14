import { BadRequestException, Body, ConflictException, Controller, Delete, ForbiddenException, Get, HttpCode, Injectable, Module, NotFoundException, Param, ParseUUIDPipe, Post, Put } from '@nestjs/common';
import type { Circle } from '@prisma/client';
import { z } from 'zod';
import { circleSchema, slugify } from '@agi/shared';
import { PrismaService } from '../../common/prisma.service';
import { AuditService } from '../../common/audit.service';
import { NotificationService } from '../../infra/notifications.service';
import { AnalyticsService } from '../../infra/analytics.service';
import { RecognitionService } from '../recognition/recognition.service';
import { RecognitionModule } from '../recognition/recognition.module';
import { Auth, ClientIp, Entitled, MaybeAuth, OptionalAuth } from '../../common/decorators';
import { ZodPipe } from '../../common/zod.pipe';
import type { AuthContext } from '../../common/auth.types';
import { randomToken } from '../../common/crypto';
import { M } from '../../i18n/messages';

const joinSchema = z.object({ motivation: z.string().trim().max(600).optional() });
const decideSchema = z.object({ userId: z.string().uuid(), decision: z.enum(['approve', 'decline']) });
const ACTIVE = ['active', 'completed'];

/** Learning Circles of 8 to 15 members with a lead, attendance and completion (CIR-S01 to CIR-S05). */
@Injectable()
export class CirclesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly notify: NotificationService,
    private readonly analytics: AnalyticsService,
    private readonly rec: RecognitionService,
  ) {}

  canManage(auth: AuthContext, circle: Pick<Circle, 'id' | 'leadUserId'>) {
    return (auth.permissions.has('circles.manage') && auth.mfaVerified) || circle.leadUserId === auth.userId || auth.roles.some((r) => r.role === 'circle_lead' && r.scopeId === circle.id);
  }

  private async seats(circleId: string) {
    return this.prisma.circleMembership.count({ where: { circleId, status: { in: ACTIVE } } });
  }

  async list(auth?: AuthContext) {
    const items = await this.prisma.circle.findMany({ where: { status: { in: ['open', 'running'] } }, orderBy: { startsOn: 'asc' } });
    const mine = auth ? await this.prisma.circleMembership.findMany({ where: { userId: auth.userId } }) : [];
    return Promise.all(
      items.map(async (c) => ({
        id: c.id,
        slug: c.slug,
        title: c.title,
        topic: c.topic,
        pillarId: c.pillarId,
        status: c.status,
        joinMode: c.joinMode,
        startsOn: c.startsOn,
        endsOn: c.endsOn,
        schedule: c.schedule,
        capacity: c.capacity,
        seatsLeft: Math.max(0, c.capacity - (await this.seats(c.id))),
        myStatus: mine.find((m) => m.circleId === c.id)?.status ?? null,
      })),
    );
  }

  async detail(auth: AuthContext | undefined, slug: string) {
    const c = await this.prisma.circle.findUnique({ where: { slug } });
    if (!c || c.status === 'draft') throw new NotFoundException({ title: M.circles.notFound });
    const mine = auth ? await this.prisma.circleMembership.findUnique({ where: { circleId_userId: { circleId: c.id, userId: auth.userId } } }) : null;
    const lead = c.leadUserId ? await this.prisma.memberProfile.findUnique({ where: { userId: c.leadUserId } }) : null;
    const sessions = await this.prisma.event.findMany({ where: { circleId: c.id, status: { not: 'draft' } }, orderBy: { startsAt: 'asc' }, select: { id: true, slug: true, title: true, startsAt: true } });
    const inCircle = mine && ACTIVE.includes(mine.status);
    return {
      ...c,
      whatsappLink: inCircle ? c.whatsappLink : null,
      seatsLeft: Math.max(0, c.capacity - (await this.seats(c.id))),
      lead: lead ? { name: `${lead.firstName} ${lead.lastName}`, headline: lead.headline } : null,
      sessions,
      myStatus: mine?.status ?? null,
      canManage: auth ? this.canManage(auth, c) : false,
    };
  }

  async join(auth: AuthContext, circleId: string, motivation?: string) {
    const c = await this.prisma.circle.findUnique({ where: { id: circleId } });
    if (!c || c.status !== 'open') throw new BadRequestException({ title: M.circles.notOpen });
    const ex = await this.prisma.circleMembership.findUnique({ where: { circleId_userId: { circleId, userId: auth.userId } } });
    if (ex && !['left', 'declined'].includes(ex.status)) throw new ConflictException({ title: M.circles.already });
    let status = 'applied';
    if (c.joinMode === 'open') status = (await this.seats(circleId)) < c.capacity ? 'active' : 'waitlisted';
    const m = ex
      ? await this.prisma.circleMembership.update({ where: { id: ex.id }, data: { status, motivation } })
      : await this.prisma.circleMembership.create({ data: { circleId, userId: auth.userId, status, motivation } });
    const title = status === 'active' ? M.circles.joinedTitle(c.title) : status === 'applied' ? M.circles.appliedTitle(c.title) : M.circles.waitlistedTitle(c.title);
    await this.notify.notify(auth.userId, { category: 'circles', type: `circle_${status}`, title, body: status === 'active' ? M.circles.joinedBody : M.circles.appliedBody, link: `/circles/${c.slug}` });
    await this.analytics.track('circle_join', auth.userId, { circleId, status });
    return m;
  }

  async leave(auth: AuthContext, circleId: string) {
    await this.prisma.circleMembership.updateMany({ where: { circleId, userId: auth.userId, status: { in: ['active', 'applied', 'waitlisted'] } }, data: { status: 'left' } });
    return { ok: true };
  }

  async members(auth: AuthContext, circleId: string) {
    const c = await this.prisma.circle.findUniqueOrThrow({ where: { id: circleId } });
    if (!this.canManage(auth, c)) throw new ForbiddenException({ title: M.circles.notLead });
    const rows = await this.prisma.circleMembership.findMany({ where: { circleId }, include: { user: { select: { email: true, profile: { select: { firstName: true, lastName: true, headline: true } } } } } });
    const sessions = await this.prisma.event.findMany({ where: { circleId, status: { in: ['published', 'completed'] }, startsAt: { lt: new Date() } }, select: { id: true } });
    const attendance = await this.prisma.eventRegistration.groupBy({ by: ['userId'], where: { eventId: { in: sessions.map((s) => s.id) }, status: 'attended' }, _count: true });
    const att = new Map(attendance.map((a) => [a.userId, a._count]));
    const priority = await Promise.all(rows.map(async (r) => ({ id: r.userId, p: await this.hasPriority(r.userId) })));
    return rows
      .map((r) => ({ ...r, sessionsHeld: sessions.length, sessionsAttended: att.get(r.userId) ?? 0, priority: priority.find((p) => p.id === r.userId)?.p ?? false }))
      .sort((a, b) => Number(b.priority) - Number(a.priority) || a.createdAt.getTime() - b.createdAt.getTime());
  }

  private async hasPriority(userId: string) {
    const now = new Date();
    const ms = await this.prisma.membership.findMany({ where: { userId, status: 'active', startAt: { lte: now }, OR: [{ endAt: null }, { endAt: { gt: now } }] } });
    const tiers = await this.prisma.membershipTier.findMany({ where: { id: { in: ms.map((m) => m.tierId) } } });
    return tiers.some((t) => t.entitlements.includes('circles.priority'));
  }

  async decide(auth: AuthContext, circleId: string, userId: string, approve: boolean) {
    const c = await this.prisma.circle.findUniqueOrThrow({ where: { id: circleId } });
    if (!this.canManage(auth, c)) throw new ForbiddenException({ title: M.circles.notLead });
    if (approve && (await this.seats(circleId)) >= c.capacity) throw new BadRequestException({ title: M.circles.notOpen });
    await this.prisma.circleMembership.update({ where: { circleId_userId: { circleId, userId } }, data: { status: approve ? 'active' : 'declined', decidedBy: auth.userId, decidedAt: new Date() } });
    await this.notify.notify(userId, { category: 'circles', type: approve ? 'circle_approved' : 'circle_declined', title: approve ? M.circles.approvedTitle(c.title) : M.circles.declinedTitle(c.title), body: approve ? M.circles.approvedBody : M.circles.declinedBody, link: `/circles/${c.slug}` });
    return { ok: true };
  }

  async upsert(auth: AuthContext, id: string | null, input: z.infer<typeof circleSchema>, ip?: string) {
    if (!(auth.permissions.has('circles.manage') && auth.mfaVerified)) throw new ForbiddenException({ title: M.circles.notLead });
    if (input.endsOn <= input.startsOn) throw new BadRequestException({ title: M.circles.datesInvalid });
    const data = { ...input, startsOn: new Date(input.startsOn), endsOn: new Date(input.endsOn), whatsappLink: input.whatsappLink || null };
    const c = id
      ? await this.prisma.circle.update({ where: { id }, data })
      : await this.prisma.circle.create({ data: { ...data, slug: `${slugify(input.title).slice(0, 60)}-${randomToken(3).toLowerCase().replace(/[^a-z0-9]/g, 'x')}` } });
    if (c.leadUserId) {
      await this.prisma.userRole.upsert({ where: { userId_role_scopeId: { userId: c.leadUserId, role: 'circle_lead', scopeId: c.id } }, create: { userId: c.leadUserId, role: 'circle_lead', scopeType: 'circle', scopeId: c.id, grantedBy: auth.userId }, update: {} });
    }
    await this.audit.log({ actorId: auth.userId, action: id ? 'circle.update' : 'circle.create', entity: 'circle', entityId: c.id, after: c, ip });
    return c;
  }

  /** Close the Circle: members at or above the attendance threshold complete it (CIR-S05). */
  async close(auth: AuthContext, circleId: string, ip?: string) {
    const c = await this.prisma.circle.findUniqueOrThrow({ where: { id: circleId } });
    if (!this.canManage(auth, c)) throw new ForbiddenException({ title: M.circles.notLead });
    const rows = await this.members(auth, circleId);
    let completed = 0;
    for (const r of rows.filter((x) => x.status === 'active')) {
      const pct = r.sessionsHeld ? (r.sessionsAttended / r.sessionsHeld) * 100 : 0;
      if (pct >= c.completionThresholdPct) {
        const minutes = r.sessionsAttended * c.cpdMinutesPerSession;
        await this.rec.awardCpd(r.userId, minutes, 'circle', c.id, `Circle: ${c.title}`, c.endsOn);
        await this.rec.awardPoints(r.userId, 'circle_completed', 'circle', c.id);
        const cert = await this.rec.issueCertificate(r.userId, 'circle', c.title, { circleId: c.id }, minutes);
        await this.prisma.circleMembership.update({ where: { id: r.id }, data: { status: 'completed', certificateId: cert.id } });
        await this.notify.notify(r.userId, { category: 'circles', type: 'circle_completed', title: M.circles.completedTitle(c.title), body: M.circles.completedBody, link: '/me/certificates', email: false });
        completed++;
      } else await this.prisma.circleMembership.update({ where: { id: r.id }, data: { status: 'incomplete' } });
    }
    await this.prisma.circle.update({ where: { id: circleId }, data: { status: 'closed', closedAt: new Date() } });
    await this.audit.log({ actorId: auth.userId, action: 'circle.close', entity: 'circle', entityId: circleId, after: { completed }, ip });
    return { completed, total: rows.filter((x) => ['active', 'completed', 'incomplete'].includes(x.status)).length };
  }
}

@Controller()
export class CirclesController {
  constructor(
    private readonly circles: CirclesService,
    private readonly prisma: PrismaService,
  ) {}

  @OptionalAuth()
  @Get('circles')
  list(@MaybeAuth() auth?: AuthContext) {
    return this.circles.list(auth);
  }

  @OptionalAuth()
  @Get('circles/:slug')
  detail(@MaybeAuth() auth: AuthContext | undefined, @Param('slug') slug: string) {
    return this.circles.detail(auth, slug);
  }

  @Entitled('circles.join')
  @Post('circles/:id/join')
  join(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(joinSchema)) b: z.infer<typeof joinSchema>) {
    return this.circles.join(auth, id, b.motivation);
  }

  @Delete('circles/:id/membership')
  leave(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string) {
    return this.circles.leave(auth, id);
  }

  @Get('me/circles')
  mine(@Auth() auth: AuthContext) {
    return this.prisma.circleMembership.findMany({ where: { userId: auth.userId }, include: { circle: { select: { id: true, slug: true, title: true, status: true, startsOn: true, endsOn: true } } }, orderBy: { createdAt: 'desc' } });
  }

  @Get('admin/circles')
  async all(@Auth() auth: AuthContext) {
    const staff = auth.permissions.has('circles.manage') && auth.mfaVerified;
    const leadOf = auth.roles.filter((r) => r.role === 'circle_lead').map((r) => r.scopeId!);
    if (!staff && !leadOf.length) throw new ForbiddenException({ title: M.circles.notLead });
    return this.prisma.circle.findMany({ where: staff ? {} : { OR: [{ id: { in: leadOf } }, { leadUserId: auth.userId }] }, orderBy: { startsOn: 'desc' } });
  }

  @Post('admin/circles')
  create(@Auth() auth: AuthContext, @Body(new ZodPipe(circleSchema)) b: z.infer<typeof circleSchema>, @ClientIp() ip?: string) {
    return this.circles.upsert(auth, null, b, ip);
  }

  @Put('admin/circles/:id')
  update(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(circleSchema)) b: z.infer<typeof circleSchema>, @ClientIp() ip?: string) {
    return this.circles.upsert(auth, id, b, ip);
  }

  @Get('admin/circles/:id/members')
  members(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string) {
    return this.circles.members(auth, id);
  }

  @Post('admin/circles/:id/decide')
  @HttpCode(200)
  decide(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(decideSchema)) b: z.infer<typeof decideSchema>) {
    return this.circles.decide(auth, id, b.userId, b.decision === 'approve');
  }

  @Post('admin/circles/:id/close')
  @HttpCode(200)
  close(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @ClientIp() ip?: string) {
    return this.circles.close(auth, id, ip);
  }
}

@Module({ imports: [RecognitionModule], controllers: [CirclesController], providers: [CirclesService] })
export class CirclesModule {}
