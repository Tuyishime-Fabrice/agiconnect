import { Controller, Get, Injectable, Module, Query } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { z } from 'zod';
import { PrismaService } from '../../common/prisma.service';
import { RateLimitService } from '../../common/rate-limit.service';
import { AnalyticsService } from '../../infra/analytics.service';
import { ClientIp, Public } from '../../common/decorators';
import { ZodPipe } from '../../common/zod.pipe';

export const SEARCH_KINDS = ['opportunities', 'events', 'courses', 'library', 'articles', 'stories'] as const;
type Kind = (typeof SEARCH_KINDS)[number];

const searchSchema = z.object({
  q: z.string().trim().min(2).max(80),
  kind: z.enum(SEARCH_KINDS).optional(),
});

export interface SearchHit {
  kind: Kind;
  title: string;
  summary: string | null;
  href: string;
  /** A short fact for the result line: a deadline, a date, a type or an outcome. */
  meta: string | null;
  date: Date | null;
}

function todayUtc() {
  const n = new Date();
  return new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate()));
}

const clip = (s: string, n = 180) => (s.length > n ? `${s.slice(0, n).replace(/\s+\S*$/, '')}...` : s);

/** Every word must appear in one of the fields (case does not matter). Up to five words. */
function words(q: string) {
  return q.split(/\s+/).filter((w) => w.length > 1).slice(0, 5);
}
function allWords<T>(ws: string[], fields: string[]): T[] {
  return ws.map((w) => ({ OR: fields.map((f) => ({ [f]: { contains: w, mode: 'insensitive' } })) }) as T);
}

/**
 * One search across the public parts of the site (Phase 3): open opportunities, upcoming and past events,
 * the library catalogue, articles and member stories. It uses the same rules as each section's own page, so it
 * never shows a draft, a closed listing, an invitation-only event or a withdrawn story. Courses join in Phase 4.
 */
@Injectable()
export class SearchService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly rl: RateLimitService,
    private readonly analytics: AnalyticsService,
  ) {}

  async search(q: z.infer<typeof searchSchema>, ip?: string) {
    await this.rl.enforce(`search:${ip ?? 'unknown'}`, 60, 60);
    const ws = words(q.q);
    const want = (k: Kind) => !q.kind || q.kind === k;
    const take = q.kind ? 30 : 5;
    const none = Promise.resolve([] as SearchHit[]);
    const none0 = Promise.resolve(0);

    const oppWhere: Prisma.OpportunityWhereInput = {
      status: 'published',
      AND: [{ OR: [{ rolling: true }, { deadline: null }, { deadline: { gte: todayUtc() } }] }, ...allWords<Prisma.OpportunityWhereInput>(ws, ['title', 'organisationName', 'description'])],
    };
    const evWhere: Prisma.EventWhereInput = {
      status: { in: ['published', 'completed'] },
      audience: { not: 'invitation' },
      AND: allWords<Prisma.EventWhereInput>(ws, ['title', 'summary']),
    };
    const libWhere: Prisma.ResourceWhereInput = { status: 'published', AND: allWords<Prisma.ResourceWhereInput>(ws, ['title', 'summary']) };
    const artWhere: Prisma.NewsArticleWhereInput = {
      status: 'published',
      AND: [{ OR: [{ publishAt: null }, { publishAt: { lte: new Date() } }] }, ...allWords<Prisma.NewsArticleWhereInput>(ws, ['title', 'summary'])],
    };
    const courseWhere: Prisma.CourseWhereInput = { status: 'published', AND: allWords<Prisma.CourseWhereInput>(ws, ['title', 'summary']) };
    const storyWhere: Prisma.StoryWhereInput = { status: 'published', consentWithdrawnAt: null, AND: allWords<Prisma.StoryWhereInput>(ws, ['name', 'role', 'quote', 'body']) };

    const [opps, oppN, events, evN, lib, libN, arts, artN, stories, storyN, courses, courseN] = await Promise.all([
      want('opportunities')
        ? this.prisma.opportunity
            .findMany({ where: oppWhere, orderBy: [{ deadline: { sort: 'asc', nulls: 'last' } }], take, select: { slug: true, title: true, description: true, organisationName: true, type: true, deadline: true } })
            .then((r) => r.map<SearchHit>((o) => ({ kind: 'opportunities', title: o.title, summary: clip(o.description), href: `/opportunities/${o.slug}`, meta: o.organisationName, date: o.deadline })))
        : none,
      want('opportunities') ? this.prisma.opportunity.count({ where: oppWhere }) : none0,
      want('events')
        ? this.prisma.event
            .findMany({ where: evWhere, orderBy: { startsAt: 'desc' }, take, select: { slug: true, title: true, summary: true, type: true, startsAt: true } })
            .then((r) => r.map<SearchHit>((e) => ({ kind: 'events', title: e.title, summary: e.summary, href: `/events/${e.slug}`, meta: e.type, date: e.startsAt })))
        : none,
      want('events') ? this.prisma.event.count({ where: evWhere }) : none0,
      want('library')
        ? this.prisma.resource
            .findMany({ where: libWhere, orderBy: { createdAt: 'desc' }, take, select: { slug: true, title: true, summary: true, type: true, publishedOn: true } })
            .then((r) => r.map<SearchHit>((x) => ({ kind: 'library', title: x.title, summary: x.summary, href: `/library/${x.slug}`, meta: x.type, date: x.publishedOn })))
        : none,
      want('library') ? this.prisma.resource.count({ where: libWhere }) : none0,
      want('articles')
        ? this.prisma.newsArticle
            .findMany({ where: artWhere, orderBy: { publishAt: { sort: 'desc', nulls: 'last' } }, take, select: { slug: true, title: true, summary: true, authorName: true, publishAt: true, createdAt: true } })
            .then((r) => r.map<SearchHit>((a) => ({ kind: 'articles', title: a.title, summary: a.summary, href: `/news/${a.slug}`, meta: a.authorName, date: a.publishAt ?? a.createdAt })))
        : none,
      want('articles') ? this.prisma.newsArticle.count({ where: artWhere }) : none0,
      want('stories')
        ? this.prisma.story
            .findMany({ where: storyWhere, orderBy: { publishedAt: 'desc' }, take, select: { slug: true, name: true, quote: true, outcome: true, publishedAt: true } })
            .then((r) => r.map<SearchHit>((s) => ({ kind: 'stories', title: s.name, summary: s.quote, href: `/stories/${s.slug}`, meta: s.outcome, date: s.publishedAt })))
        : none,
      want('stories') ? this.prisma.story.count({ where: storyWhere }) : none0,
      want('courses')
        ? this.prisma.course
            .findMany({ where: courseWhere, orderBy: { publishedAt: 'desc' }, take, select: { slug: true, title: true, summary: true, level: true, publishedAt: true } })
            .then((r) => r.map<SearchHit>((c) => ({ kind: 'courses', title: c.title, summary: c.summary, href: `/courses/${c.slug}`, meta: c.level, date: c.publishedAt })))
        : none,
      want('courses') ? this.prisma.course.count({ where: courseWhere }) : none0,
    ]);
    const counts = { opportunities: oppN, events: evN, courses: courseN, library: libN, articles: artN, stories: storyN };
    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    await this.analytics.track('site_search', null, { results: total, kind: q.kind ?? 'all' });
    return { q: q.q, kind: q.kind ?? null, total, counts, groups: { opportunities: opps, events, courses, library: lib, articles: arts, stories } };
  }
}

@Controller()
export class SearchController {
  constructor(private readonly search: SearchService) {}

  @Public()
  @Get('search')
  run(@Query(new ZodPipe(searchSchema)) q: z.infer<typeof searchSchema>, @ClientIp() ip?: string) {
    return this.search.search(q, ip);
  }
}

@Module({ controllers: [SearchController], providers: [SearchService] })
export class SearchModule {}
