import { BadRequestException, Body, Controller, Module, Delete, Get, HttpCode, Injectable, NotFoundException, Param, ParseUUIDPipe, Post, Put, Query, UnauthorizedException } from '@nestjs/common';
import type { CourseEnrolment, Prisma } from '@prisma/client';
import { z } from 'zod';
import { learnCatalogueSchema, videoProgressSchema } from '@agi/shared';
import { PrismaService } from '../../common/prisma.service';
import { AuditService } from '../../common/audit.service';
import { StorageService } from '../../infra/storage.service';
import { Auth, ClientIp, MaybeAuth, OptionalAuth, Perm } from '../../common/decorators';
import { ZodPipe } from '../../common/zod.pipe';
import type { AuthContext } from '../../common/auth.types';
import { CoursesModule, CoursesService, type CourseWithParts, courseParts, orderLessons } from './courses.module';
import { createDemoCourse } from '../../seed/learn-demo-course';
import { LearnWorkController, LearnWorkService } from './learn-work';
import { LearnTeachController, LearnTeachService } from './learn-teach';
import { M } from '../../i18n/messages';

/** A video counts as watched once the learner has seen this share of it. */
export const VIDEO_WATCHED_PERCENT = 80;
const LENGTH_WHERE: Record<string, Prisma.CourseWhereInput> = {
  short: { estimatedMinutes: { lt: 60 } },
  medium: { estimatedMinutes: { gte: 60, lte: 240 } },
  long: { estimatedMinutes: { gt: 240 } },
};

type Cta = 'sign_in' | 'enrol' | 'continue' | 'review' | 'upgrade';

/**
 * AGI Learn, the learner side (LMS Phase 1): catalogue, course page, player and My learning.
 * Builds on CoursesService, so access, progress and certificates follow one set of rules.
 */
@Injectable()
export class LearnService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly courses: CoursesService,
    private readonly storage: StorageService,
    private readonly audit: AuditService,
    private readonly work: LearnWorkService,
  ) {}

  private cover(key: string | null) {
    return key ? this.storage.signedUrl(key, 3600) : Promise.resolve(null);
  }

  private card(c: CourseWithParts, coverUrl: string | null) {
    return {
      ...this.courses.card(c),
      isFree: c.accessLevel === 'explorer',
      isDemo: c.isDemo,
      coverUrl,
      moduleCount: c.modules.length,
    };
  }

  private resume(c: CourseWithParts, e: CourseEnrolment | null, done: Set<string>) {
    // Reopen at the last lesson the learner was on; otherwise the first lesson not done yet, then the first lesson.
    if (e?.lastLessonId && c.lessons.some((l) => l.id === e.lastLessonId)) return e.lastLessonId;
    return (c.lessons.find((l) => !done.has(l.id)) ?? c.lessons[0])?.id ?? null;
  }

  private learnProgress(c: CourseWithParts, e: CourseEnrolment | null, done: Set<string>, cert: string | null) {
    const p = this.courses.progress(c, e, done, cert);
    return { ...p, resumeLessonId: this.resume(c, e, done), completedAt: p.passedAt };
  }

  private outline(c: CourseWithParts, done: Set<string>, locked: boolean) {
    const lessons = c.lessons.map((l) => ({ id: l.id, moduleId: l.moduleId, title: l.title, kind: l.kind, minutes: l.minutes, required: l.required, done: done.has(l.id), locked }));
    const modules = c.modules.map((m) => {
      const ls = lessons.filter((l) => l.moduleId === m.id);
      return { id: m.id, title: m.title, minutes: ls.reduce((n, l) => n + l.minutes, 0), lessons: ls };
    });
    const loose = lessons.filter((l) => !l.moduleId || !c.modules.some((m) => m.id === l.moduleId));
    if (loose.length) modules.push({ id: 'other', title: M.courses.defaultModule, minutes: loose.reduce((n, l) => n + l.minutes, 0), lessons: loose });
    return modules.filter((m) => m.lessons.length);
  }

  async catalogue(auth: AuthContext | undefined, q: z.infer<typeof learnCatalogueSchema>) {
    const term = q.q?.trim();
    const rows = await this.prisma.course.findMany({
      where: {
        status: 'published',
        ...(q.pillar ? { pillarIds: { has: q.pillar } } : {}),
        ...(q.level ? { level: q.level } : {}),
        ...(q.price ? { accessLevel: q.price === 'free' ? 'explorer' : 'member' } : {}),
        ...(q.length ? LENGTH_WHERE[q.length] : {}),
        ...(term ? { OR: [{ title: { contains: term, mode: 'insensitive' } }, { summary: { contains: term, mode: 'insensitive' } }] } : {}),
      },
      orderBy: [{ isDemo: 'asc' }, { publishedAt: 'desc' }],
      include: courseParts,
      take: 100,
    });
    const ids = rows.map((r) => r.id);
    const enrols = auth ? await this.prisma.courseEnrolment.findMany({ where: { userId: auth.userId, courseId: { in: ids } } }) : [];
    const certs = auth ? await this.prisma.certificate.findMany({ where: { userId: auth.userId, courseId: { in: ids }, revokedAt: null }, select: { courseId: true, code: true } }) : [];
    const done = auth ? await this.courses.doneSet(auth.userId, rows.flatMap((r) => r.lessons.map((l) => l.id))) : new Set<string>();
    return Promise.all(
      rows.map(orderLessons).map(async (c) => {
        const e = enrols.find((x) => x.courseId === c.id) ?? null;
        return {
          ...this.card(c, await this.cover(c.coverKey)),
          access: this.courses.access(c, auth),
          progress: e ? this.learnProgress(c, e, done, certs.find((x) => x.courseId === c.id)?.code ?? null) : null,
        };
      }),
    );
  }

  private async instructors(courseId: string) {
    const rows = await this.prisma.courseInstructor.findMany({
      where: { courseId },
      orderBy: { createdAt: 'asc' },
      include: { user: { select: { profile: { select: { firstName: true, lastName: true, headline: true, jobTitle: true, photoKey: true } } } } },
    });
    return Promise.all(
      rows
        .filter((r) => r.user.profile)
        .map(async (r) => {
          const p = r.user.profile!;
          return { name: `${p.firstName} ${p.lastName}`.trim(), headline: p.headline || p.jobTitle || '', photoUrl: p.photoKey ? await this.storage.signedUrl(p.photoKey, 3600) : null };
        }),
    );
  }

  async detail(auth: AuthContext | undefined, slug: string) {
    const c = await this.courses.load({ slug }, auth);
    const access = this.courses.access(c, auth);
    const e = auth ? await this.prisma.courseEnrolment.findUnique({ where: { courseId_userId: { courseId: c.id, userId: auth.userId } } }) : null;
    const done = auth ? await this.courses.doneSet(auth.userId, c.lessons.map((l) => l.id)) : new Set<string>();
    const cert = auth ? await this.courses.certCode(auth.userId, c.id) : null;
    const progress = auth ? this.learnProgress(c, e, done, cert) : null;
    const cta: Cta = access === 'sign_in' ? 'sign_in' : access === 'upgrade' ? 'upgrade' : !e ? 'enrol' : progress?.passedAt ? 'review' : 'continue';
    return {
      ...this.card(c, await this.cover(c.coverKey)),
      description: c.description,
      outcomes: c.outcomes,
      audience: c.audience,
      certificateEnabled: c.certificateEnabled,
      passMark: c.passMark,
      access,
      cta,
      instructors: await this.instructors(c.id),
      modules: this.outline(c, done, access !== 'ok'),
      finalQuiz: c._count.questions ? { questions: c._count.questions, passMark: c.passMark, open: !!progress?.quizOpen, bestScore: progress?.bestScore ?? null } : null,
      progress,
    };
  }

  async enrol(auth: AuthContext, id: string) {
    const c = await this.courses.load({ id }, auth);
    this.courses.guard(c, auth);
    const e = await this.courses.enrol(c, auth);
    const done = await this.courses.doneSet(auth.userId, c.lessons.map((l) => l.id));
    return this.learnProgress(c, e, done, await this.courses.certCode(auth.userId, c.id));
  }

  async lesson(auth: AuthContext | undefined, slug: string, lessonId: string) {
    const c = await this.courses.load({ slug }, auth);
    const access = this.courses.access(c, auth);
    if (access === 'sign_in' || !auth) throw new UnauthorizedException({ title: M.courses.signInNeeded, code: 'unauthenticated' });
    const i = c.lessons.findIndex((l) => l.id === lessonId);
    if (i < 0) throw new NotFoundException({ title: M.courses.lessonNotFound });
    const l = c.lessons[i];
    const locked = access === 'upgrade';
    // A locked lesson shows its outline and an Upgrade button, not an error. Nothing of the lesson itself is sent.
    let e = await this.prisma.courseEnrolment.findUnique({ where: { courseId_userId: { courseId: c.id, userId: auth.userId } } });
    if (!locked) {
      e = await this.courses.enrol(c, auth);
      e = await this.prisma.courseEnrolment.update({ where: { id: e.id }, data: { lastLessonId: l.id } });
    }
    const done = await this.courses.doneSet(auth.userId, c.lessons.map((x) => x.id));
    const progress = this.learnProgress(c, e, done, await this.courses.certCode(auth.userId, c.id));
    const row = locked ? null : await this.prisma.lessonProgress.findUnique({ where: { lessonId_userId: { lessonId: l.id, userId: auth.userId } } });
    return {
      course: { id: c.id, slug: c.slug, title: c.title, isDemo: c.isDemo, accessLevel: c.accessLevel, certificateEnabled: c.certificateEnabled },
      access,
      locked,
      modules: this.outline(c, done, locked),
      progress,
      finalQuiz: c._count.questions ? { questions: c._count.questions, passMark: c.passMark, open: progress.quizOpen, bestScore: progress.bestScore } : null,
      index: i,
      total: c.lessons.length,
      prevId: c.lessons[i - 1]?.id ?? null,
      nextId: c.lessons[i + 1]?.id ?? null,
      lesson: {
        id: l.id,
        title: l.title,
        kind: l.kind,
        minutes: l.minutes,
        required: l.required,
        done: done.has(l.id),
        ...(locked
          ? {}
          : {
              body: l.body,
              video: l.youtubeId
                ? { youtubeId: l.youtubeId, summary: l.videoSummary, keyPoints: l.keyPoints, position: row?.videoSeconds ?? 0, percent: row?.videoPercent ?? 0, unavailable: l.videoStatus === 'unavailable' }
                : null,
              file: l.videoUrl ? { url: l.videoUrl, mb: l.videoMb } : null,
              notes: l.notesKey ? { url: await this.storage.signedUrl(l.notesKey, 600, true), bytes: l.notesBytes ?? 0 } : null,
              quiz: l.kind === 'quiz' ? await this.work.quizState(c, l, auth.userId) : null,
              assignment: l.kind === 'assignment' ? await this.work.assignmentState(l, auth.userId, c.passMark) : null,
            }),
      },
    };
  }

  private async lessonFor(auth: AuthContext, lessonId: string) {
    const l = await this.prisma.courseLesson.findUnique({ where: { id: lessonId }, select: { courseId: true } });
    if (!l) throw new NotFoundException({ title: M.courses.lessonNotFound });
    const c = await this.courses.load({ id: l.courseId }, auth);
    this.courses.guard(c, auth);
    return c;
  }

  async complete(auth: AuthContext, lessonId: string, done: boolean) {
    const c = await this.lessonFor(auth, lessonId);
    // Quiz and assignment lessons complete themselves: by passing the quiz, or when the assignment is approved.
    const kind = c.lessons.find((l) => l.id === lessonId)?.kind;
    if (kind === 'quiz') throw new BadRequestException({ title: M.courses.completesByQuiz });
    if (kind === 'assignment') throw new BadRequestException({ title: M.courses.completesByReview });
    await this.courses.markDone(auth, c.id, lessonId, done);
    const e = await this.prisma.courseEnrolment.findUniqueOrThrow({ where: { courseId_userId: { courseId: c.id, userId: auth.userId } } });
    return this.learnProgress(c, e, await this.courses.doneSet(auth.userId, c.lessons.map((l) => l.id)), await this.courses.certCode(auth.userId, c.id));
  }

  /** Saves where the learner stopped. At 80 percent the lesson counts as watched and is marked complete. */
  async video(auth: AuthContext, lessonId: string, input: z.infer<typeof videoProgressSchema>) {
    const c = await this.lessonFor(auth, lessonId);
    const lesson = c.lessons.find((l) => l.id === lessonId)!;
    if (!lesson.youtubeId) throw new BadRequestException({ title: M.courses.notVideo });
    const percent = Math.min(100, Math.round((Math.min(input.position, input.duration) / input.duration) * 100));
    const before = await this.prisma.lessonProgress.findUnique({ where: { lessonId_userId: { lessonId, userId: auth.userId } } });
    const best = Math.max(percent, before?.videoPercent ?? 0);
    await this.prisma.lessonProgress.upsert({
      where: { lessonId_userId: { lessonId, userId: auth.userId } },
      create: { lessonId, userId: auth.userId, videoSeconds: Math.floor(input.position), videoPercent: best },
      update: { videoSeconds: Math.floor(input.position), videoPercent: best },
    });
    let completed = !!before?.completedAt;
    if (!completed && best >= VIDEO_WATCHED_PERCENT) {
      await this.courses.markDone(auth, c.id, lessonId, true);
      completed = true;
    }
    return { percent: best, watched: best >= VIDEO_WATCHED_PERCENT, done: completed };
  }

  async dashboard(auth: AuthContext) {
    const enrols = await this.prisma.courseEnrolment.findMany({
      where: { userId: auth.userId, course: { status: 'published' } },
      include: { course: { include: courseParts } },
      orderBy: { updatedAt: 'desc' },
    });
    const done = await this.courses.doneSet(auth.userId, enrols.flatMap((e) => e.course.lessons.map((l) => l.id)));
    const certs = await this.prisma.certificate.findMany({
      where: { userId: auth.userId, kind: 'course', revokedAt: null },
      orderBy: { issuedAt: 'desc' },
      select: { code: true, title: true, issuedAt: true, cpdMinutes: true, courseId: true },
    });
    const courses = await Promise.all(
      enrols.map(async (e) => {
        const c = orderLessons(e.course);
        const progress = this.learnProgress(c, e, done, certs.find((x) => x.courseId === c.id)?.code ?? null);
        const resume = c.lessons.find((l) => l.id === progress.resumeLessonId);
        return { ...this.card(c, await this.cover(c.coverKey)), access: this.courses.access(c, auth), progress, resumeLessonTitle: resume?.title ?? null, lastActiveAt: e.updatedAt };
      }),
    );
    const active = courses.filter((c) => !c.progress.passedAt && c.access === 'ok');
    return {
      continue: active[0] ?? null,
      courses,
      deadlines: await this.work.deadlines(auth.userId, courses.filter((c) => c.access === 'ok' && !c.progress.passedAt).map((c) => c.id)),
      feedback: await this.work.feedback(auth.userId),
      certificates: certs.map(({ courseId: _c, ...x }) => x),
    };
  }

  // Staff

  /**
   * Asks YouTube's public oEmbed endpoint about each video. 200 means it plays; 401, 403 and 404 mean it is private,
   * blocked from embedding or deleted. Anything else (no network, rate limits) leaves the status as unknown.
   */
  async checkVideos(actor: AuthContext, ip?: string, fetcher: typeof fetch = fetch) {
    const lessons = await this.prisma.courseLesson.findMany({ where: { youtubeId: { not: null } }, select: { id: true, youtubeId: true } });
    let unavailable = 0;
    for (const l of lessons) {
      let status = 'unknown';
      try {
        const url = `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${l.youtubeId}`)}`;
        const r = await fetcher(url, { signal: AbortSignal.timeout(8000) });
        status = r.ok ? 'ok' : [401, 403, 404].includes(r.status) ? 'unavailable' : 'unknown';
      } catch {
        status = 'unknown';
      }
      if (status === 'unavailable') unavailable++;
      await this.prisma.courseLesson.update({ where: { id: l.id }, data: { videoStatus: status, videoCheckedAt: new Date() } });
    }
    await this.audit.log({ actorId: actor.userId, action: 'course.videos_checked', entity: 'course_lesson', after: { checked: lessons.length, unavailable }, ip });
    return this.videos();
  }

  async videos() {
    const rows = await this.prisma.courseLesson.findMany({
      where: { youtubeId: { not: null } },
      orderBy: [{ videoStatus: 'desc' }, { updatedAt: 'desc' }],
      select: { id: true, title: true, youtubeId: true, videoStatus: true, videoCheckedAt: true, course: { select: { id: true, title: true, slug: true } } },
    });
    return rows;
  }

  /** Creates the Demo course for testing every lesson type (A-30). Safe to repeat: an existing demo course is returned as it is. */
  async demoCourse(actor: AuthContext | null, ip?: string) {
    const r = await createDemoCourse(this.prisma, actor?.userId ?? null);
    if (actor && (r.created || r.toppedUp)) await this.audit.log({ actorId: actor.userId, action: r.created ? 'course.demo_create' : 'course.demo_practice_added', entity: 'course', entityId: r.id, ip });
    return r;
  }
}

@Controller()
export class LearnController {
  constructor(private readonly learn: LearnService) {}

  @OptionalAuth()
  @Get('learn/courses')
  catalogue(@MaybeAuth() auth: AuthContext | undefined, @Query(new ZodPipe(learnCatalogueSchema)) q: z.infer<typeof learnCatalogueSchema>) {
    return this.learn.catalogue(auth, q);
  }

  @Get('learn/me')
  dashboard(@Auth() auth: AuthContext) {
    return this.learn.dashboard(auth);
  }

  @OptionalAuth()
  @Get('learn/courses/:slug')
  detail(@MaybeAuth() auth: AuthContext | undefined, @Param('slug') slug: string) {
    return this.learn.detail(auth, slug);
  }

  @OptionalAuth()
  @Get('learn/courses/:slug/lessons/:lessonId')
  lesson(@MaybeAuth() auth: AuthContext | undefined, @Param('slug') slug: string, @Param('lessonId', ParseUUIDPipe) lessonId: string) {
    return this.learn.lesson(auth, slug, lessonId);
  }

  @Post('learn/courses/:id/enrol')
  @HttpCode(200)
  enrol(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string) {
    return this.learn.enrol(auth, id);
  }

  @Put('learn/lessons/:id/complete')
  complete(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string) {
    return this.learn.complete(auth, id, true);
  }

  @Delete('learn/lessons/:id/complete')
  uncomplete(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string) {
    return this.learn.complete(auth, id, false);
  }

  @Put('learn/lessons/:id/video')
  video(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(videoProgressSchema)) b: z.infer<typeof videoProgressSchema>) {
    return this.learn.video(auth, id, b);
  }

  @Perm('library.manage')
  @Get('admin/learn/videos')
  videos() {
    return this.learn.videos();
  }

  @Perm('library.manage')
  @Post('admin/learn/videos/check')
  @HttpCode(200)
  checkVideos(@Auth() auth: AuthContext, @ClientIp() ip?: string) {
    return this.learn.checkVideos(auth, ip);
  }

  @Perm('library.manage')
  @Post('admin/learn/demo-course')
  @HttpCode(200)
  demoCourse(@Auth() auth: AuthContext, @ClientIp() ip?: string) {
    return this.learn.demoCourse(auth, ip);
  }
}

/** AGI Learn (LMS). Separate from CoursesModule so the course rules stay in one place and the files do not import each other. */
@Module({ imports: [CoursesModule], controllers: [LearnController, LearnWorkController, LearnTeachController], providers: [LearnService, LearnWorkService, LearnTeachService], exports: [LearnService] })
export class LearnModule {}
