import { BadRequestException, Body, Controller, Get, HttpCode, Injectable, NotFoundException, Param, ParseUUIDPipe, Post, Put, Res } from '@nestjs/common';
import type { Response } from 'express';
import { z } from 'zod';
import { assignmentMaxPoints, manualCertificateSchema, outlineOrderSchema, questionOrderSchema } from '@agi/shared';
import { PrismaService } from '../../common/prisma.service';
import { AuditService } from '../../common/audit.service';
import { Auth, ClientIp, Perm, PermAny } from '../../common/decorators';
import { ZodPipe } from '../../common/zod.pipe';
import type { AuthContext } from '../../common/auth.types';
import { toCsv } from '../reports/reports.module';
import { CoursesService, byOrder, orderLessons } from './courses.module';
import { learnerName } from './learn-work';
import { M } from '../../i18n/messages';

/** A learner with no activity for this many days, who has not passed, counts as stopped at their last lesson. */
export const STOPPED_AFTER_DAYS = 14;
const DAY = 86_400_000;

type Cell = { score: number | null; passed: boolean; attempts: number; pending?: boolean } | { status: string; grade: number | null; max: number; version: number };

/**
 * AGI Learn Phase 3, the teaching side: the outline order for the course builder, the gradebook and its CSV,
 * course reports and certificates issued by hand. Instructors reach only the courses they teach; preview
 * enrolments (staff trying a draft) are left out of every number.
 */
@Injectable()
export class LearnTeachService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly courses: CoursesService,
  ) {}

  /** Saves a new order from the builder in one go. The ids sent must be exactly the course's modules and lessons. */
  async reorder(actor: AuthContext, courseId: string, input: z.infer<typeof outlineOrderSchema>, ip?: string) {
    await this.courses.assertManage(actor, courseId);
    const [modules, lessons] = await Promise.all([
      this.prisma.courseModule.findMany({ where: { courseId }, select: { id: true } }),
      this.prisma.courseLesson.findMany({ where: { courseId }, select: { id: true } }),
    ]);
    const same = (a: string[], b: string[]) => a.length === b.length && new Set(a).size === a.length && a.every((x) => b.includes(x));
    const moduleIds = modules.map((m) => m.id);
    if (!same(input.modules, moduleIds) || !same(input.lessons.map((l) => l.id), lessons.map((l) => l.id)) || input.lessons.some((l) => l.moduleId && !moduleIds.includes(l.moduleId)))
      throw new BadRequestException({ title: M.courses.reorderMismatch });
    const place = new Map<string | null, number>();
    await this.prisma.$transaction([
      ...input.modules.map((id, i) => this.prisma.courseModule.update({ where: { id }, data: { order: i } })),
      ...input.lessons.map((l) => {
        const n = place.get(l.moduleId) ?? 0;
        place.set(l.moduleId, n + 1);
        return this.prisma.courseLesson.update({ where: { id: l.id }, data: { moduleId: l.moduleId, order: n } });
      }),
    ]);
    await this.audit.log({ actorId: actor.userId, action: 'course.reorder', entity: 'course', entityId: courseId, after: input, ip });
    return this.courses.adminOne(courseId);
  }

  async reorderQuestions(actor: AuthContext, courseId: string, input: z.infer<typeof questionOrderSchema>, ip?: string) {
    await this.courses.assertManage(actor, courseId);
    const qs = await this.prisma.courseQuestion.findMany({ where: { courseId, lessonId: input.lessonId }, select: { id: true } });
    const ids = qs.map((q) => q.id);
    if (ids.length !== input.ids.length || new Set(input.ids).size !== ids.length || !input.ids.every((id) => ids.includes(id))) throw new BadRequestException({ title: M.courses.reorderMismatch });
    await this.prisma.$transaction(input.ids.map((id, i) => this.prisma.courseQuestion.update({ where: { id }, data: { order: i } })));
    await this.audit.log({ actorId: actor.userId, action: 'course.questions_reorder', entity: 'course', entityId: courseId, after: input, ip });
    return (await this.courses.adminOne(courseId)).questions;
  }

  private async course(courseId: string) {
    const c = await this.prisma.course.findUnique({ where: { id: courseId }, include: { lessons: byOrder, modules: byOrder, _count: { select: { questions: { where: { lessonId: null } } } } } });
    if (!c) throw new NotFoundException({ title: M.courses.notFound });
    return orderLessons(c);
  }

  /**
   * One row per learner, one column per graded item: each quiz lesson (best score), each assignment (latest status and grade)
   * and the final quiz. Staff with member access also see emails; instructors see names only.
   */
  async gradebook(auth: AuthContext, courseId: string) {
    await this.courses.assertManage(auth, courseId);
    const c = await this.course(courseId);
    const withEmail = this.courses.isAdmin(auth) && auth.permissions.has('members.read');
    const items = [
      ...c.lessons
        .filter((l) => l.kind === 'quiz' || l.kind === 'assignment')
        .map((l) => ({ id: l.id, kind: l.kind as 'quiz' | 'assignment', title: l.title, ...(l.kind === 'assignment' ? { maxPoints: assignmentMaxPoints(l) } : {}) })),
      ...(c._count.questions ? [{ id: 'final', kind: 'final' as const, title: M.courses.finalQuiz }] : []),
    ];
    const enrols = await this.prisma.courseEnrolment.findMany({
      where: { courseId, isPreview: false },
      orderBy: { startedAt: 'asc' },
      take: 2000,
      include: { user: { select: { email: true, profile: { select: { firstName: true, lastName: true } } } } },
    });
    const userIds = enrols.map((e) => e.userId);
    const quizIds = items.filter((i) => i.kind === 'quiz').map((i) => i.id);
    const taskIds = items.filter((i) => i.kind === 'assignment').map((i) => i.id);
    const required = c.lessons.filter((l) => l.required).map((l) => l.id);
    const [quiz, tasks, finals, done, certs] = await Promise.all([
      quizIds.length ? this.prisma.quizAttempt.findMany({ where: { lessonId: { in: quizIds }, userId: { in: userIds }, submittedAt: { not: null } }, select: { lessonId: true, userId: true, score: true, passed: true, needsMarking: true } }) : [],
      taskIds.length
        ? this.prisma.assignmentSubmission.findMany({ where: { lessonId: { in: taskIds }, userId: { in: userIds }, status: { notIn: ['draft', 'replaced'] } }, orderBy: { version: 'desc' }, select: { lessonId: true, userId: true, status: true, grade: true, version: true } })
        : [],
      this.prisma.courseAttempt.groupBy({ by: ['userId'], where: { courseId, userId: { in: userIds } }, _count: true }),
      this.prisma.lessonProgress.groupBy({ by: ['userId'], where: { lessonId: { in: required }, userId: { in: userIds }, completedAt: { not: null } }, _count: true }),
      this.prisma.certificate.findMany({ where: { courseId, revokedAt: null }, select: { userId: true, code: true } }),
    ]);
    const rows = enrols.map((e) => {
      const cells: Record<string, Cell | null> = {};
      for (const it of items) {
        if (it.kind === 'quiz') {
          const mine = quiz.filter((a) => a.lessonId === it.id && a.userId === e.userId);
          const scored = mine.filter((a) => a.score != null);
          cells[it.id] = mine.length
            ? { score: scored.length ? Math.max(...scored.map((a) => a.score ?? 0)) : null, passed: mine.some((a) => a.passed), attempts: mine.length, pending: mine.some((a) => a.needsMarking) }
            : null;
        } else if (it.kind === 'assignment') {
          const s = tasks.find((t) => t.lessonId === it.id && t.userId === e.userId);
          cells[it.id] = s ? { status: s.status, grade: s.grade, max: it.maxPoints ?? 100, version: s.version } : null;
        } else {
          const n = finals.find((f) => f.userId === e.userId)?._count ?? 0;
          cells[it.id] = n ? { score: e.bestScore, passed: (e.bestScore ?? 0) >= c.passMark, attempts: n } : null;
        }
      }
      const d = done.find((x) => x.userId === e.userId)?._count ?? 0;
      return {
        userId: e.userId,
        name: withEmail ? `${e.user.profile?.firstName ?? ''} ${e.user.profile?.lastName ?? ''}`.trim() || e.user.email : learnerName(e.user),
        email: withEmail ? e.user.email : null,
        startedAt: e.startedAt,
        lastActiveAt: e.updatedAt,
        done: d,
        total: required.length,
        percent: required.length ? Math.round((d / required.length) * 100) : 0,
        passedAt: e.passedAt,
        certificateCode: certs.find((x) => x.userId === e.userId)?.code ?? null,
        cells,
      };
    });
    return {
      course: { id: c.id, title: c.title, slug: c.slug, status: c.status, passMark: c.passMark, certificateEnabled: c.certificateEnabled, certificateRule: c.certificateRule },
      items,
      rows,
      canIssue: this.courses.isAdmin(auth) && c.certificateEnabled,
    };
  }

  async gradebookCsv(auth: AuthContext, courseId: string, ip?: string) {
    const g = await this.gradebook(auth, courseId);
    await this.audit.log({ actorId: auth.userId, action: 'export', entity: 'course_gradebook', entityId: courseId, after: { rows: g.rows.length, emails: g.rows.some((r) => r.email) }, ip });
    const cell = (v: Cell | null) => (!v ? '' : 'status' in v ? `${M.courses.statusLabel(v.status)}${v.grade != null ? ` (${M.courses.points(v.grade, v.max)})` : ''}` : `${v.score ?? ''}${v.passed ? ' passed' : ''}${'pending' in v && v.pending ? ` (${M.courses.toMarkShort})` : ''}`);
    const out = g.rows.map((r) => ({
      name: r.name,
      ...(r.email !== null ? { email: r.email } : {}),
      started: r.startedAt.toISOString().slice(0, 10),
      last_active: r.lastActiveAt.toISOString().slice(0, 10),
      progress_percent: r.percent,
      ...Object.fromEntries(g.items.map((it, i) => [`${i + 1}. ${it.title}`, cell(r.cells[it.id])])),
      passed: r.passedAt ? r.passedAt.toISOString().slice(0, 10) : '',
      certificate: r.certificateCode ?? '',
    }));
    return { name: `gradebook-${g.course.slug}-${new Date().toISOString().slice(0, 10)}.csv`, csv: '\uFEFF' + toCsv(out) };
  }

  /** Course report: enrolments over time, completion, quiz scores and where learners stop. */
  async report(auth: AuthContext, courseId: string) {
    await this.courses.assertManage(auth, courseId);
    const c = await this.course(courseId);
    const now = Date.now();
    const enrols = await this.prisma.courseEnrolment.findMany({ where: { courseId, isPreview: false }, select: { userId: true, startedAt: true, updatedAt: true, passedAt: true, lastLessonId: true, bestScore: true } });
    const userIds = enrols.map((e) => e.userId);
    const lessonIds = c.lessons.map((l) => l.id);
    const [progress, quiz, finals] = await Promise.all([
      this.prisma.lessonProgress.groupBy({ by: ['lessonId'], where: { lessonId: { in: lessonIds }, userId: { in: userIds }, completedAt: { not: null } }, _count: true }),
      this.prisma.quizAttempt.findMany({ where: { lessonId: { in: lessonIds }, userId: { in: userIds }, submittedAt: { not: null }, score: { not: null } }, select: { lessonId: true, userId: true, score: true, passed: true } }),
      this.prisma.courseAttempt.findMany({ where: { courseId, userId: { in: userIds } }, select: { userId: true, score: true, passed: true } }),
    ]);
    // Twelve weeks, oldest first, each starting on a Monday (UTC).
    const monday = new Date(now);
    monday.setUTCHours(0, 0, 0, 0);
    monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
    const weeks = Array.from({ length: 12 }, (_, i) => {
      const start = monday.getTime() - (11 - i) * 7 * DAY;
      const end = start + 7 * DAY;
      const inWeek = (d: Date | null) => !!d && d.getTime() >= start && d.getTime() < end;
      return { weekStart: new Date(start).toISOString().slice(0, 10), enrolled: enrols.filter((e) => inWeek(e.startedAt)).length, passed: enrols.filter((e) => inWeek(e.passedAt)).length };
    });
    const summarise = (rows: { userId: string; score: number | null; passed: boolean | null }[]) => {
      const best = new Map<string, { score: number; passed: boolean }>();
      for (const r of rows) {
        const b = best.get(r.userId);
        best.set(r.userId, { score: Math.max(b?.score ?? 0, r.score ?? 0), passed: !!(b?.passed || r.passed) });
      }
      const learners = [...best.values()];
      return {
        attempts: rows.length,
        learners: learners.length,
        averageBest: learners.length ? Math.round(learners.reduce((n, b) => n + b.score, 0) / learners.length) : null,
        passRate: learners.length ? Math.round((learners.filter((b) => b.passed).length / learners.length) * 100) : null,
      };
    };
    const quizzes = [
      ...c.lessons.filter((l) => l.kind === 'quiz').map((l) => ({ id: l.id, title: l.title, ...summarise(quiz.filter((q) => q.lessonId === l.id)) })),
      ...(c._count.questions ? [{ id: 'final', title: M.courses.finalQuiz, ...summarise(finals) }] : []),
    ];
    const stopped = enrols.filter((e) => !e.passedAt && now - e.updatedAt.getTime() >= STOPPED_AFTER_DAYS * DAY);
    const moduleTitle = new Map(c.modules.map((m) => [m.id, m.title]));
    const lessons = c.lessons.map((l) => ({
      id: l.id,
      title: l.title,
      kind: l.kind,
      required: l.required,
      module: l.moduleId ? (moduleTitle.get(l.moduleId) ?? null) : null,
      completed: progress.find((p) => p.lessonId === l.id)?._count ?? 0,
      stoppedHere: stopped.filter((e) => e.lastLessonId === l.id).length,
    }));
    const passed = enrols.filter((e) => e.passedAt).length;
    return {
      course: { id: c.id, title: c.title, slug: c.slug, status: c.status },
      stoppedAfterDays: STOPPED_AFTER_DAYS,
      totals: {
        enrolled: enrols.length,
        last30Days: enrols.filter((e) => now - e.startedAt.getTime() < 30 * DAY).length,
        active30Days: enrols.filter((e) => now - e.updatedAt.getTime() < 30 * DAY).length,
        passed,
        completionRate: enrols.length ? Math.round((passed / enrols.length) * 100) : null,
        stopped: stopped.length,
      },
      weeks,
      quizzes,
      lessons,
    };
  }

  /** Overview of every course one manages, with the work waiting for review. */
  async overview(auth: AuthContext) {
    const ids = await this.courses.managedCourseIds(auth);
    const courses = await this.prisma.course.findMany({ where: ids ? { id: { in: ids } } : {}, orderBy: { updatedAt: 'desc' }, take: 300, select: { id: true, title: true, slug: true, status: true, isDemo: true } });
    const courseIds = courses.map((c) => c.id);
    const [enrols, waiting, toMark] = await Promise.all([
      this.prisma.courseEnrolment.groupBy({ by: ['courseId'], where: { courseId: { in: courseIds }, isPreview: false }, _count: true, _avg: { bestScore: true } }),
      this.prisma.assignmentSubmission.findMany({ where: { status: 'submitted', lesson: { courseId: { in: courseIds } } }, select: { lesson: { select: { courseId: true } } } }),
      this.prisma.quizAttempt.findMany({ where: { needsMarking: true, lesson: { courseId: { in: courseIds } } }, select: { lesson: { select: { courseId: true } } } }),
    ]);
    const passed = await this.prisma.courseEnrolment.groupBy({ by: ['courseId'], where: { courseId: { in: courseIds }, isPreview: false, passedAt: { not: null } }, _count: true });
    return courses.map((c) => {
      const n = enrols.find((e) => e.courseId === c.id);
      const p = passed.find((e) => e.courseId === c.id)?._count ?? 0;
      return {
        ...c,
        enrolled: n?._count ?? 0,
        passed: p,
        completionRate: n?._count ? Math.round((p / n._count) * 100) : null,
        averageBestScore: n?._avg.bestScore != null ? Math.round(n._avg.bestScore) : null,
        toReview: [...waiting, ...toMark].filter((w) => w.lesson.courseId === c.id).length,
      };
    });
  }

  issue(actor: AuthContext, courseId: string, input: z.infer<typeof manualCertificateSchema>, ip?: string) {
    return this.courses.issueManually(actor, courseId, input.userId, input.reason, ip);
  }
}

@Controller()
export class LearnTeachController {
  constructor(private readonly teach: LearnTeachService) {}

  @PermAny('library.manage', 'courses.teach')
  @Put('admin/courses/:id/outline')
  reorder(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(outlineOrderSchema)) b: z.infer<typeof outlineOrderSchema>, @ClientIp() ip?: string) {
    return this.teach.reorder(auth, id, b, ip);
  }

  @PermAny('library.manage', 'courses.teach')
  @Put('admin/courses/:id/questions/order')
  reorderQuestions(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(questionOrderSchema)) b: z.infer<typeof questionOrderSchema>, @ClientIp() ip?: string) {
    return this.teach.reorderQuestions(auth, id, b, ip);
  }

  @PermAny('library.manage', 'courses.teach')
  @Get('admin/learn/overview')
  overview(@Auth() auth: AuthContext) {
    return this.teach.overview(auth);
  }

  @PermAny('library.manage', 'courses.teach')
  @Get('admin/courses/:id/gradebook')
  gradebook(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string) {
    return this.teach.gradebook(auth, id);
  }

  /** Contains learners' names (and emails for staff with member access), so the download is audited. */
  @PermAny('library.manage', 'courses.teach')
  @Get('admin/courses/:id/gradebook.csv')
  async gradebookCsv(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Res() res: Response, @ClientIp() ip?: string) {
    const f = await this.teach.gradebookCsv(auth, id, ip);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${f.name}"`);
    res.setHeader('Cache-Control', 'no-store');
    res.send(f.csv);
  }

  @PermAny('library.manage', 'courses.teach')
  @Get('admin/courses/:id/report')
  report(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string) {
    return this.teach.report(auth, id);
  }

  /** Certificates are issued in AGI Community's name, so only library staff issue them by hand. */
  @Perm('library.manage')
  @Post('admin/courses/:id/certificates')
  @HttpCode(200)
  issue(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(manualCertificateSchema)) b: z.infer<typeof manualCertificateSchema>, @ClientIp() ip?: string) {
    return this.teach.issue(auth, id, b, ip);
  }
}
