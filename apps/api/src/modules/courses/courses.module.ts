import { BadRequestException, Body, Controller, Delete, ForbiddenException, Get, HttpCode, HttpException, HttpStatus, Injectable, Module, NotFoundException, Param, ParseUUIDPipe, Post, Put, Query, Res, UnauthorizedException, UploadedFile, UseInterceptors } from '@nestjs/common';
import type { Response } from 'express';
import type { Course, CourseEnrolment, CourseLesson, CourseModule, Prisma } from '@prisma/client';
import { z } from 'zod';
import { COURSE_LEVELS, ROLE_PERMISSIONS, type Role, courseSchema, lessonSchema, moduleSchema, questionSchema, quizAnswersSchema, shortAnswerMatches, slugify, youtubeId } from '@agi/shared';
import { PrismaService } from '../../common/prisma.service';
import { AuditService } from '../../common/audit.service';
import { RateLimitService } from '../../common/rate-limit.service';
import { AnalyticsService } from '../../infra/analytics.service';
import { StorageService } from '../../infra/storage.service';
import { upload } from '../profiles/profiles.controller';
import { Auth, ClientIp, MaybeAuth, OptionalAuth, Perm, PermAny } from '../../common/decorators';
import { NotificationService } from '../../infra/notifications.service';
import { ZodPipe } from '../../common/zod.pipe';
import type { AuthContext } from '../../common/auth.types';
import { randomToken } from '../../common/crypto';
import { cleanHtml } from '../content/content.module';
import { toCsv } from '../reports/reports.module';
import { RecognitionModule } from '../recognition/recognition.module';
import { RecognitionService } from '../recognition/recognition.service';
import { M } from '../../i18n/messages';

const listSchema = z.object({ pillar: z.string().uuid().optional(), level: z.enum(COURSE_LEVELS).optional() });
export type Access = 'ok' | 'sign_in' | 'upgrade';
export type CourseWithParts = Course & { lessons: CourseLesson[]; modules: CourseModule[]; _count: { questions: number }; viewerTeaches?: boolean };

export const byOrder = { orderBy: [{ order: 'asc' as const }, { createdAt: 'asc' as const }] };
/** Lessons, modules and the number of final-quiz questions (questions of quiz lessons are not counted). */
export const courseParts = { lessons: byOrder, modules: byOrder, _count: { select: { questions: { where: { lessonId: null } } } } } satisfies Prisma.CourseInclude;

/** Lessons in reading order: by module, then by their order inside the module. Lessons outside a module come last. */
export function orderLessons<C extends { lessons: CourseLesson[]; modules: CourseModule[] }>(c: C): C {
  const rank = new Map(c.modules.map((m, i) => [m.id, i]));
  const at = (l: CourseLesson) => (l.moduleId && rank.has(l.moduleId) ? rank.get(l.moduleId)! : c.modules.length);
  return { ...c, lessons: [...c.lessons].sort((a, b) => at(a) - at(b) || a.order - b.order || a.createdAt.getTime() - b.createdAt.getTime()) };
}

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
    private readonly notify: NotificationService,
  ) {}

  access(c: Pick<Course, 'accessLevel'> & { viewerTeaches?: boolean }, auth?: AuthContext): Access {
    if (!auth) return 'sign_in';
    if (auth.permissions.has('library.manage') || c.viewerTeaches) return 'ok';
    if (c.accessLevel === 'explorer') return 'ok';
    return auth.entitlements.has('library.full') ? 'ok' : 'upgrade';
  }

  async load(where: Prisma.CourseWhereUniqueInput, auth?: AuthContext): Promise<CourseWithParts> {
    const c = await this.prisma.course.findUnique({ where, include: courseParts });
    if (!c) throw new NotFoundException({ title: M.courses.notFound });
    const viewerTeaches = await this.teaches(auth, c.id);
    // Drafts, courses in review and retired courses are visible to staff and the course's instructors only, so they can preview.
    if (c.status !== 'published' && !this.isAdmin(auth) && !viewerTeaches) throw new NotFoundException({ title: M.courses.notFound });
    return { ...orderLessons(c), viewerTeaches };
  }

  // Who may build and grade a course (LMS Phase 3): staff with library rights, or the course's own instructors.

  isAdmin(auth?: AuthContext): boolean {
    return !!auth?.permissions.has('library.manage');
  }

  async teaches(auth: AuthContext | undefined, courseId: string): Promise<boolean> {
    if (!auth?.permissions.has('courses.teach')) return false;
    return !!(await this.prisma.courseInstructor.findUnique({ where: { courseId_userId: { courseId, userId: auth.userId } } }));
  }

  /** Courses this person may manage: null means every course. */
  async managedCourseIds(auth: AuthContext): Promise<string[] | null> {
    if (this.isAdmin(auth)) return null;
    if (!auth.permissions.has('courses.teach')) return [];
    return (await this.prisma.courseInstructor.findMany({ where: { userId: auth.userId }, select: { courseId: true } })).map((r) => r.courseId);
  }

  /** Throws "not found" (rather than "forbidden") for a course one may not manage, so other courses are not revealed. */
  async assertManage(auth: AuthContext, courseId: string | null | undefined): Promise<string> {
    if (!courseId || !(this.isAdmin(auth) || (await this.teaches(auth, courseId)))) throw new NotFoundException({ title: M.courses.notFound });
    return courseId;
  }

  async courseOf(kind: 'lesson' | 'module' | 'question', id: string): Promise<string | null> {
    const row =
      kind === 'lesson'
        ? await this.prisma.courseLesson.findUnique({ where: { id }, select: { courseId: true } })
        : kind === 'module'
          ? await this.prisma.courseModule.findUnique({ where: { id }, select: { courseId: true } })
          : await this.prisma.courseQuestion.findUnique({ where: { id }, select: { courseId: true } });
    return row?.courseId ?? null;
  }

  /** Lessons this member has completed, from lesson_progress (AGI Learn Phase 1 moved it there from the enrolment). */
  async doneSet(userId: string, lessonIds: string[]): Promise<Set<string>> {
    if (!lessonIds.length) return new Set();
    const rows = await this.prisma.lessonProgress.findMany({ where: { userId, lessonId: { in: lessonIds }, completedAt: { not: null } }, select: { lessonId: true } });
    return new Set(rows.map((r) => r.lessonId));
  }

  guard(c: Course, auth?: AuthContext): asserts auth is AuthContext {
    const a = this.access(c, auth);
    if (a === 'sign_in') throw new UnauthorizedException({ title: M.courses.signInNeeded, code: 'unauthenticated' });
    if (a === 'upgrade') throw new ForbiddenException({ title: M.courses.locked, code: 'upgrade_required' });
  }

  /** Progress counts the required lessons; optional lessons still get their tick. */
  progress(c: CourseWithParts, e: CourseEnrolment | null, doneSet: Set<string>, certificateCode: string | null) {
    const required = c.lessons.filter((l) => l.required);
    const done = required.filter((l) => doneSet.has(l.id)).map((l) => l.id);
    const next = c.lessons.find((l) => !doneSet.has(l.id)) ?? null;
    const total = required.length;
    return {
      started: !!e,
      completedLessonIds: c.lessons.filter((l) => doneSet.has(l.id)).map((l) => l.id),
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

  card(c: CourseWithParts) {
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

  async certCode(userId: string, courseId: string) {
    const cert = await this.prisma.certificate.findFirst({ where: { userId, courseId, revokedAt: null }, select: { code: true } });
    return cert?.code ?? null;
  }

  async list(auth: AuthContext | undefined, q: z.infer<typeof listSchema>) {
    const rows = await this.prisma.course.findMany({
      where: { status: 'published', ...(q.pillar ? { pillarIds: { has: q.pillar } } : {}), ...(q.level ? { level: q.level } : {}) },
      orderBy: { publishedAt: 'desc' },
      include: courseParts,
      take: 100,
    });
    const enrols = auth ? await this.prisma.courseEnrolment.findMany({ where: { userId: auth.userId, courseId: { in: rows.map((r) => r.id) } } }) : [];
    const certs = auth ? await this.prisma.certificate.findMany({ where: { userId: auth.userId, courseId: { in: rows.map((r) => r.id) }, revokedAt: null }, select: { courseId: true, code: true } }) : [];
    const done = auth ? await this.doneSet(auth.userId, rows.flatMap((r) => r.lessons.map((l) => l.id))) : new Set<string>();
    return rows.map(orderLessons).map((c) => {
      const e = enrols.find((x) => x.courseId === c.id) ?? null;
      return { ...this.card(c), access: this.access(c, auth), progress: e ? this.progress(c, e, done, certs.find((x) => x.courseId === c.id)?.code ?? null) : null };
    });
  }

  async detail(auth: AuthContext | undefined, slug: string) {
    const c = await this.load({ slug }, auth);
    const e = auth ? await this.prisma.courseEnrolment.findUnique({ where: { courseId_userId: { courseId: c.id, userId: auth.userId } } }) : null;
    const progress = auth ? this.progress(c, e, await this.doneSet(auth.userId, c.lessons.map((l) => l.id)), await this.certCode(auth.userId, c.id)) : null;
    return {
      ...this.card(c),
      description: c.description,
      passMark: c.passMark,
      access: this.access(c, auth),
      lessons: c.lessons.map((l) => ({ id: l.id, title: l.title, minutes: l.minutes, hasVideo: !!l.videoUrl, hasNotes: !!l.notesKey })),
      progress,
    };
  }

  async enrol(c: Course, auth: AuthContext) {
    const existing = await this.prisma.courseEnrolment.findUnique({ where: { courseId_userId: { courseId: c.id, userId: auth.userId } } });
    if (existing) return existing;
    // Taking a course before it is published is a preview: kept apart from reports and never certified.
    const isPreview = c.status !== 'published';
    const e = await this.prisma.courseEnrolment.upsert({ where: { courseId_userId: { courseId: c.id, userId: auth.userId } }, create: { courseId: c.id, userId: auth.userId, isPreview }, update: {} });
    if (!isPreview) await this.analytics.track('course_started', auth.userId, { course: c.id });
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
      done: (await this.doneSet(auth.userId, [l.id])).has(l.id),
      hasQuiz: c._count.questions > 0,
    };
  }

  async start(auth: AuthContext, id: string) {
    const c = await this.load({ id }, auth);
    this.guard(c, auth);
    const e = await this.enrol(c, auth);
    return this.progress(c, e, await this.doneSet(auth.userId, c.lessons.map((l) => l.id)), await this.certCode(auth.userId, c.id));
  }

  async markDone(auth: AuthContext, id: string, lessonId: string, done: boolean) {
    const c = await this.load({ id }, auth);
    this.guard(c, auth);
    const lesson = c.lessons.find((l) => l.id === lessonId);
    if (!lesson) throw new NotFoundException({ title: M.courses.lessonNotFound });
    // Quiz and assignment lessons are completed by the work itself (a pass, or an approved grade), never by hand.
    if (done && lesson.kind === 'quiz') throw new BadRequestException({ title: M.courses.completesByQuiz });
    if (done && lesson.kind === 'assignment') throw new BadRequestException({ title: M.courses.completesByReview });
    const e = await this.enrol(c, auth);
    await this.setDone(auth.userId, lessonId, done);
    const updated = await this.prisma.courseEnrolment.update({ where: { id: e.id }, data: { lastLessonId: lessonId } });
    await this.maybeComplete(auth.userId, c, updated);
    return this.progress(c, await this.prisma.courseEnrolment.findUniqueOrThrow({ where: { id: e.id } }), await this.doneSet(auth.userId, c.lessons.map((l) => l.id)), await this.certCode(auth.userId, c.id));
  }

  async setDone(userId: string, lessonId: string, done: boolean) {
    const completedAt = done ? new Date() : null;
    await this.prisma.lessonProgress.upsert({
      where: { lessonId_userId: { lessonId, userId } },
      create: { lessonId, userId, completedAt },
      // Keep the first completion time when a lesson is marked complete again.
      update: done ? {} : { completedAt: null },
    });
    if (done) await this.prisma.lessonProgress.updateMany({ where: { lessonId, userId, completedAt: null }, data: { completedAt } });
  }

  /** Passed when every required lesson is done and, if the course has a quiz, the best score reaches the pass mark. Issues the certificate (if the course gives one) and CPD once. */
  async maybeComplete(userId: string, c: CourseWithParts, e: CourseEnrolment) {
    const required = c.lessons.filter((l) => l.required);
    // Already passed: an optional lesson done later can still meet a completion_all rule.
    if (e.passedAt) return void (await this.maybeCertify(userId, c));
    if (!required.length) return;
    const done = await this.doneSet(userId, required.map((l) => l.id));
    const allDone = required.every((l) => done.has(l.id));
    const quizOk = c._count.questions === 0 || (e.bestScore ?? 0) >= c.passMark;
    if (!allDone || !quizOk) return;
    const now = new Date();
    const claimed = await this.prisma.courseEnrolment.updateMany({ where: { id: e.id, passedAt: null }, data: { passedAt: now } });
    if (!claimed.count || e.isPreview) return;
    await this.rec.awardCpd(userId, c.cpdMinutes, 'course', c.id, c.title, now);
    await this.analytics.track('course_passed', userId, { course: c.id, score: e.bestScore ?? null });
    await this.maybeCertify(userId, c);
  }

  /**
   * Issues the course certificate when the course's rule is met (A-37): completion (the course is passed),
   * completion_all (passed and every optional lesson done too) or manual (staff issue it). Safe to call again.
   */
  async maybeCertify(userId: string, c: CourseWithParts) {
    if (!c.certificateEnabled || c.certificateRule === 'manual') return null;
    const e = await this.prisma.courseEnrolment.findUnique({ where: { courseId_userId: { courseId: c.id, userId } } });
    if (!e?.passedAt || e.isPreview) return null;
    if (c.certificateRule === 'completion_all') {
      const done = await this.doneSet(userId, c.lessons.map((l) => l.id));
      if (!c.lessons.every((l) => done.has(l.id))) return null;
    }
    return this.rec.issueCertificate(userId, 'course', c.title, { courseId: c.id }, c.cpdMinutes);
  }

  /** Staff issue a course certificate by hand (manual rule, or a learner who met the rule another way). Audited, with a reason. */
  async issueManually(actor: AuthContext, courseId: string, userId: string, reason: string, ip?: string) {
    const c = await this.prisma.course.findUnique({ where: { id: courseId } });
    if (!c) throw new NotFoundException({ title: M.courses.notFound });
    if (!c.certificateEnabled) throw new BadRequestException({ title: M.courses.noCertificate });
    const e = await this.prisma.courseEnrolment.findUnique({ where: { courseId_userId: { courseId, userId } } });
    if (!e || e.isPreview) throw new BadRequestException({ title: M.courses.notEnrolled });
    const cert = await this.rec.issueCertificate(userId, 'course', c.title, { courseId }, c.cpdMinutes);
    await this.audit.log({ actorId: actor.userId, action: 'certificate.issue_manual', entity: 'certificate', entityId: cert.id, after: { courseId, userId, reason }, ip });
    return { code: cert.code };
  }

  async quiz(auth: AuthContext | undefined, slug: string) {
    const c = await this.load({ slug }, auth);
    this.guard(c, auth);
    const e = await this.prisma.courseEnrolment.findUnique({ where: { courseId_userId: { courseId: c.id, userId: auth.userId } } });
    const p = this.progress(c, e, await this.doneSet(auth.userId, c.lessons.map((l) => l.id)), await this.certCode(auth.userId, c.id));
    const questions = await this.prisma.courseQuestion.findMany({ where: { courseId: c.id, lessonId: null }, ...byOrder });
    // The right answers are only shown once the member has passed.
    return {
      course: { id: c.id, slug: c.slug, title: c.title, passMark: c.passMark },
      progress: p,
      questions: questions.map((q) => ({
        id: q.id,
        type: q.type,
        prompt: q.prompt,
        options: q.options,
        ...(p.passedAt ? { correctIndex: q.correctIndex, acceptedAnswers: q.acceptedAnswers, explanation: q.explanation } : {}),
      })),
    };
  }

  async submitQuiz(auth: AuthContext, id: string, answers: (number | string)[]) {
    const c = await this.load({ id }, auth);
    this.guard(c, auth);
    const questions = await this.prisma.courseQuestion.findMany({ where: { courseId: c.id, lessonId: null }, ...byOrder });
    if (!questions.length) throw new BadRequestException({ title: M.courses.noQuiz });
    const e = await this.prisma.courseEnrolment.findUnique({ where: { courseId_userId: { courseId: c.id, userId: auth.userId } } });
    if (!e || !this.progress(c, e, await this.doneSet(auth.userId, c.lessons.map((l) => l.id)), null).quizOpen) throw new BadRequestException({ title: M.courses.quizNotYet });
    if (answers.length !== questions.length) throw new BadRequestException({ title: M.courses.wrongCount });
    if (!(await this.rl.hit(`quiz:${auth.userId}:${c.id}`, 10, 3600))) throw new HttpException({ title: M.courses.tooManyAttempts }, HttpStatus.TOO_MANY_REQUESTS);
    // Short answers in the final quiz always have accepted answers, so the whole quiz is marked straight away.
    const right = questions.map((q, i) => (q.type === 'short' ? shortAnswerMatches(answers[i], q.acceptedAnswers) : answers[i] === q.correctIndex));
    const score = Math.round((right.filter(Boolean).length / questions.length) * 100);
    const passed = score >= c.passMark;
    const chosen = answers.map((a) => (typeof a === 'number' ? a : -1));
    const written = Object.fromEntries(questions.flatMap((q, i) => (typeof answers[i] === 'string' ? [[q.id, answers[i]]] : [])));
    await this.prisma.courseAttempt.create({ data: { courseId: c.id, userId: auth.userId, answers: chosen, written, score, passed } });
    const updated = await this.prisma.courseEnrolment.update({ where: { id: e.id }, data: { bestScore: Math.max(score, e.bestScore ?? 0) } });
    await this.analytics.track('quiz_submitted', auth.userId, { course: c.id, score, passed });
    await this.maybeComplete(auth.userId, c, updated);
    const showAnswers = passed || !!updated.passedAt;
    return {
      score,
      passed,
      passMark: c.passMark,
      results: questions.map((q, i) => ({ id: q.id, correct: right[i], ...(showAnswers ? { correctIndex: q.correctIndex, acceptedAnswers: q.acceptedAnswers, explanation: q.explanation } : {}) })),
      certificateCode: await this.certCode(auth.userId, c.id),
    };
  }

  async mine(auth: AuthContext) {
    const enrols = await this.prisma.courseEnrolment.findMany({
      where: { userId: auth.userId, course: { status: 'published' } },
      include: { course: { include: courseParts } },
      orderBy: { updatedAt: 'desc' },
    });
    const certs = await this.prisma.certificate.findMany({ where: { userId: auth.userId, courseId: { in: enrols.map((e) => e.courseId) }, revokedAt: null }, select: { courseId: true, code: true } });
    const done = await this.doneSet(auth.userId, enrols.flatMap((e) => e.course.lessons.map((l) => l.id)));
    return enrols.map((e) => {
      const c = orderLessons(e.course);
      return { ...this.card(c), progress: this.progress(c, e, done, certs.find((x) => x.courseId === e.courseId)?.code ?? null) };
    });
  }

  // Staff

  async adminList(auth: AuthContext) {
    const ids = await this.managedCourseIds(auth);
    const rows = await this.prisma.course.findMany({ where: ids ? { id: { in: ids } } : {}, orderBy: { createdAt: 'desc' }, include: { _count: { select: { lessons: true, questions: true, enrolments: true } } }, take: 300 });
    const passed = await this.prisma.courseEnrolment.groupBy({ by: ['courseId'], where: { passedAt: { not: null }, isPreview: false, ...(ids ? { courseId: { in: ids } } : {}) }, _count: true });
    return rows.map(({ _count, ...c }) => ({ ...c, lessons: _count.lessons, questions: _count.questions, learners: _count.enrolments, passed: passed.find((p) => p.courseId === c.id)?._count ?? 0 }));
  }

  async adminOne(id: string) {
    const c = await this.prisma.course.findUnique({ where: { id }, include: { lessons: byOrder, modules: byOrder, questions: byOrder } });
    if (!c) throw new NotFoundException({ title: M.courses.notFound });
    const o = orderLessons(c);
    return {
      ...o,
      coverUrl: c.coverKey ? await this.storage.signedUrl(c.coverKey, 3600) : null,
      lessons: o.lessons.map((l) => ({ ...l, youtubeUrl: l.youtubeId ? `https://www.youtube.com/watch?v=${l.youtubeId}` : '' })),
      questions: c.questions.map((q) => ({ ...q, correctAnswer: q.correctIndex + 1 })),
    };
  }

  async upsert(actor: AuthContext, id: string | null, input: z.infer<typeof courseSchema>, ip?: string) {
    if (id) await this.assertManage(actor, id);
    const before = id ? await this.prisma.course.findUnique({ where: { id }, include: { _count: { select: { lessons: true } } } }) : null;
    if (id && !before) throw new NotFoundException({ title: M.courses.notFound });
    if (!this.isAdmin(actor)) {
      // Instructors build and send for review; staff publish, retire, and set who can take the course and its CPD hours (A-35).
      const fromStatus = before?.status ?? 'draft';
      const teachable = ['draft', 'review'];
      if (input.status !== fromStatus && !(teachable.includes(fromStatus) && teachable.includes(input.status))) throw new ForbiddenException({ title: M.courses.instructorStatus });
      if (input.accessLevel !== (before?.accessLevel ?? 'explorer') || input.cpdMinutes !== (before?.cpdMinutes ?? 0)) throw new ForbiddenException({ title: M.courses.instructorField });
    }
    if (input.status === 'published' && !before?._count.lessons) throw new BadRequestException({ title: M.courses.publishNeedsLesson });
    const data = {
      ...input,
      description: cleanHtml(input.description),
      publishedAt: input.status === 'published' ? (before?.publishedAt ?? new Date()) : before?.publishedAt ?? null,
    };
    const c = before
      ? await this.prisma.course.update({ where: { id: before.id }, data })
      : await this.prisma.course.create({ data: { ...data, slug: `${slugify(input.title).slice(0, 60)}-${randomToken(3).toLowerCase().replace(/[^a-z0-9]/g, 'x')}`, createdBy: actor.userId } });
    // An instructor who creates a course teaches it.
    if (!before && !this.isAdmin(actor)) await this.prisma.courseInstructor.create({ data: { courseId: c.id, userId: actor.userId } });
    await this.audit.log({ actorId: actor.userId, action: id ? 'course.update' : 'course.create', entity: 'course', entityId: c.id, before: before ?? undefined, after: c, ip });
    if (c.status === 'review' && before?.status !== 'review') await this.tellReviewers(actor, c);
    return c;
  }

  /** Lets library staff know a course is waiting to be published. */
  private async tellReviewers(actor: AuthContext, c: Course) {
    const roles = (Object.keys(ROLE_PERMISSIONS) as Role[]).filter((r) => ROLE_PERMISSIONS[r].includes('library.manage'));
    const staff = await this.prisma.userRole.findMany({ where: { role: { in: roles }, user: { status: 'active' } }, select: { userId: true }, distinct: ['userId'] });
    const me = await this.prisma.memberProfile.findUnique({ where: { userId: actor.userId }, select: { firstName: true, lastName: true } });
    const name = me ? `${me.firstName} ${me.lastName}`.trim() : 'An instructor';
    for (const s of staff) {
      if (s.userId === actor.userId) continue;
      await this.notify.notify(s.userId, { category: 'account', type: 'course_review', title: M.courses.sentForReviewTitle, body: M.courses.sentForReviewBody(name, c.title), link: `/admin/courses/${c.id}` });
    }
  }

  // Instructors of a course (assigned by staff with library rights).

  async instructorList(courseId: string) {
    const rows = await this.prisma.courseInstructor.findMany({
      where: { courseId },
      orderBy: { createdAt: 'asc' },
      include: { user: { select: { email: true, profile: { select: { firstName: true, lastName: true } } } } },
    });
    return rows.map((r) => ({ userId: r.userId, name: r.user.profile ? `${r.user.profile.firstName} ${r.user.profile.lastName}`.trim() : '', email: r.user.email, addedAt: r.createdAt }));
  }

  /** People who may be made instructors: they hold the Instructor role (granted by a super administrator). */
  async instructorCandidates() {
    const rows = await this.prisma.userRole.findMany({
      where: { role: 'instructor', user: { status: 'active' } },
      distinct: ['userId'],
      include: { user: { select: { email: true, profile: { select: { firstName: true, lastName: true } } } } },
    });
    return rows.map((r) => ({ userId: r.userId, name: r.user.profile ? `${r.user.profile.firstName} ${r.user.profile.lastName}`.trim() : '', email: r.user.email }));
  }

  async addInstructor(actor: AuthContext, courseId: string, userId: string, reason: string, ip?: string) {
    const c = await this.prisma.course.findUnique({ where: { id: courseId } });
    if (!c) throw new NotFoundException({ title: M.courses.notFound });
    const role = await this.prisma.userRole.findFirst({ where: { userId, role: 'instructor', user: { status: 'active' } } });
    if (!role) throw new BadRequestException({ title: M.courses.notInstructor });
    await this.prisma.courseInstructor.upsert({ where: { courseId_userId: { courseId, userId } }, create: { courseId, userId }, update: {} });
    await this.audit.log({ actorId: actor.userId, action: 'course.instructor_add', entity: 'course', entityId: courseId, after: { userId, reason }, ip });
    await this.notify.notify(userId, { category: 'account', type: 'course_instructor', title: M.courses.instructorAddedTitle, body: M.courses.instructorAdded(c.title), link: `/admin/courses/${courseId}` });
    return this.instructorList(courseId);
  }

  async removeInstructor(actor: AuthContext, courseId: string, userId: string, reason: string, ip?: string) {
    await this.prisma.courseInstructor.deleteMany({ where: { courseId, userId } });
    await this.audit.log({ actorId: actor.userId, action: 'course.instructor_remove', entity: 'course', entityId: courseId, after: { userId, reason }, ip });
    return this.instructorList(courseId);
  }

  async upsertLesson(actor: AuthContext, courseId: string | null, lessonId: string | null, input: z.infer<typeof lessonSchema>, ip?: string) {
    const { youtubeUrl, moduleId, ...rest } = input;
    const yt = youtubeId(youtubeUrl);
    const data = {
      ...rest,
      kind: yt && rest.kind === 'text' ? 'video' : rest.kind,
      body: cleanHtml(rest.body),
      videoSummary: cleanHtml(rest.videoSummary),
      videoUrl: rest.videoUrl || null,
      videoMb: rest.videoUrl ? (rest.videoMb ?? null) : null,
      youtubeId: yt,
      // Quiz and assignment settings are kept only on lessons of that kind.
      passMark: rest.kind === 'quiz' || rest.kind === 'assignment' ? (rest.passMark ?? null) : null,
      maxAttempts: rest.kind === 'quiz' ? (rest.maxAttempts ?? null) : null,
      timeLimitMinutes: rest.kind === 'quiz' ? (rest.timeLimitMinutes ?? null) : null,
      submissionTypes: rest.kind === 'assignment' ? (rest.submissionTypes.length ? [...new Set(rest.submissionTypes)] : ['text']) : [],
      dueAt: rest.kind === 'assignment' && rest.dueAt ? new Date(rest.dueAt) : null,
      // A rubric sets the maximum points itself (its total), so a separate maximum is kept only without one.
      maxPoints: rest.kind === 'assignment' && !rest.rubric.length ? (rest.maxPoints ?? null) : null,
      rubric: (rest.kind === 'assignment' ? rest.rubric : []) as Prisma.InputJsonValue,
      allowResubmit: rest.kind === 'assignment' ? rest.allowResubmit : true,
    };
    let l: CourseLesson;
    if (lessonId) {
      const before = await this.prisma.courseLesson.findUnique({ where: { id: lessonId } });
      if (!before) throw new NotFoundException({ title: M.courses.lessonNotFound });
      const mod = moduleId !== undefined ? await this.moduleFor(before.courseId, moduleId) : before.moduleId;
      // A new or changed video is checked again on the next video check.
      const videoReset = before.youtubeId !== yt ? { videoStatus: null, videoCheckedAt: null } : {};
      l = await this.prisma.courseLesson.update({ where: { id: lessonId }, data: { ...data, ...videoReset, moduleId: mod } });
    } else {
      if (!(await this.prisma.course.findUnique({ where: { id: courseId! } }))) throw new NotFoundException({ title: M.courses.notFound });
      l = await this.prisma.courseLesson.create({ data: { ...data, courseId: courseId!, moduleId: await this.moduleFor(courseId!, moduleId) } });
    }
    await this.audit.log({ actorId: actor.userId, action: lessonId ? 'course_lesson.update' : 'course_lesson.create', entity: 'course_lesson', entityId: l.id, after: { courseId: l.courseId, title: l.title, order: l.order }, ip });
    return l;
  }

  /** The module a lesson goes into: the one asked for (it must belong to the course), else the course's first module, created if needed. */
  private async moduleFor(courseId: string, moduleId: string | null | undefined): Promise<string> {
    if (moduleId) {
      const m = await this.prisma.courseModule.findFirst({ where: { id: moduleId, courseId } });
      if (!m) throw new BadRequestException({ title: M.courses.moduleNotFound });
      return m.id;
    }
    const first = await this.prisma.courseModule.findFirst({ where: { courseId }, ...byOrder });
    return (first ?? (await this.prisma.courseModule.create({ data: { courseId, title: M.courses.defaultModule } }))).id;
  }

  async upsertModule(actor: AuthContext, courseId: string | null, moduleId: string | null, input: z.infer<typeof moduleSchema>, ip?: string) {
    let m: CourseModule;
    if (moduleId) {
      if (!(await this.prisma.courseModule.findUnique({ where: { id: moduleId } }))) throw new NotFoundException({ title: M.courses.moduleNotFound });
      m = await this.prisma.courseModule.update({ where: { id: moduleId }, data: input });
    } else {
      if (!(await this.prisma.course.findUnique({ where: { id: courseId! } }))) throw new NotFoundException({ title: M.courses.notFound });
      m = await this.prisma.courseModule.create({ data: { ...input, courseId: courseId! } });
    }
    await this.audit.log({ actorId: actor.userId, action: moduleId ? 'course_module.update' : 'course_module.create', entity: 'course_module', entityId: m.id, after: { courseId: m.courseId, title: m.title, order: m.order }, ip });
    return m;
  }

  /** A module can be removed once it is empty, so no lesson is lost by accident. */
  async removeModule(actor: AuthContext, moduleId: string, ip?: string) {
    const m = await this.prisma.courseModule.findUnique({ where: { id: moduleId }, include: { _count: { select: { lessons: true } } } });
    if (!m) throw new NotFoundException({ title: M.courses.moduleNotFound });
    if (m._count.lessons) throw new BadRequestException({ title: M.courses.moduleNotEmpty });
    await this.prisma.courseModule.delete({ where: { id: moduleId } });
    await this.audit.log({ actorId: actor.userId, action: 'course_module.delete', entity: 'course_module', entityId: moduleId, before: { courseId: m.courseId, title: m.title }, ip });
    return { ok: true };
  }

  /** Upload or replace the course cover image (JPEG, PNG or WebP, up to 3 MB). */
  async attachCover(actor: AuthContext, courseId: string, file: Express.Multer.File | undefined, ip?: string) {
    if (!file) throw new BadRequestException({ title: M.courses.chooseCover });
    const c = await this.prisma.course.findUnique({ where: { id: courseId } });
    if (!c) throw new NotFoundException({ title: M.courses.notFound });
    const err = this.storage.validate('cover', file.mimetype, file.buffer);
    if (err) throw new BadRequestException({ title: err });
    const key = await this.storage.put('cover', null, file.mimetype, file.buffer, file.mimetype.split('/')[1].replace('jpeg', 'jpg'));
    await this.prisma.course.update({ where: { id: courseId }, data: { coverKey: key } });
    if (c.coverKey) await this.storage.remove(c.coverKey);
    await this.audit.log({ actorId: actor.userId, action: 'course.cover', entity: 'course', entityId: courseId, after: { bytes: file.size }, ip });
    return { coverUrl: await this.storage.signedUrl(key, 3600) };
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
    const { correctAnswer, lessonId, type, options, acceptedAnswers, ...rest } = input;
    // A question goes into a quiz lesson of the same course, or into the course's final quiz.
    const owner = questionId ? await this.prisma.courseQuestion.findUnique({ where: { id: questionId }, select: { courseId: true } }) : { courseId: courseId! };
    if (!owner) throw new NotFoundException();
    if (lessonId) {
      const l = await this.prisma.courseLesson.findFirst({ where: { id: lessonId, courseId: owner.courseId, kind: 'quiz' } });
      if (!l) throw new BadRequestException({ title: M.courses.notQuizLesson });
    }
    const data = {
      ...rest,
      type,
      lessonId: lessonId || null,
      // True or false questions always offer the same two answers; short answers offer none.
      options: type === 'choice' ? options : type === 'true_false' ? [M.courses.trueLabel, M.courses.falseLabel] : [],
      correctIndex: type === 'short' ? 0 : correctAnswer - 1,
      acceptedAnswers: type === 'short' ? [...new Set(acceptedAnswers.map((a) => a.trim()).filter(Boolean))] : [],
    };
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
    const c = await this.prisma.course.findUnique({ where: { id: courseId }, include: { lessons: { where: { required: true }, select: { id: true } } } });
    if (!c) throw new NotFoundException({ title: M.courses.notFound });
    const ids = new Set(c.lessons.map((l) => l.id));
    const doneRows = await this.prisma.lessonProgress.groupBy({ by: ['userId'], where: { lessonId: { in: [...ids] }, completedAt: { not: null } }, _count: true });
    const rows = await this.prisma.courseEnrolment.findMany({
      where: { courseId, isPreview: false },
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
      lessonsDone: doneRows.find((d) => d.userId === e.userId)?._count ?? 0,
      lessonsTotal: ids.size,
      attempts: attempts.find((a) => a.userId === e.userId)?._count ?? 0,
      bestScore: e.bestScore,
      passedAt: e.passedAt,
      certificateCode: certs.find((x) => x.userId === e.userId && !x.revokedAt)?.code ?? null,
    }));
  }
}

const instructorSchema = z.object({ userId: z.string().uuid(), reason: z.string().trim().min(3).max(500) });
const reasonSchema = z.object({ reason: z.string().trim().min(3).max(500) });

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

  @PermAny('library.manage', 'courses.teach')
  @Get('admin/courses')
  adminList(@Auth() auth: AuthContext) {
    return this.courses.adminList(auth);
  }

  @PermAny('library.manage', 'courses.teach')
  @Post('admin/courses')
  create(@Auth() auth: AuthContext, @Body(new ZodPipe(courseSchema)) b: z.infer<typeof courseSchema>, @ClientIp() ip?: string) {
    return this.courses.upsert(auth, null, b, ip);
  }

  @PermAny('library.manage', 'courses.teach')
  @Get('admin/courses/:id')
  async adminOne(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string) {
    await this.courses.assertManage(auth, id);
    return { ...(await this.courses.adminOne(id)), canPublish: this.courses.isAdmin(auth) };
  }

  @PermAny('library.manage', 'courses.teach')
  @Put('admin/courses/:id')
  update(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(courseSchema)) b: z.infer<typeof courseSchema>, @ClientIp() ip?: string) {
    return this.courses.upsert(auth, id, b, ip);
  }

  @PermAny('library.manage', 'courses.teach')
  @Post('admin/courses/:id/modules')
  async addModule(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(moduleSchema)) b: z.infer<typeof moduleSchema>, @ClientIp() ip?: string) {
    await this.courses.assertManage(auth, id);
    return this.courses.upsertModule(auth, id, null, b, ip);
  }

  @PermAny('library.manage', 'courses.teach')
  @Put('admin/course-modules/:id')
  async editModule(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(moduleSchema)) b: z.infer<typeof moduleSchema>, @ClientIp() ip?: string) {
    await this.courses.assertManage(auth, await this.courses.courseOf('module', id));
    return this.courses.upsertModule(auth, null, id, b, ip);
  }

  @PermAny('library.manage', 'courses.teach')
  @Delete('admin/course-modules/:id')
  async removeModule(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @ClientIp() ip?: string) {
    await this.courses.assertManage(auth, await this.courses.courseOf('module', id));
    return this.courses.removeModule(auth, id, ip);
  }

  @PermAny('library.manage', 'courses.teach')
  @Post('admin/courses/:id/cover')
  @UseInterceptors(upload(3))
  async addCover(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @UploadedFile() file?: Express.Multer.File, @ClientIp() ip?: string) {
    await this.courses.assertManage(auth, id);
    return this.courses.attachCover(auth, id, file, ip);
  }

  @PermAny('library.manage', 'courses.teach')
  @Get('admin/courses/:id/lessons')
  async lessons(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string) {
    await this.courses.assertManage(auth, id);
    return (await this.courses.adminOne(id)).lessons;
  }

  @PermAny('library.manage', 'courses.teach')
  @Post('admin/courses/:id/lessons')
  async addLesson(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(lessonSchema)) b: z.infer<typeof lessonSchema>, @ClientIp() ip?: string) {
    await this.courses.assertManage(auth, id);
    return this.courses.upsertLesson(auth, id, null, b, ip);
  }

  @PermAny('library.manage', 'courses.teach')
  @Put('admin/course-lessons/:id')
  async editLesson(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(lessonSchema)) b: z.infer<typeof lessonSchema>, @ClientIp() ip?: string) {
    await this.courses.assertManage(auth, await this.courses.courseOf('lesson', id));
    return this.courses.upsertLesson(auth, null, id, b, ip);
  }

  @PermAny('library.manage', 'courses.teach')
  @Delete('admin/course-lessons/:id')
  async removeLesson(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @ClientIp() ip?: string) {
    await this.courses.assertManage(auth, await this.courses.courseOf('lesson', id));
    return this.courses.removeLesson(auth, id, ip);
  }

  @PermAny('library.manage', 'courses.teach')
  @Post('admin/course-lessons/:id/notes')
  @UseInterceptors(upload(5))
  async addNotes(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @UploadedFile() file?: Express.Multer.File, @ClientIp() ip?: string) {
    await this.courses.assertManage(auth, await this.courses.courseOf('lesson', id));
    return this.courses.attachNotes(auth, id, file, ip);
  }

  @PermAny('library.manage', 'courses.teach')
  @Delete('admin/course-lessons/:id/notes')
  async removeNotes(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @ClientIp() ip?: string) {
    await this.courses.assertManage(auth, await this.courses.courseOf('lesson', id));
    return this.courses.removeNotes(auth, id, ip);
  }

  @PermAny('library.manage', 'courses.teach')
  @Get('admin/courses/:id/questions')
  async questions(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string) {
    await this.courses.assertManage(auth, id);
    return (await this.courses.adminOne(id)).questions;
  }

  @PermAny('library.manage', 'courses.teach')
  @Post('admin/courses/:id/questions')
  async addQuestion(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(questionSchema)) b: z.infer<typeof questionSchema>, @ClientIp() ip?: string) {
    await this.courses.assertManage(auth, id);
    return this.courses.upsertQuestion(auth, id, null, b, ip);
  }

  @PermAny('library.manage', 'courses.teach')
  @Put('admin/course-questions/:id')
  async editQuestion(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(questionSchema)) b: z.infer<typeof questionSchema>, @ClientIp() ip?: string) {
    await this.courses.assertManage(auth, await this.courses.courseOf('question', id));
    return this.courses.upsertQuestion(auth, null, id, b, ip);
  }

  @PermAny('library.manage', 'courses.teach')
  @Delete('admin/course-questions/:id')
  async removeQuestion(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @ClientIp() ip?: string) {
    await this.courses.assertManage(auth, await this.courses.courseOf('question', id));
    return this.courses.removeQuestion(auth, id, ip);
  }

  /** Who teaches the course. Staff only: instructors cannot add or remove other instructors. */
  @Perm('library.manage')
  @Get('admin/courses/:id/instructors')
  instructors(@Param('id', ParseUUIDPipe) id: string) {
    return this.courses.instructorList(id);
  }

  @Perm('library.manage')
  @Get('admin/learn/instructor-candidates')
  candidates() {
    return this.courses.instructorCandidates();
  }

  @Perm('library.manage')
  @Post('admin/courses/:id/instructors')
  addInstructor(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(instructorSchema)) b: z.infer<typeof instructorSchema>, @ClientIp() ip?: string) {
    return this.courses.addInstructor(auth, id, b.userId, b.reason, ip);
  }

  @Perm('library.manage')
  @Delete('admin/courses/:id/instructors/:userId')
  removeInstructor(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Param('userId', ParseUUIDPipe) userId: string, @Body(new ZodPipe(reasonSchema)) b: z.infer<typeof reasonSchema>, @ClientIp() ip?: string) {
    return this.courses.removeInstructor(auth, id, userId, b.reason, ip);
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
