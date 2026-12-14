import { Controller, ForbiddenException, Get, Injectable, Module, Param, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import { z } from 'zod';
import { PrismaService } from '../../common/prisma.service';
import { SettingsService } from '../../common/settings.service';
import { AuditService } from '../../common/audit.service';
import { Auth, ClientIp, Perm } from '../../common/decorators';
import { ZodPipe } from '../../common/zod.pipe';
import type { AuthContext } from '../../common/auth.types';

const DAY = 86400_000;
const rangeSchema = z.object({ from: z.string().date().optional(), to: z.string().date().optional(), pillar: z.string().uuid().optional() });

/** CSV with protection against spreadsheet formula injection. */
export function toCsv(rows: Record<string, unknown>[]): string {
  if (!rows.length) return '';
  const keys = Object.keys(rows[0]);
  const cell = (v: unknown) => {
    let s = v == null ? '' : v instanceof Date ? v.toISOString() : typeof v === 'object' ? JSON.stringify(v) : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [keys.join(','), ...rows.map((r) => keys.map((k) => cell(r[k])).join(','))].join('\n');
}

const pct = (a: number, b: number) => (b ? Math.round((a / b) * 1000) / 10 : 0);

/** KPI overview against the MVP metric targets, finance, pillar health and exports (RPT-S01 to RPT-S06). */
@Injectable()
export class ReportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: SettingsService,
  ) {}

  private range(q: z.infer<typeof rangeSchema>) {
    const to = q.to ? new Date(new Date(q.to).getTime() + DAY) : new Date();
    const from = q.from ? new Date(q.from) : new Date(to.getTime() - 30 * DAY);
    return { from, to };
  }

  async metrics(q: z.infer<typeof rangeSchema>) {
    const { from, to } = this.range(q);
    const targets = await this.settings.get('metrics.targets');
    const [signups, activated, activeUsers, totalUsers, paidStarts, oppsPublished, reviewHours, regs, attended, circleRows, waOptIns, orgs] = await Promise.all([
      this.prisma.user.count({ where: { createdAt: { gte: from, lt: to } } }),
      // Activation: verified, onboarded and saved, registered or opened something within 14 days of signing up.
      this.prisma.$queryRaw<{ n: bigint }[]>`
        select count(*) as n from "user" u join member_profile p on p."userId" = u.id
        where u."createdAt" >= ${from} and u."createdAt" < ${to} and u."emailVerifiedAt" is not null and p."onboardingCompletedAt" is not null
          and exists (select 1 from analytics_event a where a."userId" = u.id and a.name in ('opportunity_saved','event_registered','resource_open','intro_requested','circle_join') and a."createdAt" <= u."createdAt" + interval '14 days')`.then((r) => Number(r[0]?.n ?? 0)),
      this.prisma.$queryRaw<{ n: bigint }[]>`select count(distinct "userId") as n from analytics_event where "userId" is not null and "createdAt" >= ${new Date(to.getTime() - 30 * DAY)} and "createdAt" < ${to}`.then((r) => Number(r[0]?.n ?? 0)),
      this.prisma.user.count({ where: { status: 'active', emailVerifiedAt: { not: null }, createdAt: { lt: to } } }),
      this.prisma.payment.count({ where: { purpose: 'membership', status: { in: ['successful', 'partially_refunded'] }, paidAt: { gte: from, lt: to } } }),
      this.prisma.opportunity.count({ where: { publishedAt: { gte: from, lt: to } } }),
      this.prisma.$queryRaw<{ h: number | null }[]>`select percentile_cont(0.5) within group (order by extract(epoch from ("verifiedAt" - "createdAt")) / 3600) as h from opportunity where "verifiedAt" >= ${from} and "verifiedAt" < ${to}`.then((r) => (r[0]?.h == null ? null : Math.round(Number(r[0].h) * 10) / 10)),
      this.prisma.eventRegistration.count({ where: { event: { startsAt: { gte: from, lt: to } }, status: { in: ['registered', 'attended', 'no_show'] } } }),
      this.prisma.eventRegistration.count({ where: { event: { startsAt: { gte: from, lt: to } }, status: 'attended' } }),
      this.prisma.circleMembership.groupBy({ by: ['status'], where: { circle: { closedAt: { gte: from, lt: to } } }, _count: true }),
      this.prisma.$queryRaw<{ n: bigint }[]>`select count(*) as n from (select distinct on ("userId") "userId", granted from channel_consent where channel = 'whatsapp' order by "userId", "createdAt" desc) c where c.granted`.then((r) => Number(r[0]?.n ?? 0)),
      this.prisma.organisation.count({ where: { status: { in: ['active', 'renewal'] } } }),
    ]);
    const freeExplorers = await this.prisma.user.count({ where: { createdAt: { gte: from, lt: to } } });
    const circleDone = circleRows.find((r) => r.status === 'completed')?._count ?? 0;
    const circleTotal = circleRows.filter((r) => ['completed', 'incomplete'].includes(r.status)).reduce((a, r) => a + r._count, 0);
    const days = Math.max(1, (to.getTime() - from.getTime()) / DAY);
    const m = {
      activationRatePct: pct(activated, signups),
      freeToPaidPct: pct(paidStarts, freeExplorers),
      monthlyActivePct: pct(activeUsers, totalUsers),
      opportunitiesPerMonth: Math.round((oppsPublished / days) * 30),
      medianReviewHours: reviewHours,
      attendanceRatePct: pct(attended, regs),
      circleCompletionPct: pct(circleDone, circleTotal),
      whatsappOptInPct: pct(waOptIns, totalUsers),
      organisationsEngaged: orgs,
    };
    return {
      from,
      to,
      raw: { signups, activated, activeUsers, totalUsers, paidStarts, oppsPublished, regs, attended, circleDone, circleTotal, waOptIns },
      metrics: Object.entries(m).map(([key, value]) => {
        const target = (targets as Record<string, number>)[key];
        const lowerIsBetter = key === 'medianReviewHours';
        return { key, value, target, onTrack: value == null ? null : lowerIsBetter ? value <= target : value >= target };
      }),
    };
  }

  async finance(q: z.infer<typeof rangeSchema>) {
    const { from, to } = this.range(q);
    const byMonth = await this.prisma.$queryRaw<{ month: string; purpose: string; method: string; n: bigint; total: bigint; refunded: bigint }[]>`
      select to_char(date_trunc('month', "paidAt" at time zone 'Africa/Kigali'), 'YYYY-MM') as month, purpose, method, count(*) as n, sum("amountRwf") as total, sum("refundedAmountRwf") as refunded
      from payment where status in ('successful','refunded','partially_refunded') and "paidAt" >= ${from} and "paidAt" < ${to}
      group by 1, 2, 3 order by 1, 2, 3`;
    const costs = await this.prisma.outboundMessage.groupBy({ by: ['channel'], where: { status: 'sent', sentAt: { gte: from, lt: to } }, _sum: { costRwf: true }, _count: true });
    const renewals = await this.prisma.$queryRaw<{ cohort: string; due: bigint; renewed: bigint }[]>`
      select to_char(date_trunc('month', m."endAt"), 'YYYY-MM') as cohort, count(*) as due,
        count(*) filter (where exists (select 1 from membership n where n."userId" = m."userId" and n.id <> m.id and n."startAt" >= m."endAt" - interval '31 days' and n.source = 'payment')) as renewed
      from membership m where m.source = 'payment' and m."endAt" >= ${from} and m."endAt" < ${to} group by 1 order by 1`;
    return {
      byMonth: byMonth.map((r) => ({ ...r, n: Number(r.n), total: Number(r.total), refunded: Number(r.refunded) })),
      messageCosts: costs.map((c) => ({ channel: c.channel, count: c._count, costRwf: c._sum.costRwf ?? 0 })),
      renewalCohorts: renewals.map((r) => ({ cohort: r.cohort, due: Number(r.due), renewed: Number(r.renewed), ratePct: pct(Number(r.renewed), Number(r.due)) })),
    };
  }

  async pillarHealth(q: z.infer<typeof rangeSchema>, onlyPillars?: string[]) {
    const { from, to } = this.range(q);
    const pillars = await this.prisma.pillar.findMany({ where: { archivedAt: null, ...(onlyPillars ? { id: { in: onlyPillars } } : {}) }, orderBy: { order: 'asc' } });
    return Promise.all(
      pillars.map(async (p) => {
        const [members, events, attended, circles, opps] = await Promise.all([
          this.prisma.memberProfile.count({ where: { pillarIds: { has: p.id }, user: { status: 'active' } } }),
          this.prisma.event.count({ where: { pillarIds: { has: p.id }, startsAt: { gte: from, lt: to }, status: { in: ['published', 'completed'] } } }),
          this.prisma.eventRegistration.count({ where: { status: 'attended', event: { pillarIds: { has: p.id }, startsAt: { gte: from, lt: to } } } }),
          this.prisma.circle.count({ where: { pillarId: p.id, status: { in: ['open', 'running'] } } }),
          this.prisma.opportunity.count({ where: { pillarIds: { has: p.id }, publishedAt: { gte: from, lt: to } } }),
        ]);
        return { pillar: { id: p.id, name: p.name, colour: p.colour }, members, events, attended, circlesRunning: circles, opportunitiesPublished: opps };
      }),
    );
  }

  /** Members whose membership ends within 30 days and who have not been active in 30 days. */
  async atRisk() {
    const now = new Date();
    const ending = await this.prisma.membership.findMany({ where: { status: 'active', source: 'payment', endAt: { gt: now, lte: new Date(now.getTime() + 30 * DAY) } }, include: { user: { select: { email: true, profile: { select: { firstName: true, lastName: true } } } } } });
    const out = [];
    for (const m of ending) {
      const active = await this.prisma.analyticsEvent.count({ where: { userId: m.userId, createdAt: { gte: new Date(now.getTime() - 30 * DAY) } } });
      if (!active) out.push({ userId: m.userId, name: `${m.user.profile?.firstName} ${m.user.profile?.lastName}`, email: m.user.email, endAt: m.endAt });
    }
    return out;
  }

  async exportRows(kind: string): Promise<Record<string, unknown>[]> {
    if (kind === 'members') {
      const users = await this.prisma.user.findMany({ where: { status: { not: 'deleted' } }, include: { profile: true }, orderBy: { createdAt: 'asc' } });
      return users.map((u) => ({ id: u.id, email: u.email, firstName: u.profile?.firstName, lastName: u.profile?.lastName, country: u.profile?.country, careerStage: u.profile?.careerStage, status: u.status, createdAt: u.createdAt, onboarded: !!u.profile?.onboardingCompletedAt }));
    }
    if (kind === 'payments') {
      const ps = await this.prisma.payment.findMany({ orderBy: { createdAt: 'asc' }, include: { receipt: { select: { number: true } }, user: { select: { email: true } } } });
      return ps.map((p) => ({ id: p.id, receipt: p.receipt?.number, email: p.user?.email, purpose: p.purpose, method: p.method, status: p.status, amountRwf: p.amountRwf, refundedRwf: p.refundedAmountRwf, providerRef: p.providerRef, createdAt: p.createdAt, paidAt: p.paidAt }));
    }
    if (kind === 'registrations') {
      const rs = await this.prisma.eventRegistration.findMany({ include: { event: { select: { title: true, startsAt: true } }, user: { select: { email: true } } }, orderBy: { createdAt: 'asc' } });
      return rs.map((r) => ({ event: r.event.title, startsAt: r.event.startsAt, email: r.user.email, status: r.status, checkedInAt: r.checkedInAt, feedbackRating: r.feedbackRating }));
    }
    if (kind === 'opportunities') {
      const os = await this.prisma.opportunity.findMany({ orderBy: { createdAt: 'asc' }, include: { outcomes: true } });
      return os.map((o) => ({ id: o.id, title: o.title, organisation: o.organisationName, type: o.type, status: o.status, trustLevel: o.sourceTrustLevel, submittedVia: o.submittedVia, createdAt: o.createdAt, publishedAt: o.publishedAt, deadline: o.deadline, applied: o.outcomes.filter((x) => x.outcome !== 'not_selected').length, won: o.outcomes.filter((x) => x.outcome === 'won').length }));
    }
    return [];
  }
}

@Controller('admin/reports')
export class ReportsController {
  constructor(
    private readonly reports: ReportsService,
    private readonly audit: AuditService,
  ) {}

  @Perm('reports.read')
  @Get('metrics')
  metrics(@Query(new ZodPipe(rangeSchema)) q: z.infer<typeof rangeSchema>) {
    return this.reports.metrics(q);
  }

  @Perm('reports.financial')
  @Get('finance')
  finance(@Query(new ZodPipe(rangeSchema)) q: z.infer<typeof rangeSchema>) {
    return this.reports.finance(q);
  }

  @Perm('reports.read')
  @Get('pillars')
  pillars(@Auth() auth: AuthContext, @Query(new ZodPipe(rangeSchema)) q: z.infer<typeof rangeSchema>) {
    const isAdmin = auth.permissions.has('members.read');
    const scoped = auth.roles.filter((r) => r.role === 'pillar_lead').map((r) => r.scopeId!);
    return this.reports.pillarHealth(q, isAdmin ? undefined : scoped);
  }

  @Perm('members.read')
  @Get('at-risk')
  atRisk() {
    return this.reports.atRisk();
  }

  @Perm('reports.read')
  @Get('export/:kind')
  async export(@Auth() auth: AuthContext, @Param('kind') kind: string, @Res() res: Response, @ClientIp() ip?: string) {
    const need = kind === 'payments' ? 'reports.financial' : kind === 'members' ? 'members.export' : 'reports.read';
    if (!auth.permissions.has(need as never)) throw new ForbiddenException();
    const rows = await this.reports.exportRows(kind);
    await this.audit.log({ actorId: auth.userId, action: 'export', entity: kind, after: { rows: rows.length }, ip });
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${kind}-${new Date().toISOString().slice(0, 10)}.csv"`);
    res.send('﻿' + toCsv(rows));
  }
}

@Module({ controllers: [ReportsController], providers: [ReportsService] })
export class ReportsModule {}
