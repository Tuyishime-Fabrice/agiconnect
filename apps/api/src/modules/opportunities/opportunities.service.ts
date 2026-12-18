import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, type Opportunity } from '@prisma/client';
import { z } from 'zod';
import {
  findRedFlags,
  DEFAULT_RED_FLAG_RULES,
  opportunityEditSchema,
  opportunitySubmitSchema,
  slugify,
  TRUST_LEVEL_TARGET_HOURS,
  VERIFICATION_CHECKLIST,
  type RedFlagRule,
  type TrustLevel,
} from '@agi/shared';
import { PrismaService } from '../../common/prisma.service';
import { AuditService } from '../../common/audit.service';
import { SettingsService } from '../../common/settings.service';
import { RateLimitService } from '../../common/rate-limit.service';
import { NotificationService } from '../../infra/notifications.service';
import { AnalyticsService } from '../../infra/analytics.service';
import { RecognitionService } from '../recognition/recognition.service';
import { randomToken } from '../../common/crypto';
import { SessionService } from '../../common/session.service';
import type { AuthContext } from '../../common/auth.types';
import { M } from '../../i18n/messages';

const DAY = 86400_000;
const fmtDay = (d: Date) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
/** "south africa" to "South Africa": eligible countries are stored as typed in admin, usually in title case. */
const titleCase = (v: string) => v.trim().toLowerCase().replace(/(^|[\s-])\p{L}/gu, (c) => c.toUpperCase());

export const listSchema = z.object({
  q: z.string().trim().max(120).optional(),
  type: z.string().max(30).optional(),
  pillar: z.string().uuid().optional(),
  level: z.string().max(20).optional(),
  remote: z.enum(['true', 'false']).optional(),
  /** remote, hybrid, or both (remote_or_hybrid); onsite means neither. */
  mode: z.enum(['remote', 'hybrid', 'remote_or_hybrid', 'onsite']).optional(),
  /** Paid or unpaid, as confirmed by the team. */
  pay: z.enum(['paid', 'unpaid']).optional(),
  /** Country where it is based, or a country whose residents can apply. */
  country: z.string().trim().max(60).optional(),
  closingDays: z.coerce.number().int().min(1).max(365).optional(),
  page: z.coerce.number().int().min(1).default(1),
});

function todayUtc() {
  const n = new Date();
  return new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate()));
}

@Injectable()
export class OpportunitiesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly settings: SettingsService,
    private readonly rl: RateLimitService,
    private readonly notify: NotificationService,
    private readonly analytics: AnalyticsService,
    private readonly rec: RecognitionService,
    private readonly sessions: SessionService,
  ) {}

  async rules(): Promise<RedFlagRule[]> {
    const custom = await this.prisma.redFlagRule.findMany({ where: { active: true } });
    return [...DEFAULT_RED_FLAG_RULES, ...custom.map((r) => ({ kind: r.kind as 'keyword', pattern: r.pattern, description: r.description }))];
  }

  private openWhere(): Prisma.OpportunityWhereInput {
    return { status: 'published', OR: [{ rolling: true }, { deadline: null }, { deadline: { gte: todayUtc() } }] };
  }

  async list(auth: AuthContext | undefined, q: z.infer<typeof listSchema>) {
    const where: Prisma.OpportunityWhereInput = {
      AND: [
        this.openWhere(),
        q.type ? { type: q.type } : {},
        q.pillar ? { pillarIds: { has: q.pillar } } : {},
        q.level ? { level: { in: [q.level, 'any'] } } : {},
        q.remote ? { remote: q.remote === 'true' } : {},
        q.mode === 'remote' ? { remote: true } : q.mode === 'hybrid' ? { hybrid: true } : q.mode === 'remote_or_hybrid' ? { OR: [{ remote: true }, { hybrid: true }] } : q.mode === 'onsite' ? { remote: false, hybrid: false } : {},
        q.pay ? { pay: q.pay } : {},
        q.country ? { OR: [{ country: { equals: q.country, mode: 'insensitive' } }, { eligibleCountries: { hasSome: [q.country, titleCase(q.country)] } }] } : {},
        q.closingDays ? { deadline: { lte: new Date(todayUtc().getTime() + q.closingDays * DAY), gte: todayUtc() } } : {},
      ],
    };
    if (q.q) {
      const ids = await this.prisma.$queryRaw<{ id: string }[]>`
        select id from opportunity
        where to_tsvector('english', coalesce("title",'') || ' ' || coalesce("organisationName",'') || ' ' || coalesce("description",'') || ' ' || coalesce("eligibility",''))
              @@ websearch_to_tsquery('english', ${q.q})
           or "title" % ${q.q}
        limit 500`;
      (where.AND as Prisma.OpportunityWhereInput[]).push({ id: { in: ids.map((i) => i.id) } });
    }
    const [items, total] = await Promise.all([
      this.prisma.opportunity.findMany({ where, orderBy: [{ deadline: { sort: 'asc', nulls: 'last' } }, { publishedAt: 'desc' }], take: 20, skip: (q.page - 1) * 20 }),
      this.prisma.opportunity.count({ where }),
    ]);
    const saved = auth ? await this.prisma.savedItem.findMany({ where: { userId: auth.userId, itemType: 'opportunity', itemId: { in: items.map((i) => i.id) } } }) : [];
    if (q.q) await this.analytics.track('opportunity_search', auth?.userId ?? null, { results: total });
    return { items: items.map((o) => ({ ...this.card(o), saved: saved.some((s) => s.itemId === o.id) })), total, page: q.page, pageSize: 20 };
  }

  card(o: Opportunity) {
    return {
      id: o.id,
      slug: o.slug,
      title: o.title,
      organisationName: o.organisationName,
      type: o.type,
      pillarIds: o.pillarIds,
      level: o.level,
      locationText: o.locationText,
      remote: o.remote,
      hybrid: o.hybrid,
      pay: o.pay,
      salaryText: o.salaryText,
      officialUrl: o.officialUrl,
      eligibleCountries: o.eligibleCountries,
      country: o.country,
      deadline: o.deadline,
      rolling: o.rolling,
      verifiedAt: o.verifiedAt,
      sourceTrustLevel: o.sourceTrustLevel,
    };
  }

  /** Countries that appear on open listings of a type, for the country filter (no fixed list to keep up to date). */
  async facets(type?: string) {
    const rows = await this.prisma.opportunity.findMany({ where: { AND: [this.openWhere(), type ? { type } : {}] }, select: { country: true, eligibleCountries: true } });
    const set = new Set<string>();
    for (const r of rows) {
      if (r.country) set.add(r.country);
      for (const c of r.eligibleCountries) set.add(c);
    }
    return { countries: [...set].sort((a, b) => a.localeCompare(b)) };
  }

  async detail(auth: AuthContext | undefined, slug: string) {
    const o = await this.prisma.opportunity.findUnique({ where: { slug } });
    const isOwner = !!auth && o?.submittedBy === auth.userId;
    const isStaff = !!auth?.permissions.has('opportunities.review');
    if (!o || (o.status !== 'published' && o.status !== 'closed' && !isOwner && !isStaff)) throw new NotFoundException({ title: M.opportunities.notFound });
    const saved = auth ? await this.prisma.savedItem.findUnique({ where: { userId_itemType_itemId: { userId: auth.userId, itemType: 'opportunity', itemId: o.id } } }) : null;
    const outcome = auth ? await this.prisma.opportunityOutcome.findUnique({ where: { userId_opportunityId: { userId: auth.userId, opportunityId: o.id } } }) : null;
    await this.analytics.track('opportunity_view', auth?.userId ?? null, { id: o.id });
    const checks = (o.checklist ?? {}) as Record<string, boolean>;
    return {
      ...this.card(o),
      description: o.description,
      eligibility: o.eligibility,
      officialUrl: o.officialUrl,
      contact: o.contact,
      status: o.status,
      closed: o.status === 'closed' || (!!o.deadline && !o.rolling && o.deadline < todayUtc()),
      verification: o.verifiedAt ? VERIFICATION_CHECKLIST.filter((c) => checks[c.key]).map((c) => c.label) : [],
      saved: !!saved,
      remind: !!saved?.remindAt,
      myOutcome: outcome?.outcome ?? null,
    };
  }

  /** Trust level from the source (build prompt Part 2.6): 1 partner or staff, 2 official domain of a known organisation, 3 unknown. */
  private async trustLevel(auth: AuthContext, url: string): Promise<{ level: TrustLevel; via: string; organisationId: string | null }> {
    if (auth.permissions.has('opportunities.review')) return { level: 1, via: 'staff', organisationId: null };
    let host = '';
    try {
      host = new URL(url).hostname.toLowerCase().replace(/^www\./, '');
    } catch {
      /* red flags catch invalid links */
    }
    const contact = await this.prisma.organisationContact.findFirst({ where: { userId: auth.userId, organisation: { status: 'active' } }, include: { organisation: true } });
    if (contact?.organisation && contact.organisation.confirmedDomains.some((d) => host === d || host.endsWith('.' + d))) {
      return { level: 1, via: 'partner', organisationId: contact.organisation.id };
    }
    const known = host ? await this.prisma.organisation.findFirst({ where: { status: { in: ['active', 'renewal'] }, confirmedDomains: { has: host.split('.').slice(-2).join('.') } } }) : null;
    if (known) return { level: 2, via: 'member', organisationId: known.id };
    return { level: 3, via: 'member', organisationId: null };
  }

  async submit(auth: AuthContext, input: z.infer<typeof opportunitySubmitSchema>) {
    if (!(await this.rl.hit(`oppsubmit:${auth.userId}`, 10, 86400))) throw new BadRequestException({ title: M.opportunities.tooMany });
    if (input.deadline && new Date(input.deadline) < todayUtc()) throw new BadRequestException({ title: M.opportunities.deadlinePassed, errors: [{ field: 'deadline', message: M.opportunities.deadlinePassed }] });
    const trust = await this.trustLevel(auth, input.officialUrl);
    const redFlags = findRedFlags(input, await this.rules());
    const slug = `${slugify(input.title).slice(0, 60)}-${randomToken(4).toLowerCase().replace(/[^a-z0-9]/g, 'x')}`;
    const o = await this.prisma.opportunity.create({
      data: {
        ...input,
        slug,
        deadline: input.deadline ? new Date(input.deadline) : null,
        status: 'submitted',
        sourceTrustLevel: trust.level,
        submittedVia: trust.via,
        organisationId: trust.organisationId,
        redFlags: redFlags as unknown as Prisma.InputJsonValue,
        submittedBy: auth.userId,
      },
    });
    await this.notify.notify(auth.userId, { category: 'opportunities', type: 'opportunity_submitted', title: M.opportunities.submittedTitle, body: M.opportunities.submittedBody, link: '/me/submissions', email: false });
    await this.analytics.track('opportunity_submitted', auth.userId, { trust: trust.level, redFlags: redFlags.length });
    return { id: o.id, status: o.status, sourceTrustLevel: o.sourceTrustLevel, redFlagCount: redFlags.length };
  }

  mySubmissions(auth: AuthContext) {
    return this.prisma.opportunity.findMany({ where: { submittedBy: auth.userId }, orderBy: { createdAt: 'desc' }, select: { id: true, slug: true, title: true, status: true, rejectionReason: true, createdAt: true, publishedAt: true } });
  }

  async save(auth: AuthContext, id: string, remind: boolean) {
    const o = await this.prisma.opportunity.findUnique({ where: { id } });
    if (!o || o.status !== 'published') throw new NotFoundException({ title: M.opportunities.notFound });
    let remindAt: Date | null = null;
    if (remind && o.deadline && !o.rolling) {
      // 09:00 Kigali, three days before the deadline (or tomorrow if that has passed).
      const d = new Date(o.deadline.getTime() - 3 * DAY + 7 * 3600_000);
      remindAt = d > new Date() ? d : new Date(Date.now() + 3600_000);
    }
    await this.prisma.savedItem.upsert({
      where: { userId_itemType_itemId: { userId: auth.userId, itemType: 'opportunity', itemId: id } },
      create: { userId: auth.userId, itemType: 'opportunity', itemId: id, remindAt },
      update: { remindAt, remindedAt: null },
    });
    await this.analytics.track('opportunity_saved', auth.userId, { id });
    return { saved: true, remindAt };
  }

  async unsave(auth: AuthContext, id: string) {
    await this.prisma.savedItem.deleteMany({ where: { userId: auth.userId, itemType: 'opportunity', itemId: id } });
    return { saved: false };
  }

  async saved(auth: AuthContext) {
    const s = await this.prisma.savedItem.findMany({ where: { userId: auth.userId, itemType: 'opportunity' }, orderBy: { createdAt: 'desc' } });
    const items = await this.prisma.opportunity.findMany({ where: { id: { in: s.map((x) => x.itemId) } } });
    const outcomes = await this.prisma.opportunityOutcome.findMany({ where: { userId: auth.userId, opportunityId: { in: items.map((i) => i.id) } } });
    return items.map((o) => ({ ...this.card(o), status: o.status, remindAt: s.find((x) => x.itemId === o.id)?.remindAt ?? null, myOutcome: outcomes.find((x) => x.opportunityId === o.id)?.outcome ?? null }));
  }

  async outcome(auth: AuthContext, id: string, outcome: string) {
    const o = await this.prisma.opportunity.findUnique({ where: { id } });
    if (!o) throw new NotFoundException({ title: M.opportunities.notFound });
    await this.prisma.opportunityOutcome.upsert({
      where: { userId_opportunityId: { userId: auth.userId, opportunityId: id } },
      create: { userId: auth.userId, opportunityId: id, outcome },
      update: { outcome, reportedAt: new Date() },
    });
    await this.rec.awardPoints(auth.userId, 'outcome_reported', 'opportunity', id);
    await this.analytics.track('opportunity_outcome', auth.userId, { id, outcome });
    return { outcome };
  }

  async report(auth: AuthContext, id: string, reason: string, details?: string) {
    const o = await this.prisma.opportunity.findUnique({ where: { id } });
    if (!o) throw new NotFoundException({ title: M.opportunities.notFound });
    const dup = await this.prisma.moderationReport.findFirst({ where: { targetType: 'opportunity', targetId: id, reporterId: auth.userId } });
    if (!dup) {
      await this.prisma.moderationReport.create({ data: { targetType: 'opportunity', targetId: id, reporterId: auth.userId, reason, details } });
      const upd = await this.prisma.opportunity.update({ where: { id }, data: { reportCount: { increment: 1 } } });
      const limit = await this.settings.get('opportunities.reportsToHide');
      if (upd.status === 'published' && upd.reportCount >= limit) {
        // Hidden automatically until a reviewer looks at it (OPP-S08).
        await this.prisma.opportunity.update({ where: { id }, data: { status: 'under_review' } });
        await this.audit.log({ action: 'opportunity.auto_hidden', entity: 'opportunity', entityId: id, after: { reports: upd.reportCount } });
      }
    }
    return { ok: true, message: M.opportunities.reportThanks };
  }

  // Staff

  async queue(status?: string) {
    const items = await this.prisma.opportunity.findMany({
      where: { status: status ? status : { in: ['submitted', 'in_review', 'under_review'] } },
      orderBy: { createdAt: 'asc' },
      take: 200,
    });
    return items
      .map((o) => {
        const due = new Date(o.createdAt.getTime() + TRUST_LEVEL_TARGET_HOURS[o.sourceTrustLevel as TrustLevel] * 3600_000);
        return { ...this.card(o), status: o.status, createdAt: o.createdAt, dueAt: due, overdue: due < new Date(), redFlags: o.redFlags, reportCount: o.reportCount, submittedVia: o.submittedVia };
      })
      .sort((a, b) => a.dueAt.getTime() - b.dueAt.getTime());
  }

  async staffDetail(id: string) {
    const o = await this.prisma.opportunity.findUnique({ where: { id } });
    if (!o) throw new NotFoundException();
    const reports = await this.prisma.moderationReport.findMany({ where: { targetType: 'opportunity', targetId: id }, orderBy: { createdAt: 'desc' } });
    const submitter = o.submittedBy ? await this.prisma.user.findUnique({ where: { id: o.submittedBy }, select: { email: true, profile: { select: { firstName: true, lastName: true } } } }) : null;
    return { ...o, checklistItems: VERIFICATION_CHECKLIST, reports, submitter, dueAt: new Date(o.createdAt.getTime() + TRUST_LEVEL_TARGET_HOURS[o.sourceTrustLevel as TrustLevel] * 3600_000) };
  }

  async edit(actor: AuthContext, id: string, input: z.infer<typeof opportunityEditSchema>, ip?: string) {
    const before = await this.prisma.opportunity.findUniqueOrThrow({ where: { id } });
    const redFlags = findRedFlags(input, await this.rules());
    const o = await this.prisma.opportunity.update({
      where: { id },
      data: { ...input, deadline: input.deadline ? new Date(input.deadline) : null, redFlags: redFlags as unknown as Prisma.InputJsonValue, status: before.status === 'submitted' ? 'in_review' : before.status },
    });
    await this.audit.log({ actorId: actor.userId, action: 'opportunity.edit', entity: 'opportunity', entityId: id, before, after: o, ip });
    return this.staffDetail(id);
  }

  async setChecklist(actor: AuthContext, id: string, items: Record<string, boolean>) {
    const clean: Record<string, boolean> = {};
    for (const c of VERIFICATION_CHECKLIST) clean[c.key] = !!items[c.key];
    await this.prisma.opportunity.update({ where: { id }, data: { checklist: clean, checklistBy: actor.userId, checklistAt: new Date(), status: 'in_review', secondCheckBy: null, secondCheckAt: null } });
    return this.staffDetail(id);
  }

  async secondCheck(actor: AuthContext, id: string) {
    const o = await this.prisma.opportunity.findUniqueOrThrow({ where: { id } });
    if (o.checklistBy === actor.userId) throw new ForbiddenException({ title: M.opportunities.secondCheckSelf });
    await this.prisma.opportunity.update({ where: { id }, data: { secondCheckBy: actor.userId, secondCheckAt: new Date() } });
    return this.staffDetail(id);
  }

  async publish(actor: AuthContext, id: string, ip?: string) {
    const o = await this.prisma.opportunity.findUniqueOrThrow({ where: { id } });
    const checks = (o.checklist ?? {}) as Record<string, boolean>;
    if (!VERIFICATION_CHECKLIST.every((c) => checks[c.key])) throw new BadRequestException({ title: M.opportunities.checklistIncomplete, code: 'checklist_incomplete' });
    const flags = findRedFlags(o, await this.rules());
    if (flags.length) throw new BadRequestException({ title: M.opportunities.redFlagsBlock, code: 'red_flags', redFlags: flags });
    if (o.sourceTrustLevel === 3 && (!o.secondCheckBy || o.secondCheckBy === o.checklistBy)) throw new BadRequestException({ title: M.opportunities.secondCheckNeeded, code: 'second_check_required' });
    if (o.deadline && !o.rolling && o.deadline < todayUtc()) throw new BadRequestException({ title: M.opportunities.deadlinePassed });
    const now = new Date();
    const upd = await this.prisma.opportunity.update({ where: { id }, data: { status: 'published', verifiedBy: actor.userId, verifiedAt: now, publishedAt: o.publishedAt ?? now, redFlags: [] } });
    await this.audit.log({ actorId: actor.userId, action: 'opportunity.publish', entity: 'opportunity', entityId: id, before: { status: o.status }, after: { status: 'published' }, ip });
    if (o.submittedBy && o.submittedBy !== actor.userId && !o.publishedAt) {
      await this.notify.notify(o.submittedBy, { category: 'opportunities', type: 'opportunity_published', title: M.opportunities.publishedTitle, body: M.opportunities.publishedBody(o.title), link: `/opportunities/${o.slug}` });
      await this.rec.awardPoints(o.submittedBy, 'opportunity_submitted', 'opportunity', o.id);
    }
    if (!o.publishedAt) await this.earlyAlerts(upd);
    await this.analytics.track('opportunity_published', actor.userId, { id, trust: o.sourceTrustLevel, hours: Math.round((now.getTime() - o.createdAt.getTime()) / 3600_000) });
    return upd;
  }

  /**
   * Early alerts (members only): an email as soon as a listing is published in a field and type the member chose.
   * Everyone else sees new listings on the board and in the weekly digest; the listing itself stays free for all.
   */
  async earlyAlerts(o: Opportunity) {
    const profiles = await this.prisma.memberProfile.findMany({
      where: {
        alertsEnabled: true,
        user: { status: 'active', emailVerifiedAt: { not: null } },
        AND: [
          { OR: [{ alertTypes: { isEmpty: true } }, { alertTypes: { has: o.type } }] },
          o.pillarIds.length ? { OR: [{ alertPillarIds: { isEmpty: true } }, { alertPillarIds: { hasSome: o.pillarIds } }] } : {},
        ],
      },
      select: { userId: true },
      take: 5000,
    });
    let sent = 0;
    for (const p of profiles) {
      const { entitlements } = await this.sessions.entitlementsFor(p.userId);
      if (!entitlements.has('alerts.early')) continue;
      await this.notify.notify(p.userId, {
        category: 'opportunities',
        type: 'opportunity_alert',
        title: M.opportunities.alertTitle(o.title),
        body: M.opportunities.alertBody(o.organisationName, o.deadline ? fmtDay(o.deadline) : null),
        link: `/opportunities/${o.slug}`,
        dedupeKey: `alert:${o.id}:${p.userId}`,
      });
      sent++;
    }
    return sent;
  }

  async reject(actor: AuthContext, id: string, reason: string, ip?: string) {
    const o = await this.prisma.opportunity.update({ where: { id }, data: { status: 'rejected', rejectionReason: reason } });
    await this.audit.log({ actorId: actor.userId, action: 'opportunity.reject', entity: 'opportunity', entityId: id, after: { reason }, ip });
    if (o.submittedBy && o.submittedBy !== actor.userId) {
      await this.notify.notify(o.submittedBy, { category: 'opportunities', type: 'opportunity_rejected', title: M.opportunities.rejectedTitle, body: M.opportunities.rejectedBody(o.title, reason), link: '/me/submissions' });
    }
    await this.prisma.moderationReport.updateMany({ where: { targetType: 'opportunity', targetId: id, status: 'open' }, data: { status: 'actioned', action: 'removed', actedBy: actor.userId, actedAt: new Date() } });
    return o;
  }

  async archive(actor: AuthContext, id: string, ip?: string) {
    const o = await this.prisma.opportunity.update({ where: { id }, data: { status: 'archived', archivedAt: new Date() } });
    await this.audit.log({ actorId: actor.userId, action: 'opportunity.archive', entity: 'opportunity', entityId: id, ip });
    return o;
  }

  async addRule(actor: AuthContext, kind: 'keyword' | 'domain', pattern: string, description: string) {
    return this.prisma.redFlagRule.create({ data: { kind, pattern: pattern.toLowerCase(), description, createdBy: actor.userId } });
  }

  /** Worker: deadline reminders, closing past deadlines, and outcome prompts (OPP-S07, OPP-S10). */
  async dailyJobs() {
    const now = new Date();
    const due = await this.prisma.savedItem.findMany({ where: { itemType: 'opportunity', remindAt: { lte: now }, remindedAt: null }, take: 500 });
    for (const s of due) {
      const o = await this.prisma.opportunity.findUnique({ where: { id: s.itemId } });
      if (o && o.status === 'published' && o.deadline) {
        await this.notify.notify(s.userId, {
          category: 'opportunity_reminders',
          type: 'opportunity_deadline',
          title: M.opportunities.reminderTitle(o.title),
          body: M.opportunities.reminderBody(fmtDay(o.deadline)),
          link: `/opportunities/${o.slug}`,
          whatsapp: { template: 'opportunity_deadline', params: [o.title, fmtDay(o.deadline)], pricing: 'utility' },
          dedupeKey: `oppdl:${s.id}`,
        });
      }
      await this.prisma.savedItem.update({ where: { id: s.id }, data: { remindedAt: now } });
    }
    const closed = await this.prisma.opportunity.updateMany({ where: { status: 'published', rolling: false, deadline: { lt: todayUtc() } }, data: { status: 'closed' } });
    const promptable = await this.prisma.opportunity.findMany({ where: { status: 'closed', outcomePromptAt: null, deadline: { lt: new Date(now.getTime() - 14 * DAY) } }, take: 100 });
    for (const o of promptable) {
      const savers = await this.prisma.savedItem.findMany({ where: { itemType: 'opportunity', itemId: o.id } });
      for (const s of savers) {
        const has = await this.prisma.opportunityOutcome.findUnique({ where: { userId_opportunityId: { userId: s.userId, opportunityId: o.id } } });
        if (!has) await this.notify.notify(s.userId, { category: 'opportunities', type: 'opportunity_outcome_prompt', title: M.opportunities.outcomeTitle(o.title), body: M.opportunities.outcomeBody, link: `/opportunities/${o.slug}#outcome`, email: false });
      }
      await this.prisma.opportunity.update({ where: { id: o.id }, data: { outcomePromptAt: now } });
    }
    return { reminders: due.length, closed: closed.count, prompts: promptable.length };
  }
}
