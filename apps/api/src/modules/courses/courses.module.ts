import { BadRequestException, Body, Controller, Delete, ForbiddenException, Get, HttpCode, HttpException, HttpStatus, Injectable, Module, NotFoundException, Param, ParseUUIDPipe, Post, Put, Query, Res, UnauthorizedException, UploadedFile, UseInterceptors } from '@nestjs/common';
import type { Response } from 'express';
import type { Course, CourseEnrolment, CourseLesson, Prisma } from '@prisma/client';
import { z } from 'zod';
import { COURSE_LEVELS, courseSchema, lessonSchema, questionSchema, quizAnswersSchema, slugify } from '@agi/shared';
import { PrismaService } from '../../common/prisma.service';
import { AuditService } from '../../common/audit.service';
import { RateLimitService } from '../../common/rate-limit.service';
import { AnalyticsService } from '../../infra/analytics.service';
import { StorageService } from '../../infra/storage.service';
import { upload } from '../profiles/profiles.controller';
import { Auth, ClientIp, MaybeAuth, OptionalAuth, Perm } from '../../common/decorators';
import { ZodPipe } from '../../common/zod.pipe';
import type { AuthContext } from '../../common/auth.types';
import { randomToken } from '../../common/crypto';
import { cleanHtml } from '../content/content.module';
import { toCsv } from '../reports/reports.module';
import { RecognitionModule } from '../recognition/recognition.module';
import { RecognitionService } from '../recognition/recognition.service';
import { M } from '../../i18n/messages';

const listSchema = z.object({ pillar: z.string().uuid().optional(), level: z.enum(COURSE_LEVELS).optional() });
type Access = 'ok' | 'sign_in' | 'upgrade';
type CourseWithParts = Course & { lessons: CourseLesson[]; _count: { questions: number } };

const byOrder = { orderBy: [{ order: 'asc' as const }, { createdAt: 'asc' as const }] };

/** Short courses with lessons, a quiz, saved progress and a certificate on Verify (Phase 4, see docs/PHASE4-LEARNING-PLAN.md). */
@Injectable()
export class CoursesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly rl: RateLimitService,
    private readonly analytics: AnalyticsService,
    private readonly rec: RecognitionService,
    private readonly storage: StorageService,
  ) {}

  access(c: Pick<Course, 'accessLevel'>, auth?: AuthContext): Access {
    if (!auth) return 'sign_in';
    if (auth.permissions.has('library.manage')) return 'ok';
    if (c.accessLevel === 'explorer') return 'ok';
    return auth.entitlements.has('library.full') ? 'ok' : 'upgrade';
  }

  private async load(where: Prisma.CourseWhereUniqueInput, auth?: AuthContext): Promise<CourseWithParts> {
    const c = await this.prisma.course.findUnique({ where, include: { lessons: byOrder, _count: { select: { questions: true } } } });
    // Drafts and retired courses are visible to staff only, so they can preview before publishing.
    if (!c || (c.status !== 'published' && !auth?.permissions.has('library.manage'))) throw new NotFoundException({ title: M.courses.notFound });
    return c;
  }

  private guard(c: Course, auth?: AuthContext): asserts auth is AuthContext {
    const a = this.access(c, auth);
    if (a === 'sign_in') throw new UnauthorizedException({ title: M.courses.signInNeeded, code: 'unauthenticated' });
    if (a === 'upgrade') throw new ForbiddenException({ title: M.courses.locked, code: 'upgrade_required' });
  }

  private progress(c: CourseWithParts, e: CourseEnrolment | null, certificateCode: string | null) {
    const ids = new Set(c.lessons.map((l) => l.id));
    const done = (e?.completedLessonIds ?? []).filter((id) => ids.has(id));
    const next = c.lessons.find((l) => !done.includes(l.id)) ?? null;
    const total = c.lessons.length;
    return {
      started: !!e,
      completedLessonIds: done,
      done: done.length,
      total,
      percent: total ? Math.round((done.length / total) * 100) : 0,
      nextLessonId: next?.id ?? null,
      lastLessonId: e?.lastLessonId ?? null,
      quizOpen: total > 0 && done.length === total && c._count.questions > 0,
      bestScore: e?.bestScore ?? null,
      passedAt: e?.passedAt ?? null,
      certificateCode,
    };
  }

  private card(c: CourseWithParts) {
    return {
      id: c.id,
      slug: c.slug,
      title: c.title,
      summary: c.summary,
      level: c.level,
      pillarIds: c.pillarIds,
      accessLevel: c.accessLevel,
      estimatedMinutes: c.estimatedMinutes,
      cpdMinutes: c.cpdMinutes,
      lessonCount: c.lessons.length,
      questionCount: c._count.questions,
      status: c.status,
    };
  }

  private async certCode(userId: string, courseId: string) {
    const cert = await this.prisma.certificate.findFirst({ where: { userId, courseId, revokedAt: null }, select: { code: true } });
    return cert?.code ?? null;
  }

  async list(auth: AuthContext | undefined, q: z.infer<typeof listSchema>) {
    const rows = await this.prisma.course.findMany({
      where: { status: 'published', ...(q.pillar ? { pillarIds: { has: q.pillar } } : {}), ...(q.level ? { level: q.level } : {}) },
      orderBy: { publishedAt: 'desc' },
      include: { lessons: byOrder, _count: { select: { questions: true } } },
      take: 100,
    });
    const enrols = auth ? await this.prisma.courseEnrolment.findMany({ where: { userId: auth.userId, courseId: { in: rows.map((r) => r.id) } } }) : [];
    const certs = auth ? await this.prisma.certificate.findMany({ where: { userId: auth.userId, courseId: { in: rows.map((r) => r.id) }, revokedAt: null }, select: { courseId: true, code: true } }) : [];
    return rows.map((c) => {
      const e = enrols.find((x) => x.courseId === c.id) ?? null;
      return { ...this.card(c), access: this.access(c, auth), progress: e ? this.progress(c, e, certs.find((x) => x.courseId === c.id)?.code ?? null) : null };
    });
  }

  async detail(auth: AuthContext | undefined, slug: string) {
    const c = await this.load({ slug }, auth);
    const e = auth ? await this.prisma.courseEnrolment.findUnique({ where: { courseId_userId: { courseId: c.id, userId: auth.userId } } }) : null;
    const progress = auth ? this.progress(c, e, await this.certCode(auth.userId, c.id)) : null;
    return {
      ...this.card(c),
      description: c.description,
      passMark: c.passMark,
      access: this.access(c, auth),
      lessons: c.lessons.map((l) => ({ id: l.id, title: l.title, minutes: l.minutes, hasVideo: !!l.videoUrl, hasNotes: !!l.notesKey })),
      progress,
    };
  }

  private async enrol(c: Course, auth: AuthContext) {
    const existing = await this.prisma.courseEnrolment.findUnique({ where: { courseId_userId: { courseId: c.id, userId: auth.userId } } });
    if (existing) return existing;
    const e = await this.prisma.courseEnrolment.upsert({ where: { courseId_userId: { courseId: c.id, userId: auth.userId } }, create: { courseId: c.id, userId: auth.userId }, update: {} });
    await this.analytics.track('course_started', auth.userId, { course: c.id });
    return e;
  }

  async lesson(auth: AuthContext | undefined, slug: string, lessonId: string) {
    const c = await this.load({ slug }, auth);
    this.guard(c, auth);
    const i = c.lessons.findIndex((l) => l.id === lessonId);
    if (i < 0) throw new NotFoundException({ title: M.courses.lessonNotFound });
    const l = c.lessons[i];
    const e = await this.enrol(c, auth);
    await this.prisma.courseEnrolment.update({ where: { id: e.id }, data: { lastLessonId: l.id } });
    return {
      course: { id: c.id, slug: c.slug, title: c.title },
      lesson: { id: l.id, title: l.title, body: l.body, minutes: l.minutes, videoUrl: l.videoUrl, videoMb: l.videoMb },
      // A short-lived download link, only for members who can open the course.
      notes: l.notesKey ? { url: await this.storage.signedUrl(l.notesKey, 600, true), bytes: l.notesBytes ?? 0 } : null,
      index: i,
      total: c.lessons.length,
      prevId: c.lessons[i - 1]?.id ?? null,
      nextId: c.lessons[i + 1]?.id ?? null,
      done: e.completedLessonIds.includes(l.id),
      hasQuiz: c._count.questions > 0,
    };
  }

  async start(auth: AuthContext, id: string) {
    const c = await this.load({ id }, auth);
    this.guard(c, auth);
    const e = await this.enrol(c, auth);
    return this.progress(c, e, await this.certCode(auth.userId, c.id));
  }

  async markDone(auth: AuthContext, id: string, lessonId: string, done: boolean) {
    const c = await this.load({ id }, auth);
    this.guard(c, auth);
    if (!c.lessons.some((l) => l.id === lessonId)) throw new NotFoundException({ title: M.courses.lessonNotFound });
    const e = await this.enrol(c, auth);
    const set = new Set(e.completedLessonIds);
    if (done) set.add(lessonId);
    else set.delete(lessonId);
    const updated = await this.prisma.courseEnrolment.update({ where: { id: e.id }, data: { completedLessonIds: [...set], lastLessonId: lessonId } });
    await this.maybeComplete(auth.userId, c, updated);
    return this.progress(c, await this.prisma.courseEnrolment.findUniqueOrThrow({ where: { id: e.id } }), await this.certCode(auth.userId, c.id));
  }

  /** Passed when every lesson is done and, if the course has a quiz, the best score reaches the pass mark. Issues the certificate and CPD once. */
  private async maybeComplete(userId: string, c: CourseWithParts, e: CourseEnrolment) {
    if (e.passedAt || !c.lessons.length) return;
    const ids = new Set(c.lessons.map((l) => l.id));
    const allDone = [...ids].every((id) => e.completedLessonIds.includes(id));
    const quizOk = c._count.questions === 0 || (e.bestScore ?? 0) >= c.passMark;
    if (!allDone || !quizOk) return;
    const now = new Date();
    const claimed = await this.prisma.courseEnrolment.updateMany({ where: { id: e.id, passedAt: null }, data: { passedAt: now } });
    if (!claimed.count) return;
    await this.rec.issueCertificate(userId, 'course', c.title, { courseId: c.id }, c.cpdMinutes);
    await this.rec.awardCpd(userId, c.cpdMinutes, 'course', c.id, c.title, now);
    await this.analytics.track('course_passed', userId, { course: c.id, score: e.bestScore ?? null });
  }

  async quiz(auth: AuthContext | undefined, slug: string) {
    const c = await this.load({ slug }, auth);
    this.guard(c, auth);
    const e = await this.prisma.courseEnrolment.findUnique({ where: { courseId_userId: { courseId: c.id, userId: auth.userId } } });
    const p = this.progress(c, e, await this.certCode(auth.userId, c.id));
    const questions = await this.prisma.courseQuestion.findMany({ where: { courseId: c.id }, ...byOrder });
    // The right answers are only shown once the member has passed.
    return {
      course: { id: c.id, slug: c.slug, title: c.title, passMark: c.passMark },
      progress: p,
      questions: questions.map((q) => ({ id: q.id, prompt: q.prompt, options: q.options, ...(p.passedAt ? { correctIndex: q.correctIndex, explanation: q.explanation } : {}) })),
    };
  }

  async submitQuiz(auth: AuthContext, id: string, answers: number[]) {
    const c = await this.load({ id }, auth);
    this.guard(c, auth);
    const questions = await this.prisma.courseQuestion.findMany({ where: { courseId: c.id }, ...byOrder });
    if (!questions.length) throw new BadRequestException({ title: M.courses.noQuiz });
    const e = await this.prisma.courseEnrolment.findUnique({ where: { courseId_userId: { courseId: c.id, userId: auth.userId } } });
    if (!this.progress(c, e, null).quizOpen || !e) throw new BadRequestException({ title: M.courses.quizNotYet });
    if (answers.length !== questions.length) throw new BadRequestException({ title: M.courses.wrongCount });
    if (!(await this.rl.hit(`quiz:${auth.userId}:${c.id}`, 10, 3600))) throw new HttpException({ title: M.courses.tooManyAttempts }, HttpStatus.TOO_MANY_REQUESTS);
    const right = questions.map((q, i) => answers[i] === q.correctIndex);
    const score = Math.round((right.filter(Boolean).length / questions.length) * 100);
    const passed = score >= c.passMark;
    await this.prisma.courseAttempt.create({ data: { courseId: c.id, userId: auth.userId, answers, score, passed } });
    const updated = await this.prisma.courseEnrolment.update({ where: { id: e.id }, data: { bestScore: Math.max(score, e.bestScore ?? 0) } });
    await this.analytics.track('quiz_submitted', auth.userId, { course: c.id, score, passed });
    await this.maybeComplete(auth.userId, c, updated);
    const showAnswers = passed || !!updated.passedAt;
    return {
      score,
      passed,
      passMark: c.passMark,
      results: questions.map((q, i) => ({ id: q.id, correct: right[i], ...(showAnswers ? { correctIndex: q.correctIndex, explanation: q.explanation } : {}) })),
      certificateCode: await this.certCode(auth.userId, c.id),
    };
  }

  async mine(auth: AuthContext) {
    const enrols = await this.prisma.courseEnrolment.findMany({
      where: { userId: auth.userId, course: { status: 'published' } },
      include: { course: { include: { lessons: byOrder, _count: { select: { questions: true } } } } },
      orderBy: { updatedAt: 'desc' },
    });
    const certs = await this.prisma.certificate.findMany({ where: { userId: auth.userId, courseId: { in: enrols.map((e) => e.courseId) }, revokedAt: null }, select: { courseId: true, code: true } });
    return enrols.map((e) => ({ ...this.card(e.course), progress: this.progress(e.course, e, certs.find((x) => x.courseId === e.courseId)?.code ?? null) }));
  }

  // Staff

  async adminList() {
    const rows = await this.prisma.course.findMany({ orderBy: { createdAt: 'desc' }, include: { _count: { select: { lessons: true, questions: true, enrolments: true } } }, take: 300 });
    const passed = await this.prisma.courseEnrolment.groupBy({ by: ['courseId'], where: { passedAt: { not: null } }, _count: true });
    return rows.map(({ _count, ...c }) => ({ ...c, lessons: _count.lessons, questions: _count.questions, learners: _count.enrolments, passed: passed.find((p) => p.courseId === c.id)?._count ?? 0 }));
  }

  async adminOne(id: string) {
    const c = await this.prisma.course.findUnique({ where: { id }, include: { lessons: byOrder, questions: byOrder } });
    if (!c) throw new NotFoundException({ title: M.courses.notFound });
    return { ...c, questions: c.questions.map((q) => ({ ...q, correctAnswer: q.correctIndex + 1 })) };
  }

  async upsert(actor: AuthContext, id: string | null, input: z.infer<typeof courseSchema>, ip?: string) {
    const before = id ? await this.prisma.course.findUnique({ where: { id }, include: { _count: { select: { lessons: true } } } }) : null;
    if (id && !before) throw new NotFoundException({ title: M.courses.notFound });
    if (input.status === 'published' && !before?._count.lessons) throw new BadRequestException({ title: M.courses.publishNeedsLesson });
    const data = {
      ...input,
      description: cleanHtml(input.description),
      publishedAt: input.status === 'published' ? (before?.publishedAt ?? new Date()) : before?.publishedAt ?? null,
    };
    const c = before
      ? await this.prisma.course.update({ where: { id: before.id }, data })
      : await this.prisma.course.create({ data: { ...data, slug: `${slugify(input.title).slice(0, 60)}-${randomToken(3).toLowerCase().replace(/[^a-z0-9]/g, 'x')}`, createdBy: actor.userId } });
    await this.audit.log({ actorId: actor.userId, action: id ? 'course.update' : 'course.create', entity: 'course', entityId: c.id, before: before ?? undefined, after: c, ip });
    return c;
  }

  async upsertLesson(actor: AuthContext, courseId: string | null, lessonId: string | null, input: z.infer<typeof lessonSchema>, ip?: string) {
    const data = { ...input, body: cleanHtml(input.body), videoUrl: input.videoUrl || null, videoMb: input.videoUrl ? (input.videoMb ?? null) : null };
    let l: CourseLesson;
    if (lessonId) {
      const before = await this.prisma.courseLesson.findUnique({ where: { id: lessonId } });
      if (!before) throw new NotFoundException({ title: M.courses.lessonNotFound });
      l = await this.prisma.courseLesson.update({ where: { id: lessonId }, data });
    } else {
      if (!(await this.prisma.course.findUnique({ where: { id: courseId! } }))) throw new NotFoundException({ title: M.courses.notFound });
      l = await this.prisma.courseLesson.create({ data: { ...data, courseId: courseId! } });
    }
    await this.audit.log({ actorId: actor.userId, action: lessonId ? 'course_lesson.update' : 'course_lesson.create', entity: 'course_lesson', entityId: l.id, after: { courseId: l.courseId, title: l.title, order: l.order }, ip });
    return l;
  }

  /** Upload or replace a lesson's PDF notes. The old file is removed. Audited. */
  async attachNotes(actor: AuthContext, lessonId: string, file: Express.Multer.File | undefined, ip?: string) {
    if (!file) throw new BadRequestException({ title: M.courses.chooseNotes });
    const l = await this.prisma.courseLesson.findUnique({ where: { id: lessonId } });
    if (!l) throw new NotFoundException({ title: M.courses.lessonNotFound });
    const err = this.storage.validate('notes', file.mimetype, file.buffer);
    if (err) throw new BadRequestException({ title: err });
    const key = await this.storage.put('notes', null, file.mimetype, file.buffer, 'pdf');
    const updated = await this.prisma.courseLesson.update({ where: { id: lessonId }, data: { notesKey: key, notesBytes: file.size } });
    if (l.notesKey) await this.storage.remove(l.notesKey);
    await this.audit.log({ actorId: actor.userId, action: 'course_lesson.notes', entity: 'course_lesson', entityId: lessonId, after: { bytes: file.size }, ip });
    return { notesBytes: updated.notesBytes };
  }

  async removeNotes(actor: AuthContext, lessonId: string, ip?: string) {
    const l = await this.prisma.courseLesson.findUnique({ where: { id: lessonId } });
    if (!l) throw new NotFoundException({ title: M.courses.lessonNotFound });
    if (l.notesKey) {
      await this.prisma.courseLesson.update({ where: { id: lessonId }, data: { notesKey: null, notesBytes: null } });
      await this.storage.remove(l.notesKey);
      await this.audit.log({ actorId: actor.userId, action: 'course_lesson.notes_delete', entity: 'course_lesson', entityId: lessonId, ip });
    }
    return { ok: true };
  }

  async removeLesson(actor: AuthContext, lessonId: string, ip?: string) {
    const l = await this.prisma.courseLesson.findUnique({ where: { id: lessonId }, include: { course: { include: { _count: { select: { lessons: true } } } } } });
    if (!l) throw new NotFoundException({ title: M.courses.lessonNotFound });
    if (l.course.status === 'published' && l.course._count.lessons <= 1) throw new BadRequestException({ title: M.courses.publishNeedsLesson });
    await this.prisma.courseLesson.delete({ where: { id: lessonId } });
    if (l.notesKey) await this.storage.remove(l.notesKey);
    await this.audit.log({ actorId: actor.userId, action: 'course_lesson.delete', entity: 'course_lesson', entityId: lessonId, before: { courseId: l.courseId, title: l.title }, ip });
    return { ok: true };
  }

  async upsertQuestion(actor: AuthContext, courseId: string | null, questionId: string | null, input: z.infer<typeof questionSchema>, ip?: string) {
    const { correctAnswer, ...rest } = input;
    const data = { ...rest, correctIndex: correctAnswer - 1 };
    const q = questionId
      ? await this.prisma.courseQuestion.update({ where: { id: questionId }, data })
      : await this.prisma.courseQuestion.create({ data: { ...data, courseId: courseId! } });
    await this.audit.log({ actorId: actor.userId, action: questionId ? 'course_question.update' : 'course_question.create', entity: 'course_question', entityId: q.id, after: { courseId: q.courseId, prompt: q.prompt }, ip });
    return { ...q, correctAnswer };
  }

  async removeQuestion(actor: AuthContext, questionId: string, ip?: string) {
    const q = await this.prisma.courseQuestion.findUnique({ where: { id: questionId } });
    if (!q) throw new NotFoundException();
    await this.prisma.courseQuestion.delete({ where: { id: questionId } });
    await this.audit.log({ actorId: actor.userId, action: 'course_question.delete', entity: 'course_question', entityId: questionId, before: { courseId: q.courseId, prompt: q.prompt }, ip });
    return { ok: true };
  }

  async learners(courseId: string) {
    const c = await this.prisma.course.findUnique({ where: { id: courseId }, include: { lessons: { select: { id: true } } } });
    if (!c) throw new NotFoundException({ title: M.courses.notFound });
    const ids = new Set(c.lessons.map((l) => l.id));
    const rows = await this.prisma.courseEnrolment.findMany({
      where: { courseId },
      orderBy: { startedAt: 'desc' },
      include: { user: { select: { email: true, profile: { select: { firstName: true, lastName: true } } } } },
      take: 2000,
    });
    const attempts = await this.prisma.courseAttempt.groupBy({ by: ['userId'], where: { courseId }, _count: true });
    const certs = await this.prisma.certificate.findMany({ where: { courseId }, select: { userId: true, code: true, revokedAt: true } });
    return rows.map((e) => ({
      id: e.id,
      userId: e.userId,
      name: `${e.user.profile?.firstName ?? ''} ${e.user.profile?.lastName ?? ''}`.trim(),
      email: e.user.email,
      startedAt: e.startedAt,
      lessonsDone: e.completedLessonIds.filter((id) => ids.has(id)).length,
      lessonsTotal: ids.size,
      attempts: attempts.find((a) => a.userId === e.userId)?._count ?? 0,
      bestScore: e.bestScore,
      passedAt: e.passedAt,
      certificateCode: certs.find((x) => x.userId === e.userId && !x.revokedAt)?.code ?? null,
    }));
  }
}

@Controller()
export class CoursesController {
  constructor(
    private readonly courses: CoursesService,
    private readonly audit: AuditService,
  ) {}

  @OptionalAuth()
  @Get('courses')
  list(@MaybeAuth() auth: AuthContext | undefined, @Query(new ZodPipe(listSchema)) q: z.infer<typeof listSchema>) {
    return this.courses.list(auth, q);
  }

  @Get('me/courses')
  mine(@Auth() auth: AuthContext) {
    return this.courses.mine(auth);
  }

  @OptionalAuth()
  @Get('courses/:slug')
  detail(@MaybeAuth() auth: AuthContext | undefined, @Param('slug') slug: string) {
    return this.courses.detail(auth, slug);
  }

  @OptionalAuth()
  @Get('courses/:slug/lessons/:lessonId')
  lesson(@MaybeAuth() auth: AuthContext | undefined, @Param('slug') slug: string, @Param('lessonId', ParseUUIDPipe) lessonId: string) {
    return this.courses.lesson(auth, slug, lessonId);
  }

  @OptionalAuth()
  @Get('courses/:slug/quiz')
  quiz(@MaybeAuth() auth: AuthContext | undefined, @Param('slug') slug: string) {
    return this.courses.quiz(auth, slug);
  }

  @Post('courses/:id/start')
  @HttpCode(200)
  start(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string) {
    return this.courses.start(auth, id);
  }

  @Put('courses/:id/lessons/:lessonId/done')
  done(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Param('lessonId', ParseUUIDPipe) lessonId: string) {
    return this.courses.markDone(auth, id, lessonId, true);
  }

  @Delete('courses/:id/lessons/:lessonId/done')
  undone(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Param('lessonId', ParseUUIDPipe) lessonId: string) {
    return this.courses.markDone(auth, id, lessonId, false);
  }

  @Post('courses/:id/quiz')
  @HttpCode(200)
  submit(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(quizAnswersSchema)) b: z.infer<typeof quizAnswersSchema>) {
    return this.courses.submitQuiz(auth, id, b.answers);
  }

  @Perm('library.manage')
  @Get('admin/courses')
  adminList() {
    return this.courses.adminList();
  }

  @Perm('library.manage')
  @Post('admin/courses')
  create(@Auth() auth: AuthContext, @Body(new ZodPipe(courseSchema)) b: z.infer<typeof courseSchema>, @ClientIp() ip?: string) {
    return this.courses.upsert(auth, null, b, ip);
  }

  @Perm('library.manage')
  @Get('admin/courses/:id')
  adminOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.courses.adminOne(id);
  }

  @Perm('library.manage')
  @Put('admin/courses/:id')
  update(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(courseSchema)) b: z.infer<typeof courseSchema>, @ClientIp() ip?: string) {
    return this.courses.upsert(auth, id, b, ip);
  }

  @Perm('library.manage')
  @Get('admin/courses/:id/lessons')
  async lessons(@Param('id', ParseUUIDPipe) id: string) {
    return (await this.courses.adminOne(id)).lessons;
  }

  @Perm('library.manage')
  @Post('admin/courses/:id/lessons')
  addLesson(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(lessonSchema)) b: z.infer<typeof lessonSchema>, @ClientIp() ip?: string) {
    return this.courses.upsertLesson(auth, id, null, b, ip);
  }

  @Perm('library.manage')
  @Put('admin/course-lessons/:id')
  editLesson(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(lessonSchema)) b: z.infer<typeof lessonSchema>, @ClientIp() ip?: string) {
    return this.courses.upsertLesson(auth, null, id, b, ip);
  }

  @Perm('library.manage')
  @Delete('admin/course-lessons/:id')
  removeLesson(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @ClientIp() ip?: string) {
    return this.courses.removeLesson(auth, id, ip);
  }

  @Perm('library.manage')
  @Post('admin/course-lessons/:id/notes')
  @UseInterceptors(upload(5))
  addNotes(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @UploadedFile() file?: Express.Multer.File, @ClientIp() ip?: string) {
    return this.courses.attachNotes(auth, id, file, ip);
  }

  @Perm('library.manage')
  @Delete('admin/course-lessons/:id/notes')
  removeNotes(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @ClientIp() ip?: string) {
    return this.courses.removeNotes(auth, id, ip);
  }

  @Perm('library.manage')
  @Get('admin/courses/:id/questions')
  async questions(@Param('id', ParseUUIDPipe) id: string) {
    return (await this.courses.adminOne(id)).questions;
  }

  @Perm('library.manage')
  @Post('admin/courses/:id/questions')
  addQuestion(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(questionSchema)) b: z.infer<typeof questionSchema>, @ClientIp() ip?: string) {
    return this.courses.upsertQuestion(auth, id, null, b, ip);
  }

  @Perm('library.manage')
  @Put('admin/course-questions/:id')
  editQuestion(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(questionSchema)) b: z.infer<typeof questionSchema>, @ClientIp() ip?: string) {
    return this.courses.upsertQuestion(auth, null, id, b, ip);
  }

  @Perm('library.manage')
  @Delete('admin/course-questions/:id')
  removeQuestion(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @ClientIp() ip?: string) {
    return this.courses.removeQuestion(auth, id, ip);
  }

  /** Shows names and emails, so it needs member access as well as course access. */
  @Perm('library.manage', 'members.read')
  @Get('admin/courses/:id/learners')
  learners(@Param('id', ParseUUIDPipe) id: string) {
    return this.courses.learners(id);
  }

  /** Learner list as CSV. Contains names and emails, so the download is audited. */
  @Perm('library.manage', 'members.read')
  @Get('admin/courses/:id/learners.csv')
  async learnersCsv(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Res() res: Response, @ClientIp() ip?: string) {
    const rows = await this.courses.learners(id);
    await this.audit.log({ actorId: auth.userId, action: 'export', entity: 'course_learners', entityId: id, after: { rows: rows.length }, ip });
    const out = rows.map((r) => ({
      name: r.name,
      email: r.email,
      started: r.startedAt.toISOString().slice(0, 10),
      lessons_done: `${r.lessonsDone} of ${r.lessonsTotal}`,
      quiz_attempts: r.attempts,
      best_score: r.bestScore ?? '',
      passed: r.passedAt ? r.passedAt.toISOString().slice(0, 10) : '',
      certificate: r.certificateCode ?? '',
    }));
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="course-learners-${new Date().toISOString().slice(0, 10)}.csv"`);
    res.send('\uFEFF' + toCsv(out));
  }
}

@Module({ imports: [RecognitionModule], controllers: [CoursesController], providers: [CoursesService], exports: [CoursesService] })
export class CoursesModule {}
