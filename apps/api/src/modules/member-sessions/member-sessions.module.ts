import { BadRequestException, Body, Controller, ForbiddenException, Get, Injectable, Module, NotFoundException, Param, ParseUUIDPipe, Post, Put, Query } from '@nestjs/common';
import { z } from 'zod';
import { alertsSchema, kigaliMonthKey, SESSION_COUNTED, SESSION_STATUSES, sessionRequestSchema, sessionUpdateSchema } from '@agi/shared';
import { PrismaService } from '../../common/prisma.service';
import { AuditService } from '../../common/audit.service';
import { RateLimitService } from '../../common/rate-limit.service';
import { NotificationService } from '../../infra/notifications.service';
import { Auth, ClientIp, Perm } from '../../common/decorators';
import { ZodPipe } from '../../common/zod.pipe';
import type { AuthContext } from '../../common/auth.types';
import { fmtWhen } from '../events/events.service';
import { M } from '../../i18n/messages';

/**
 * Member benefits added in Phase 2: one-to-one sessions (application help, interview practice, career
 * guidance) up to the tier's monthly allowance, and early email alerts for chosen fields.
 */
@Injectable()
export class MemberSessionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly rl: RateLimitService,
    private readonly notify: NotificationService,
  ) {}

  private async limitFor(auth: AuthContext) {
    if (!auth.entitlements.has('sessions.book')) return 0;
    const tier = await this.prisma.membershipTier.findUnique({ where: { key: auth.tierKey } });
    return tier?.sessionsPerMonth ?? 0;
  }

  async mine(auth: AuthContext) {
    const monthKey = kigaliMonthKey(new Date());
    const [limit, used, items] = await Promise.all([
      this.limitFor(auth),
      this.prisma.memberSession.count({ where: { userId: auth.userId, monthKey, status: { in: [...SESSION_COUNTED] } } }),
      this.prisma.memberSession.findMany({ where: { userId: auth.userId }, orderBy: { createdAt: 'desc' }, take: 20 }),
    ]);
    return {
      monthKey,
      limit,
      used,
      eligible: auth.entitlements.has('sessions.book'),
      items: items.map((s) => ({ id: s.id, kind: s.kind, topic: s.topic, status: s.status, scheduledAt: s.scheduledAt, meetingUrl: s.status === 'scheduled' ? s.meetingUrl : null, staffNote: s.staffNote, createdAt: s.createdAt })),
    };
  }

  async request(auth: AuthContext, input: z.infer<typeof sessionRequestSchema>) {
    if (!auth.entitlements.has('sessions.book')) throw new ForbiddenException({ title: M.sessions.notIncluded, code: 'not_eligible' });
    await this.rl.enforce(`session-req:${auth.userId}`, 10, 3600);
    const monthKey = kigaliMonthKey(new Date());
    const limit = await this.limitFor(auth);
    const created = await this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`select pg_advisory_xact_lock(hashtext(${'sessions:' + auth.userId}))`;
      const used = await tx.memberSession.count({ where: { userId: auth.userId, monthKey, status: { in: [...SESSION_COUNTED] } } });
      if (used >= limit) throw new BadRequestException({ title: M.sessions.limitReached(limit), code: 'limit_reached' });
      return tx.memberSession.create({ data: { userId: auth.userId, kind: input.kind, topic: input.topic, preferredTimes: input.preferredTimes || null, monthKey } });
    });
    await this.notify.notify(auth.userId, {
      category: 'membership',
      type: 'session_requested',
      title: M.sessions.requestedTitle,
      body: M.sessions.requestedBody,
      link: '/home#sessions',
      dedupeKey: `session:req:${created.id}`,
    });
    return { id: created.id, status: created.status };
  }

  async cancelMine(auth: AuthContext, id: string) {
    const s = await this.prisma.memberSession.findFirst({ where: { id, userId: auth.userId } });
    if (!s) throw new NotFoundException();
    if (!['requested', 'scheduled'].includes(s.status)) return { ok: true };
    await this.prisma.memberSession.update({ where: { id }, data: { status: 'cancelled' } });
    return { ok: true };
  }

  async alerts(auth: AuthContext) {
    const p = await this.prisma.memberProfile.findUnique({ where: { userId: auth.userId } });
    return { alertsEnabled: !!p?.alertsEnabled, alertPillarIds: p?.alertPillarIds ?? [], alertTypes: p?.alertTypes ?? [], early: auth.entitlements.has('alerts.early') };
  }

  async setAlerts(auth: AuthContext, input: z.infer<typeof alertsSchema>) {
    await this.prisma.memberProfile.update({ where: { userId: auth.userId }, data: { alertsEnabled: input.alertsEnabled, alertPillarIds: input.alertPillarIds, alertTypes: input.alertTypes } });
    return this.alerts(auth);
  }

  // Staff

  async list(q: { status?: string; month?: string }) {
    const rows = await this.prisma.memberSession.findMany({
      where: { ...(q.status ? { status: q.status } : {}), ...(q.month ? { monthKey: q.month } : {}) },
      orderBy: [{ createdAt: 'desc' }],
      take: 300,
    });
    const users = await this.prisma.user.findMany({ where: { id: { in: [...new Set(rows.map((r) => r.userId))] } }, select: { id: true, email: true, profile: { select: { firstName: true, lastName: true } } } });
    const byId = new Map(users.map((u) => [u.id, u]));
    return rows.map((r) => {
      const u = byId.get(r.userId);
      return { ...r, memberName: u?.profile ? `${u.profile.firstName} ${u.profile.lastName}` : null, memberEmail: u?.email ?? null };
    });
  }

  async update(actor: AuthContext, id: string, input: z.infer<typeof sessionUpdateSchema>, ip?: string) {
    const before = await this.prisma.memberSession.findUnique({ where: { id } });
    if (!before) throw new NotFoundException();
    const after = await this.prisma.memberSession.update({
      where: { id },
      data: {
        status: input.status,
        scheduledAt: input.scheduledAt ? new Date(input.scheduledAt) : before.scheduledAt,
        meetingUrl: input.meetingUrl === undefined ? before.meetingUrl : input.meetingUrl || null,
        staffNote: input.staffNote === undefined ? before.staffNote : input.staffNote || null,
        handledBy: actor.userId,
        handledAt: new Date(),
      },
    });
    await this.audit.log({
      actorId: actor.userId,
      action: 'member_session.update',
      entity: 'member_session',
      entityId: id,
      before: { status: before.status, scheduledAt: before.scheduledAt },
      after: { status: after.status, scheduledAt: after.scheduledAt, reason: input.reason ?? null },
      ip,
    });
    if (before.status !== after.status || +(before.scheduledAt ?? 0) !== +(after.scheduledAt ?? 0)) {
      const body =
        after.status === 'scheduled'
          ? M.sessions.scheduledBody(fmtWhen(after.scheduledAt!), after.meetingUrl)
          : after.status === 'completed'
            ? M.sessions.completedBody
            : M.sessions.closedBody(input.reason ?? '');
      await this.notify.notify(after.userId, {
        category: 'membership',
        type: `session_${after.status}`,
        title: M.sessions.updateTitle(after.status),
        body,
        link: '/home#sessions',
      });
    }
    return after;
  }
}

const listSchema = z.object({ status: z.enum(SESSION_STATUSES).optional(), month: z.string().regex(/^\d{4}-\d{2}$/).optional() });

@Controller()
export class MemberSessionsController {
  constructor(private readonly svc: MemberSessionsService) {}

  @Get('me/sessions')
  mine(@Auth() auth: AuthContext) {
    return this.svc.mine(auth);
  }

  @Post('me/sessions')
  request(@Auth() auth: AuthContext, @Body(new ZodPipe(sessionRequestSchema)) b: z.infer<typeof sessionRequestSchema>) {
    return this.svc.request(auth, b);
  }

  @Post('me/sessions/:id/cancel')
  cancel(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string) {
    return this.svc.cancelMine(auth, id);
  }

  @Get('me/alerts')
  alerts(@Auth() auth: AuthContext) {
    return this.svc.alerts(auth);
  }

  @Put('me/alerts')
  setAlerts(@Auth() auth: AuthContext, @Body(new ZodPipe(alertsSchema)) b: z.infer<typeof alertsSchema>) {
    return this.svc.setAlerts(auth, b);
  }

  @Perm('members.read')
  @Get('admin/sessions')
  list(@Query(new ZodPipe(listSchema)) q: z.infer<typeof listSchema>) {
    return this.svc.list(q);
  }

  @Perm('members.manage')
  @Put('admin/sessions/:id')
  update(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(sessionUpdateSchema)) b: z.infer<typeof sessionUpdateSchema>, @ClientIp() ip?: string) {
    return this.svc.update(auth, id, b, ip);
  }
}

@Module({ controllers: [MemberSessionsController], providers: [MemberSessionsService] })
export class MemberSessionsModule {}
