import { Controller, Get, Injectable, Module, NotFoundException, Param } from '@nestjs/common';
import type { Opportunity, Event, Resource } from '@prisma/client';
import { PrismaService } from '../../common/prisma.service';
import { Auth, Public } from '../../common/decorators';
import type { AuthContext } from '../../common/auth.types';
import { canOpen } from '../library/library.module';

const DAY = 86400_000;
const LEVEL_FOR_STAGE: Record<string, string[]> = {
  student: ['student', 'entry', 'any'],
  graduate: ['entry', 'student', 'any'],
  early_career: ['entry', 'mid', 'any'],
  professional: ['mid', 'senior', 'any'],
  senior: ['senior', 'mid', 'any'],
};

interface Scored<T> {
  item: T;
  score: number;
  reason: string;
}

/**
 * Member home and rule-based recommendations (DSH-S01 to DSH-S03). Each card carries a one-line reason.
 * With personalisation off, the feed is simply the newest and soonest items.
 */
@Injectable()
export class HomeService {
  constructor(private readonly prisma: PrismaService) {}

  private today() {
    const n = new Date();
    return new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate()));
  }

  async home(auth: AuthContext) {
    const p = await this.prisma.memberProfile.findUniqueOrThrow({ where: { userId: auth.userId } });
    const personal = p.personalisation;
    const pillars = await this.prisma.pillar.findMany({ where: { archivedAt: null } });
    const pillarName = new Map(pillars.map((x) => [x.id, x.name]));
    const levels = LEVEL_FOR_STAGE[p.careerStage ?? ''] ?? ['any'];

    const opps = await this.prisma.opportunity.findMany({
      where: { status: 'published', OR: [{ rolling: true }, { deadline: null }, { deadline: { gte: this.today() } }] },
      orderBy: { publishedAt: 'desc' },
      take: 120,
    });
    const outcomes = await this.prisma.opportunityOutcome.groupBy({ by: ['opportunityId'], _count: true, where: { opportunityId: { in: opps.map((o) => o.id) } } });
    const popular = new Map(outcomes.map((o) => [o.opportunityId, o._count]));
    const scoredOpps: Scored<Opportunity>[] = opps.map((o) => {
      let score = 0;
      let reason = 'New this week';
      const sharedPillar = o.pillarIds.find((id) => p.pillarIds.includes(id));
      if (sharedPillar) {
        score += 5;
        reason = `Matches your pillar: ${pillarName.get(sharedPillar)}`;
      }
      if (levels.includes(o.level)) {
        score += 2;
        if (!sharedPillar) reason = 'Fits your career stage';
      }
      if (p.country && o.country && o.country.toLowerCase() === p.country.toLowerCase()) score += 1;
      if (o.remote) score += 0.5;
      const skill = p.skills.find((s) => `${o.title} ${o.description}`.toLowerCase().includes(s.toLowerCase()));
      if (skill) {
        score += 2;
        if (!sharedPillar) reason = `Uses your skill: ${skill}`;
      }
      if (o.deadline && !o.rolling) {
        const days = (o.deadline.getTime() - Date.now()) / DAY;
        if (days < 10) {
          score += 1.5;
          if (score < 5) reason = `Closes in ${Math.max(0, Math.ceil(days))} days`;
        }
      }
      score += Math.min(2, (popular.get(o.id) ?? 0) / 5);
      return { item: o, score: personal ? score : 0, reason: personal ? reason : 'Recently published' };
    });
    scoredOpps.sort((a, b) => b.score - a.score || (b.item.publishedAt?.getTime() ?? 0) - (a.item.publishedAt?.getTime() ?? 0));

    const events = await this.prisma.event.findMany({ where: { status: 'published', endsAt: { gte: new Date() }, audience: { not: 'invitation' } }, orderBy: { startsAt: 'asc' }, take: 30 });
    const myRegs = await this.prisma.eventRegistration.findMany({ where: { userId: auth.userId, eventId: { in: events.map((e) => e.id) }, status: { in: ['registered', 'waitlisted'] } } });
    const scoredEvents: Scored<Event>[] = events.map((e) => {
      const mine = myRegs.find((r) => r.eventId === e.id);
      const shared = e.pillarIds.find((id) => p.pillarIds.includes(id));
      let score = mine ? 10 : 0;
      if (shared) score += 4;
      return { item: e, score: personal || mine ? score : 0, reason: mine ? (mine.status === 'waitlisted' ? 'You are on the waiting list' : 'You are registered') : shared && personal ? `Matches your pillar: ${pillarName.get(shared)}` : 'Coming up' };
    });
    scoredEvents.sort((a, b) => b.score - a.score || a.item.startsAt.getTime() - b.item.startsAt.getTime());

    const resources = await this.prisma.resource.findMany({ where: { status: 'published', ...(personal && p.pillarIds.length ? { pillarIds: { hasSome: p.pillarIds } } : {}) }, orderBy: { createdAt: 'desc' }, take: 4 });

    const [membership, introsWaiting, unread, savedSoon, circles] = await Promise.all([
      this.prisma.membership.findFirst({ where: { userId: auth.userId, status: 'active', endAt: { not: null, gt: new Date() } }, orderBy: { endAt: 'desc' } }),
      this.prisma.introductionRequest.count({ where: { recipientId: auth.userId, status: 'pending' } }),
      this.prisma.notification.count({ where: { userId: auth.userId, readAt: null } }),
      this.prisma.savedItem.count({ where: { userId: auth.userId, itemType: 'opportunity', remindAt: { gte: new Date(), lte: new Date(Date.now() + 7 * DAY) } } }),
      this.prisma.circleMembership.findMany({ where: { userId: auth.userId, status: 'active' }, include: { circle: { select: { slug: true, title: true, schedule: true } } } }),
    ]);
    const daysLeft = membership?.endAt ? Math.ceil((membership.endAt.getTime() - Date.now()) / DAY) : null;

    return {
      firstName: p.firstName,
      tierKey: auth.tierKey,
      isPaid: auth.isPaid,
      completeness: p.completeness,
      onboarded: !!p.onboardingCompletedAt,
      emailVerified: auth.emailVerified,
      renewal: daysLeft != null && daysLeft <= 30 ? { daysLeft, endAt: membership!.endAt } : null,
      counts: { introsWaiting, unread, deadlinesThisWeek: savedSoon },
      opportunities: scoredOpps.slice(0, 6).map((s) => ({ id: s.item.id, slug: s.item.slug, title: s.item.title, organisationName: s.item.organisationName, type: s.item.type, deadline: s.item.deadline, rolling: s.item.rolling, remote: s.item.remote, reason: s.reason })),
      events: scoredEvents.slice(0, 4).map((s) => ({ id: s.item.id, slug: s.item.slug, title: s.item.title, startsAt: s.item.startsAt, type: s.item.type, venue: s.item.venue, priceRwf: s.item.priceRwf, reason: s.reason })),
      resources: resources.map((r: Resource) => ({ slug: r.slug, title: r.title, type: r.type, access: canOpen(r, auth) })),
      circles: circles.map((c) => c.circle),
      personalisation: personal,
    };
  }

  /** Public pillar page: live content for one pillar (PUB-S05). */
  async pillar(slug: string) {
    const pillar = await this.prisma.pillar.findUnique({ where: { slug }, include: { pathway: { orderBy: [{ level: 'asc' }, { order: 'asc' }] } } });
    if (!pillar || pillar.archivedAt) return null;
    const id = pillar.id;
    const [events, opportunities, circles, resources, lead, sponsor] = await Promise.all([
      this.prisma.event.findMany({ where: { status: 'published', endsAt: { gte: new Date() }, pillarIds: { has: id }, audience: { not: 'invitation' } }, orderBy: { startsAt: 'asc' }, take: 3, select: { slug: true, title: true, startsAt: true, type: true } }),
      this.prisma.opportunity.findMany({ where: { status: 'published', pillarIds: { has: id }, OR: [{ rolling: true }, { deadline: null }, { deadline: { gte: this.today() } }] }, orderBy: { publishedAt: 'desc' }, take: 4, select: { slug: true, title: true, organisationName: true, deadline: true, type: true } }),
      this.prisma.circle.findMany({ where: { pillarId: id, status: { in: ['open', 'running'] } }, take: 3, select: { slug: true, title: true, status: true, startsOn: true } }),
      this.prisma.resource.findMany({ where: { status: 'published', pillarIds: { has: id } }, orderBy: { createdAt: 'desc' }, take: 4, select: { slug: true, title: true, type: true, accessLevel: true } }),
      this.prisma.userRole.findFirst({ where: { role: 'pillar_lead', scopeId: id }, include: { user: { select: { profile: { select: { firstName: true, lastName: true, headline: true } } } } } }),
      pillar.sponsorOrganisationId ? this.prisma.organisation.findUnique({ where: { id: pillar.sponsorOrganisationId }, select: { name: true, website: true, logoPermission: true } }) : null,
    ]);
    return {
      pillar,
      events,
      opportunities,
      circles,
      resources,
      lead: lead?.user.profile ? { name: `${lead.user.profile.firstName} ${lead.user.profile.lastName}`, headline: lead.user.profile.headline } : null,
      sponsor: sponsor?.logoPermission ? sponsor : null,
    };
  }

  /** Public home page numbers and highlights. Counts are real, never invented. */
  async landing() {
    const today = new Date(new Date().toISOString().slice(0, 10));
    const [members, opportunities, events, circles, upcoming, open] = await Promise.all([
      this.prisma.user.count({ where: { status: 'active', emailVerifiedAt: { not: null } } }),
      this.prisma.opportunity.count({ where: { status: { in: ['published', 'closed'] } } }),
      this.prisma.event.count({ where: { status: 'published', audience: { in: ['public', 'members'] } } }),
      this.prisma.circle.count({ where: { status: { in: ['open', 'running', 'closed'] } } }),
      this.prisma.event.findMany({ where: { status: 'published', endsAt: { gte: new Date() }, audience: { in: ['public', 'members'] } }, orderBy: { startsAt: 'asc' }, take: 6, select: { slug: true, title: true, startsAt: true, type: true, priceRwf: true, venue: true, cpdMinutes: true } }),
      // Open, checked opportunities for the home page row: published, and the deadline (if any) has not passed.
      this.prisma.opportunity.findMany({ where: { status: 'published', OR: [{ deadline: null }, { deadline: { gte: today } }] }, orderBy: [{ deadline: { sort: 'asc', nulls: 'last' } }, { publishedAt: 'desc' }], take: 8, select: { slug: true, title: true, organisationName: true, type: true, deadline: true, verifiedAt: true } }),
    ]);
    return { counts: { members, opportunities, events, circles }, upcoming, open };
  }
}

@Controller()
export class HomeController {
  constructor(private readonly home: HomeService) {}

  @Get('home')
  get(@Auth() auth: AuthContext) {
    return this.home.home(auth);
  }

  @Public()
  @Get('pillars/:slug/page')
  async pillar(@Param('slug') slug: string) {
    const r = await this.home.pillar(slug);
    if (!r) throw new NotFoundException();
    return r;
  }

  @Public()
  @Get('landing')
  landing() {
    return this.home.landing();
  }
}

@Module({ controllers: [HomeController], providers: [HomeService] })
export class HomeModule {}
