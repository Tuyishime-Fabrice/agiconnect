import { BadRequestException, Body, ConflictException, Controller, Delete, ForbiddenException, Get, HttpCode, Injectable, NotFoundException, Param, ParseUUIDPipe, Post, Put, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import type { AssignmentFile, AssignmentSubmission, CourseLesson, CourseQuestion, Prisma, QuizAttempt } from '@prisma/client';
import { z } from 'zod';
import {
  ASSIGNMENT_FILE_TYPES,
  ASSIGNMENT_MAX_BYTES,
  ASSIGNMENT_MAX_FILES,
  assignmentDraftSchema,
  assignmentMaxPoints,
  fileExtension,
  lessonQuizAnswersSchema,
  quizMarkingSchema,
  shortAnswerMatches,
  submissionReviewSchema,
  type RubricCriterion,
  uploadFinishSchema,
  uploadStartSchema,
} from '@agi/shared';
import { PrismaService } from '../../common/prisma.service';
import { AuditService } from '../../common/audit.service';
import { StorageService } from '../../infra/storage.service';
import { NotificationService } from '../../infra/notifications.service';
import { Auth, ClientIp, PermAny } from '../../common/decorators';
import { ZodPipe } from '../../common/zod.pipe';
import type { AuthContext } from '../../common/auth.types';
import { hmac, randomToken, safeEqual } from '../../common/crypto';
import { CoursesService, type CourseWithParts } from './courses.module';
import { M } from '../../i18n/messages';

/** Answers sent this long after a quiz's time limit are still accepted (slow connections); later ones are not. */
export const QUIZ_GRACE_MS = 30_000;
/** Links to assignment files work for 5 minutes. */
const FILE_LINK_SECONDS = 300;

type Answers = Record<string, number | string>;
type Marks = Record<string, boolean>;

/** The points needed to pass an assignment: its pass mark (a percentage) of its maximum, rounded up. */
export const passPoints = (max: number, passMark: number) => Math.ceil((max * passMark) / 100);
type SubmissionWithFiles = AssignmentSubmission & { files: AssignmentFile[] };

const OFFICE_FOLDER: Record<string, string> = { docx: 'word/', xlsx: 'xl/', pptx: 'ppt/' };
const isZip = (head: Buffer, tail: Buffer) => head.subarray(0, 4).toString('latin1') === 'PK\x03\x04' && tail.includes(Buffer.from('PK\x05\x06', 'latin1'));

/**
 * Checks a file's content against the type its name claims. Office files are ZIP archives, so for those the list of
 * files at the end of the archive must name the parts of a Word, Excel or PowerPoint document.
 */
export function sniffAssignmentFile(ext: string, head: Buffer, tail: Buffer): boolean {
  switch (ext) {
    case 'pdf':
      return head.subarray(0, 5).toString('latin1') === '%PDF-';
    case 'jpg':
    case 'jpeg':
      return head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
    case 'png':
      return head.subarray(0, 8).toString('hex') === '89504e470d0a1a0a';
    case 'webp':
      return head.subarray(0, 4).toString('latin1') === 'RIFF' && head.subarray(8, 12).toString('latin1') === 'WEBP';
    case 'zip':
      return isZip(head, tail);
    case 'docx':
    case 'xlsx':
    case 'pptx': {
      if (!isZip(head, tail)) return false;
      const names = tail.toString('latin1');
      return names.includes('[Content_Types].xml') && names.includes(OFFICE_FOLDER[ext]);
    }
    default:
      return false;
  }
}

const personName = (u: { email: string; profile: { firstName: string; lastName: string } | null }) => (u.profile ? `${u.profile.firstName} ${u.profile.lastName}`.trim() : '') || u.email;
/** A name without falling back to the email, for instructors. */
export const learnerName = (u: { profile: { firstName: string; lastName: string } | null }) => (u.profile ? `${u.profile.firstName} ${u.profile.lastName}`.trim() : '') || 'Learner';

/**
 * AGI Learn Phase 2: quiz lessons and assignment lessons. Quiz answers and written answers are saved as the learner
 * goes; a quiz with a time limit is marked from its saved answers once time is up. Assignment files are private and
 * reach storage straight from the browser, then are checked here before they count.
 */
@Injectable()
export class LearnWorkService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly courses: CoursesService,
    private readonly storage: StorageService,
    private readonly notify: NotificationService,
    private readonly audit: AuditService,
  ) {}

  /** The course and lesson for a learner, with the same access rules as every other lesson. */
  private async context(auth: AuthContext, lessonId: string, kind: 'quiz' | 'assignment') {
    const row = await this.prisma.courseLesson.findUnique({ where: { id: lessonId }, select: { courseId: true } });
    if (!row) throw new NotFoundException({ title: M.courses.lessonNotFound });
    const c = await this.courses.load({ id: row.courseId }, auth);
    this.courses.guard(c, auth);
    const lesson = c.lessons.find((l) => l.id === lessonId)!;
    if (lesson.kind !== kind) throw new BadRequestException({ title: kind === 'quiz' ? M.courses.notQuiz : M.courses.notAssignment });
    return { c, lesson };
  }

  /** Marks the lesson done and, if that was the last thing missing, completes the course (certificate, CPD). */
  private async lessonPassed(userId: string, c: CourseWithParts, lessonId: string, auth?: AuthContext) {
    await this.courses.setDone(userId, lessonId, true);
    const e = auth ? await this.courses.enrol(c, auth) : await this.prisma.courseEnrolment.findUnique({ where: { courseId_userId: { courseId: c.id, userId } } });
    if (e) await this.courses.maybeComplete(userId, c, e);
  }

  // Quiz lessons

  private passMark(c: { passMark: number }, l: CourseLesson) {
    return l.passMark ?? c.passMark;
  }

  private async questions(lessonId: string) {
    return this.prisma.courseQuestion.findMany({ where: { lessonId }, orderBy: [{ order: 'asc' }, { createdAt: 'asc' }] });
  }

  /**
   * Whether one answer is right: an option by its index, a short answer by its accepted answers, or, for a short answer
   * with none, by an instructor's mark. Null while that mark is missing. A short answer left empty is simply wrong.
   */
  private rightness(q: CourseQuestion, answers: Answers, marks: Marks): boolean | null {
    const a = answers[q.id];
    if (q.type !== 'short') return a === q.correctIndex;
    if (q.acceptedAnswers.length) return shortAnswerMatches(a, q.acceptedAnswers);
    if (typeof a !== 'string' || !a.trim()) return false;
    return marks[q.id] ?? null;
  }

  /** The score in percent, or null while written answers wait for an instructor. */
  private grade(questions: CourseQuestion[], answers: Answers, marks: Marks = {}) {
    const r = questions.map((q) => this.rightness(q, answers, marks));
    if (r.some((x) => x === null)) return null;
    return questions.length ? Math.round((r.filter(Boolean).length / questions.length) * 100) : 0;
  }

  /** Marks an attempt from the answers it holds. Written answers with no accepted answers wait for an instructor. */
  private async finish(c: CourseWithParts, l: CourseLesson, a: QuizAttempt, auto: boolean) {
    const questions = await this.questions(l.id);
    const answers = (a.answers ?? {}) as Answers;
    const score = this.grade(questions, answers);
    if (score === null) {
      const held = await this.prisma.quizAttempt.updateMany({ where: { id: a.id, submittedAt: null }, data: { submittedAt: new Date(), autoSubmitted: auto, needsMarking: true } });
      if (held.count) await this.askToMark(c, l, a.userId);
      return this.prisma.quizAttempt.findUniqueOrThrow({ where: { id: a.id } });
    }
    const passed = score >= this.passMark(c, l);
    const done = await this.prisma.quizAttempt.updateMany({ where: { id: a.id, submittedAt: null }, data: { submittedAt: new Date(), autoSubmitted: auto, score, passed } });
    if (done.count && passed) await this.lessonPassed(a.userId, c, l.id);
    return this.prisma.quizAttempt.findUniqueOrThrow({ where: { id: a.id } });
  }

  /** Tells the course's instructors that written answers wait for marking (staff also see them on the admin home page). */
  private async askToMark(c: CourseWithParts, l: CourseLesson, userId: string) {
    const learner = await this.prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { profile: { select: { firstName: true, lastName: true } } } });
    const instructors = await this.prisma.courseInstructor.findMany({ where: { courseId: c.id }, select: { userId: true } });
    for (const i of instructors) {
      if (i.userId === userId) continue;
      await this.notify.notify(i.userId, { category: 'account', type: 'quiz_to_mark', title: M.courses.toMarkTitle, body: M.courses.toMarkBody(learnerName(learner), l.title, c.title), link: '/admin/grading' });
    }
  }

  private expired(a: QuizAttempt, now = Date.now()) {
    return !!a.deadlineAt && now > a.deadlineAt.getTime() + QUIZ_GRACE_MS;
  }

  /** An open attempt whose time ran out is marked from its saved answers before anything else happens. */
  private async closeExpired(c: CourseWithParts, l: CourseLesson, userId: string) {
    const open = await this.prisma.quizAttempt.findFirst({ where: { lessonId: l.id, userId, submittedAt: null } });
    if (open && this.expired(open)) await this.finish(c, l, open, true);
  }

  /** What the learner sees for a quiz lesson: settings, attempts, the open attempt and the last result. */
  async quizState(c: CourseWithParts, l: CourseLesson, userId: string) {
    await this.closeExpired(c, l, userId);
    const questions = await this.questions(l.id);
    const attempts = await this.prisma.quizAttempt.findMany({ where: { lessonId: l.id, userId }, orderBy: { startedAt: 'asc' } });
    const finished = attempts.filter((a) => a.submittedAt);
    const open = attempts.find((a) => !a.submittedAt) ?? null;
    const passed = finished.some((a) => a.passed);
    const awaitingMarking = finished.some((a) => a.needsMarking);
    const marked = finished.filter((a) => a.score != null);
    // An open attempt counts as used.
    const attemptsLeft = l.maxAttempts == null ? null : Math.max(0, l.maxAttempts - attempts.length);
    const last = finished.at(-1) ?? null;
    return {
      questionCount: questions.length,
      passMark: this.passMark(c, l),
      maxAttempts: l.maxAttempts,
      timeLimitMinutes: l.timeLimitMinutes,
      attemptsUsed: attempts.length,
      attemptsLeft,
      passed,
      awaitingMarking,
      bestScore: marked.length ? Math.max(...marked.map((a) => a.score ?? 0)) : null,
      attempts: finished.map((a, i) => ({ number: i + 1, score: a.score, pending: a.needsMarking, passed: !!a.passed, submittedAt: a.submittedAt, autoSubmitted: a.autoSubmitted })),
      open: open ? { id: open.id, deadlineAt: open.deadlineAt, answers: open.answers as Answers, questions: questions.map((q) => ({ id: q.id, type: q.type, prompt: q.prompt, options: q.options })) } : null,
      lastResult: last && !open ? this.result(questions, last, !last.needsMarking && (passed || attemptsLeft === 0), this.passMark(c, l), attemptsLeft) : null,
    };
  }

  /**
   * The marked attempt. Which answers were right is always shown; the correct option and the explanation only once
   * the learner has passed or has no attempts left, so a retake still tests what they know. While written answers wait
   * for marking, the score is empty and those answers show as waiting.
   */
  private result(questions: CourseQuestion[], a: QuizAttempt, reveal: boolean, passMark: number, attemptsLeft: number | null) {
    const answers = (a.answers ?? {}) as Answers;
    const marks = (a.marks ?? {}) as Marks;
    return {
      attemptId: a.id,
      score: a.score,
      pending: a.needsMarking,
      feedback: a.feedback,
      passed: !!a.passed,
      passMark,
      autoSubmitted: a.autoSubmitted,
      attemptsLeft,
      revealed: reveal,
      questions: questions.map((q) => ({
        id: q.id,
        type: q.type,
        prompt: q.prompt,
        options: q.options,
        chosen: answers[q.id] ?? null,
        correct: this.rightness(q, answers, marks),
        ...(reveal ? { correctIndex: q.type === 'short' ? null : q.correctIndex, acceptedAnswers: q.acceptedAnswers, explanation: q.explanation } : {}),
      })),
    };
  }

  async startQuiz(auth: AuthContext, lessonId: string) {
    const { c, lesson } = await this.context(auth, lessonId, 'quiz');
    await this.courses.enrol(c, auth);
    const state = await this.quizState(c, lesson, auth.userId);
    if (state.open) return state;
    if (!state.questionCount) throw new BadRequestException({ title: M.courses.quizEmpty });
    if (state.passed) throw new BadRequestException({ title: M.courses.quizPassed });
    if (state.awaitingMarking) throw new BadRequestException({ title: M.courses.awaitingMarking });
    if (state.attemptsLeft === 0) throw new BadRequestException({ title: M.courses.noAttemptsLeft });
    const deadlineAt = lesson.timeLimitMinutes ? new Date(Date.now() + lesson.timeLimitMinutes * 60_000) : null;
    await this.prisma.quizAttempt.create({ data: { lessonId, userId: auth.userId, deadlineAt } });
    return this.quizState(c, lesson, auth.userId);
  }

  private async openAttempt(auth: AuthContext, attemptId: string) {
    const a = await this.prisma.quizAttempt.findUnique({ where: { id: attemptId } });
    if (!a || a.userId !== auth.userId) throw new NotFoundException({ title: M.courses.attemptNotFound });
    const { c, lesson } = await this.context(auth, a.lessonId, 'quiz');
    return { a, c, lesson };
  }

  /** Every answer must belong to the quiz and fit its question: an option that exists, or text for a short answer. */
  private async checkAnswers(lessonId: string, answers: Answers) {
    const qs = new Map((await this.questions(lessonId)).map((q) => [q.id, q]));
    for (const [id, v] of Object.entries(answers)) {
      const q = qs.get(id);
      const fits = q && (q.type === 'short' ? typeof v === 'string' : typeof v === 'number' && v < q.options.length);
      if (!fits) throw new BadRequestException({ title: M.courses.wrongQuestion });
    }
  }

  /** Autosave: merges the answers chosen so far into the open attempt. */
  async saveAnswers(auth: AuthContext, attemptId: string, answers: Answers) {
    const { a, c, lesson } = await this.openAttempt(auth, attemptId);
    if (a.submittedAt) throw new ConflictException({ title: M.courses.attemptClosed });
    if (this.expired(a)) {
      await this.finish(c, lesson, a, true);
      throw new ConflictException({ title: M.courses.timeUp, code: 'time_up' });
    }
    await this.checkAnswers(lesson.id, answers);
    const merged = { ...((a.answers ?? {}) as Answers), ...answers };
    await this.prisma.quizAttempt.update({ where: { id: a.id }, data: { answers: merged as Prisma.InputJsonValue } });
    return { saved: Object.keys(merged).length, savedAt: new Date() };
  }

  /** Sends the attempt. After the time limit (and the grace), only the answers saved in time are marked. */
  async submitQuiz(auth: AuthContext, attemptId: string, answers: Answers) {
    const { a, c, lesson } = await this.openAttempt(auth, attemptId);
    if (a.submittedAt) throw new ConflictException({ title: M.courses.attemptClosed });
    let current = a;
    const late = this.expired(a);
    if (!late) {
      await this.checkAnswers(lesson.id, answers);
      current = await this.prisma.quizAttempt.update({ where: { id: a.id }, data: { answers: { ...((a.answers ?? {}) as Answers), ...answers } as Prisma.InputJsonValue } });
    }
    await this.finish(c, lesson, current, late);
    return this.quizState(c, lesson, auth.userId);
  }

  // Assignment lessons

  private async versions(lessonId: string, userId: string) {
    return this.prisma.assignmentSubmission.findMany({ where: { lessonId, userId }, orderBy: { version: 'desc' }, include: { files: { orderBy: { createdAt: 'asc' } } } });
  }

  private fileView(f: AssignmentFile) {
    return { id: f.id, name: f.name, bytes: f.bytes, contentType: f.contentType, url: `/api/learn/assignment-files/${f.id}` };
  }

  private versionView(s: SubmissionWithFiles, dueAt: Date | null) {
    return {
      id: s.id,
      version: s.version,
      status: s.status,
      text: s.text,
      link: s.link,
      files: s.files.map((f) => this.fileView(f)),
      submittedAt: s.submittedAt,
      late: !!(dueAt && s.submittedAt && s.submittedAt > dueAt),
      reviewedAt: s.reviewedAt,
      feedback: s.feedback,
      grade: s.grade,
      rubricScores: s.rubricScores,
    };
  }

  /** How an assignment is marked: its maximum points, rubric, the points needed to pass and resubmission. */
  private marking(l: CourseLesson, coursePassMark: number) {
    const maxPoints = assignmentMaxPoints(l);
    return { maxPoints, rubric: (l.rubric ?? []) as RubricCriterion[], passPoints: passPoints(maxPoints, l.passMark ?? coursePassMark), allowResubmit: l.allowResubmit };
  }

  /**
   * Why the learner may not start a new version now, or null when they may. After changes are asked, always; while a
   * version waits for review, only if the lesson allows resubmission and the due date has not passed; never once approved.
   */
  private sendBlock(l: CourseLesson, latest: AssignmentSubmission | undefined): string | null {
    if (!latest || latest.status === 'needs_changes') return null;
    if (latest.status === 'approved') return M.courses.assignmentApproved;
    if (!l.allowResubmit) return M.courses.resubmitClosed;
    if (l.dueAt && l.dueAt < new Date()) return M.courses.resubmitAfterDue;
    return null;
  }

  private latestSent<T extends AssignmentSubmission>(all: T[]) {
    return all.find((s) => s.status !== 'draft' && s.status !== 'replaced');
  }

  /** What the learner sees for an assignment lesson: what it takes, the due date, the draft and every sent version. */
  async assignmentState(l: CourseLesson, userId: string, coursePassMark: number) {
    const all = await this.versions(l.id, userId);
    const draft = all.find((s) => s.status === 'draft') ?? null;
    const sent = all.filter((s) => s.status !== 'draft');
    const latest = sent[0] ?? null;
    const block = this.sendBlock(l, this.latestSent(all));
    return {
      ...this.marking(l, coursePassMark),
      submissionTypes: l.submissionTypes,
      dueAt: l.dueAt,
      overdue: !!(l.dueAt && l.dueAt < new Date() && !sent.length),
      maxFiles: ASSIGNMENT_MAX_FILES,
      maxBytes: ASSIGNMENT_MAX_BYTES,
      fileTypes: Object.keys(ASSIGNMENT_FILE_TYPES),
      status: latest?.status ?? (draft ? 'draft' : 'not_started'),
      canEdit: !block,
      blockedReason: block,
      draft: draft ? { text: draft.text, link: draft.link ?? '', files: draft.files.map((f) => this.fileView(f)), updatedAt: draft.updatedAt } : null,
      versions: sent.map((s) => this.versionView(s, l.dueAt)),
    };
  }

  /** The learner's draft; when the last version was sent, a new draft starts from it (text, link and files carried over). */
  private async draftFor(lesson: CourseLesson, userId: string) {
    const lessonId = lesson.id;
    const all = await this.versions(lessonId, userId);
    const draft = all.find((s) => s.status === 'draft');
    if (draft) return draft;
    const latest = all[0];
    const block = this.sendBlock(lesson, this.latestSent(all));
    if (block) throw new BadRequestException({ title: block });
    const created = await this.prisma.assignmentSubmission.create({
      data: { lessonId, userId, version: (latest?.version ?? 0) + 1, text: latest?.text ?? '', link: latest?.link ?? null },
    });
    // Files of the last version are referenced again (same private object), so a resubmission only adds what changed.
    if (latest?.files.length) {
      await this.prisma.assignmentFile.createMany({
        data: latest.files.map((f) => ({ submissionId: created.id, key: f.key, name: f.name, contentType: f.contentType, bytes: f.bytes })),
      });
    }
    return this.prisma.assignmentSubmission.findUniqueOrThrow({ where: { id: created.id }, include: { files: true } });
  }

  async saveDraft(auth: AuthContext, lessonId: string, input: z.infer<typeof assignmentDraftSchema>) {
    const { lesson } = await this.context(auth, lessonId, 'assignment');
    if (input.text && !lesson.submissionTypes.includes('text')) throw new BadRequestException({ title: M.courses.typeNotAllowed('a written answer') });
    if (input.link && !lesson.submissionTypes.includes('link')) throw new BadRequestException({ title: M.courses.typeNotAllowed('a link') });
    const d = await this.draftFor(lesson, auth.userId);
    const u = await this.prisma.assignmentSubmission.update({ where: { id: d.id }, data: { text: input.text, link: input.link || null } });
    return { savedAt: u.updatedAt };
  }

  private uploadToken(key: string, userId: string, lessonId: string, size: number) {
    return hmac(`assignment:${key}:${userId}:${lessonId}:${size}`);
  }

  /** Step 1 of a file upload: checks the name and size, and returns where the browser sends the bytes. */
  async startUpload(auth: AuthContext, lessonId: string, input: z.infer<typeof uploadStartSchema>) {
    const { lesson } = await this.context(auth, lessonId, 'assignment');
    if (!lesson.submissionTypes.includes('file')) throw new BadRequestException({ title: M.courses.typeNotAllowed('files') });
    const ext = fileExtension(input.name);
    const type = ASSIGNMENT_FILE_TYPES[ext];
    if (!type) throw new BadRequestException({ title: M.courses.fileTypeNotAllowed });
    if (input.size > ASSIGNMENT_MAX_BYTES) throw new BadRequestException({ title: M.courses.fileTooLarge });
    const d = await this.draftFor(lesson, auth.userId);
    if (d.files.length >= ASSIGNMENT_MAX_FILES) throw new BadRequestException({ title: M.courses.tooManyFiles });
    const key = `assignment/${new Date().getUTCFullYear()}/${randomToken(16).replace(/[^a-z0-9]/gi, 'x')}.${ext}`;
    const target = await this.storage.uploadTarget(key, type.mime, input.size);
    return { key, token: this.uploadToken(key, auth.userId, lessonId, input.size), ...target };
  }

  /** Step 2: once the bytes are in storage, checks the real size and content, then attaches the file to the draft. */
  async finishUpload(auth: AuthContext, lessonId: string, input: z.infer<typeof uploadFinishSchema>) {
    const { lesson } = await this.context(auth, lessonId, 'assignment');
    if (!safeEqual(input.token, this.uploadToken(input.key, auth.userId, lessonId, input.size))) throw new BadRequestException({ title: M.courses.uploadExpired });
    const ext = fileExtension(input.key);
    const type = ASSIGNMENT_FILE_TYPES[ext];
    const peek = await this.storage.peek(input.key);
    if (!type || !peek || peek.size !== input.size || peek.size > ASSIGNMENT_MAX_BYTES || !sniffAssignmentFile(ext, peek.head, peek.tail) || fileExtension(input.name) !== ext) {
      await this.storage.discard(input.key);
      throw new BadRequestException({ title: M.courses.fileBad });
    }
    const d = await this.draftFor(lesson, auth.userId);
    if (d.files.length >= ASSIGNMENT_MAX_FILES) {
      await this.storage.discard(input.key);
      throw new BadRequestException({ title: M.courses.tooManyFiles });
    }
    await this.storage.register(input.key, auth.userId, 'assignment', type.mime, peek.size);
    const f = await this.prisma.assignmentFile.create({ data: { submissionId: d.id, key: input.key, name: input.name.replace(/[\r\n"\\]/g, '').slice(0, 200), contentType: type.mime, bytes: peek.size } });
    return this.fileView(f);
  }

  async removeFile(auth: AuthContext, fileId: string) {
    const f = await this.prisma.assignmentFile.findUnique({ where: { id: fileId }, include: { submission: true } });
    if (!f || f.submission.userId !== auth.userId) throw new NotFoundException({ title: M.courses.fileNotFound });
    if (f.submission.status !== 'draft') throw new BadRequestException({ title: M.courses.attemptClosed });
    await this.prisma.assignmentFile.delete({ where: { id: f.id } });
    // The object is deleted only when no version refers to it any more (sent versions keep theirs).
    if (!(await this.prisma.assignmentFile.count({ where: { key: f.key } }))) await this.storage.remove(f.key);
    return { ok: true };
  }

  async submit(auth: AuthContext, lessonId: string) {
    const { c, lesson } = await this.context(auth, lessonId, 'assignment');
    const d = await this.draftFor(lesson, auth.userId);
    const has = {
      text: lesson.submissionTypes.includes('text') && d.text.trim().length > 0,
      link: lesson.submissionTypes.includes('link') && !!d.link,
      file: lesson.submissionTypes.includes('file') && d.files.length > 0,
    };
    if (!has.text && !has.link && !has.file) throw new BadRequestException({ title: M.courses.emptySubmission });
    // The draft may have been started before the rules changed (resubmission turned off, or the due date passed).
    const block = this.sendBlock(lesson, this.latestSent(await this.versions(lessonId, auth.userId)));
    if (block) throw new BadRequestException({ title: block });
    const now = new Date();
    // A version not yet reviewed is replaced by the new one, so reviewers only see the latest.
    await this.prisma.assignmentSubmission.updateMany({ where: { lessonId, userId: auth.userId, status: 'submitted' }, data: { status: 'replaced' } });
    await this.prisma.assignmentSubmission.update({ where: { id: d.id }, data: { status: 'submitted', submittedAt: now } });
    const e = await this.courses.enrol(c, auth);
    await this.prisma.courseEnrolment.update({ where: { id: e.id }, data: { lastLessonId: lessonId } });
    const link = `/learn/courses/${c.slug}/${lessonId}`;
    await this.notify.notify(auth.userId, { category: 'account', type: 'assignment_received', title: M.courses.receivedTitle, body: M.courses.receivedBody(lesson.title, c.title, d.version), link });
    const learner = await this.prisma.user.findUniqueOrThrow({ where: { id: auth.userId }, select: { email: true, profile: { select: { firstName: true, lastName: true } } } });
    const instructors = await this.prisma.courseInstructor.findMany({ where: { courseId: c.id }, select: { userId: true } });
    for (const i of instructors) {
      if (i.userId === auth.userId) continue;
      await this.notify.notify(i.userId, { category: 'account', type: 'assignment_to_review', title: M.courses.toReviewTitle, body: M.courses.toReviewBody(personName(learner), lesson.title, c.title), link: `/admin/courses/${c.id}` });
    }
    return this.assignmentState(lesson, auth.userId, c.passMark);
  }

  /** A short-lived link to a file, for the learner who sent it and for staff who review. */
  async fileLink(auth: AuthContext, fileId: string) {
    const f = await this.prisma.assignmentFile.findUnique({ where: { id: fileId }, include: { submission: { select: { userId: true, lesson: { select: { courseId: true } } } } } });
    if (!f) throw new NotFoundException({ title: M.courses.fileNotFound });
    const mine = f.submission.userId === auth.userId;
    const staff = this.courses.isAdmin(auth);
    const teaches = !mine && !staff && (await this.courses.teaches(auth, f.submission.lesson.courseId));
    if (!mine && !staff && !teaches) throw new NotFoundException({ title: M.courses.fileNotFound });
    return this.storage.signedUrl(f.key, FILE_LINK_SECONDS, true);
  }

  // My learning: deadlines and feedback

  async deadlines(userId: string, courseIds: string[]) {
    if (!courseIds.length) return [];
    const lessons = await this.prisma.courseLesson.findMany({
      where: { courseId: { in: courseIds }, kind: 'assignment', dueAt: { not: null, gt: new Date(Date.now() - 14 * 86_400_000) } },
      orderBy: { dueAt: 'asc' },
      select: { id: true, title: true, dueAt: true, course: { select: { slug: true, title: true } }, submissions: { where: { userId, status: { in: ['submitted', 'approved'] } }, select: { id: true }, take: 1 } },
    });
    return lessons
      .filter((l) => !l.submissions.length)
      .slice(0, 6)
      .map((l) => ({ courseSlug: l.course.slug, courseTitle: l.course.title, lessonId: l.id, title: l.title, dueAt: l.dueAt!.toISOString(), overdue: l.dueAt! < new Date() }));
  }

  async feedback(userId: string) {
    const rows = await this.prisma.assignmentSubmission.findMany({
      where: { userId, reviewedAt: { not: null } },
      orderBy: { reviewedAt: 'desc' },
      take: 5,
      select: { status: true, reviewedAt: true, version: true, lesson: { select: { id: true, title: true, course: { select: { slug: true, title: true } } } } },
    });
    return rows.map((r) => ({ courseSlug: r.lesson.course.slug, courseTitle: r.lesson.course.title, lessonId: r.lesson.id, title: r.lesson.title, status: r.status, version: r.version, at: r.reviewedAt!.toISOString() }));
  }

  // Staff review. Instructors see only the courses they teach, and learners' names without their emails (A-35).

  async submissions(auth: AuthContext, courseId: string | undefined, status: string | undefined) {
    const ids = await this.courses.managedCourseIds(auth);
    if (courseId && ids && !ids.includes(courseId)) return [];
    const scope = courseId ? { courseId } : ids ? { courseId: { in: ids } } : {};
    const rows = await this.prisma.assignmentSubmission.findMany({
      where: { status: status ? status : { notIn: ['draft'] }, lesson: scope },
      orderBy: [{ submittedAt: 'asc' }],
      take: 200,
      include: {
        files: true,
        user: { select: { id: true, email: true, profile: { select: { firstName: true, lastName: true } } } },
        lesson: { include: { course: { select: { id: true, title: true, slug: true, passMark: true } } } },
      },
    });
    return rows.map((s) => ({
      ...this.versionView(s, s.lesson.dueAt),
      ...this.marking(s.lesson, s.lesson.course.passMark),
      // Instructors get the learner's name only, never the email (A-35).
      learner: { id: s.user.id, name: ids ? learnerName(s.user) : personName(s.user), email: ids ? null : s.user.email },
      lesson: { id: s.lesson.id, title: s.lesson.title },
      course: { id: s.lesson.course.id, title: s.lesson.course.title, slug: s.lesson.course.slug },
    }));
  }

  async review(actor: AuthContext, id: string, input: z.infer<typeof submissionReviewSchema>, ip?: string) {
    const s = await this.prisma.assignmentSubmission.findUnique({ where: { id }, include: { lesson: { include: { course: { select: { passMark: true } } } } } });
    if (!s || !(this.courses.isAdmin(actor) || (await this.courses.teaches(actor, s.lesson.courseId)))) throw new NotFoundException({ title: M.courses.submissionNotFound });
    if (s.status !== 'submitted') throw new BadRequestException({ title: M.courses.notReviewable });
    if (s.userId === actor.userId) throw new ForbiddenException();
    const approved = input.status === 'approved';
    const m = this.marking(s.lesson, s.lesson.course.passMark);
    let grade = input.grade ?? null;
    let rubricScores: number[] = [];
    // With a rubric, the grade is the sum of the points for each criterion; approving needs them all.
    if (m.rubric.length && (input.rubricScores?.length || approved)) {
      const r = input.rubricScores ?? [];
      if (r.length !== m.rubric.length) throw new BadRequestException({ title: M.courses.rubricNeeded(m.rubric.length) });
      m.rubric.forEach((c, i) => {
        if (r[i] > c.points) throw new BadRequestException({ title: M.courses.rubricTooHigh(c.title, c.points) });
      });
      rubricScores = r;
      grade = r.reduce((a, b) => a + b, 0);
    }
    if (grade != null && grade > m.maxPoints) throw new BadRequestException({ title: M.courses.gradeTooHigh(m.maxPoints) });
    // Approval completes the lesson (and can complete the course), so it needs a grade at or above the pass mark.
    if (approved && grade != null && grade < m.passPoints) throw new BadRequestException({ title: M.courses.gradeBelowPass(m.passPoints, m.maxPoints) });
    const updated = await this.prisma.assignmentSubmission.update({
      where: { id },
      data: { status: input.status, feedback: input.feedback.trim(), grade, rubricScores, reviewedAt: new Date(), reviewedBy: actor.userId },
    });
    // Changes a member's record, so it is audited with the reviewer's note as the reason (CLAUDE.md rule 9).
    await this.audit.log({
      actorId: actor.userId,
      action: 'assignment.review',
      entity: 'assignment_submission',
      entityId: id,
      before: { status: s.status },
      after: { status: updated.status, grade: updated.grade, maxPoints: m.maxPoints, rubricScores, userId: s.userId, lessonId: s.lessonId, version: s.version, reason: input.feedback.trim() || 'approved' },
      ip,
    });
    const c = await this.courses.load({ id: s.lesson.courseId }, actor);
    if (approved) await this.lessonPassed(s.userId, c, s.lessonId);
    await this.notify.notify(s.userId, {
      category: 'account',
      type: 'assignment_reviewed',
      title: M.courses.reviewedTitle(approved),
      body: M.courses.reviewedBody(s.lesson.title, c.title, approved),
      link: `/learn/courses/${c.slug}/${s.lessonId}`,
    });
    return updated;
  }

  /** Quiz attempts whose written answers wait for marking, in the courses one manages, oldest first. */
  async markingQueue(auth: AuthContext, courseId: string | undefined) {
    const ids = await this.courses.managedCourseIds(auth);
    if (courseId && ids && !ids.includes(courseId)) return [];
    const scope = courseId ? { courseId } : ids ? { courseId: { in: ids } } : {};
    const rows = await this.prisma.quizAttempt.findMany({
      where: { needsMarking: true, lesson: scope },
      orderBy: { submittedAt: 'asc' },
      take: 200,
      include: {
        user: { select: { id: true, email: true, profile: { select: { firstName: true, lastName: true } } } },
        lesson: { include: { course: { select: { id: true, title: true, slug: true, passMark: true } }, questions: { orderBy: [{ order: 'asc' }, { createdAt: 'asc' }] } } },
      },
    });
    return rows.map((a) => {
      const answers = (a.answers ?? {}) as Answers;
      const auto = a.lesson.questions.map((q) => ({ q, right: this.rightness(q, answers, {}) }));
      return {
        id: a.id,
        submittedAt: a.submittedAt,
        learner: { id: a.user.id, name: ids ? learnerName(a.user) : personName(a.user), email: ids ? null : a.user.email },
        lesson: { id: a.lesson.id, title: a.lesson.title },
        course: { id: a.lesson.course.id, title: a.lesson.course.title, slug: a.lesson.course.slug },
        passMark: this.passMark(a.lesson.course, a.lesson),
        total: a.lesson.questions.length,
        autoRight: auto.filter((x) => x.right === true).length,
        toMark: auto.filter((x) => x.right === null).map(({ q }) => ({ id: q.id, prompt: q.prompt, answer: String(answers[q.id] ?? ''), explanation: q.explanation })),
      };
    });
  }

  /** An instructor marks the written answers of an attempt; the attempt is then scored and, if passed, completes the lesson. Audited. */
  async mark(actor: AuthContext, id: string, input: z.infer<typeof quizMarkingSchema>, ip?: string) {
    const a = await this.prisma.quizAttempt.findUnique({ where: { id }, include: { lesson: true } });
    if (!a || !a.needsMarking || !(this.courses.isAdmin(actor) || (await this.courses.teaches(actor, a.lesson.courseId)))) throw new NotFoundException({ title: M.courses.attemptNotFoundStaff });
    if (a.userId === actor.userId) throw new ForbiddenException();
    const questions = await this.questions(a.lessonId);
    const answers = (a.answers ?? {}) as Answers;
    const needed = questions.filter((q) => this.rightness(q, answers, {}) === null);
    if (needed.some((q) => typeof input.marks[q.id] !== 'boolean')) throw new BadRequestException({ title: M.courses.markAll });
    const marks: Marks = Object.fromEntries(needed.map((q) => [q.id, input.marks[q.id]]));
    const score = this.grade(questions, answers, marks) ?? 0;
    const c = await this.courses.load({ id: a.lesson.courseId }, actor);
    const passMark = this.passMark(c, a.lesson);
    const passed = score >= passMark;
    const feedback = input.feedback.trim();
    const done = await this.prisma.quizAttempt.updateMany({
      where: { id, needsMarking: true },
      data: { needsMarking: false, marks: marks as Prisma.InputJsonValue, score, passed, feedback, markedAt: new Date(), markedBy: actor.userId },
    });
    if (!done.count) throw new ConflictException({ title: M.courses.attemptNotFoundStaff });
    // Changes a member's record, so it is audited (CLAUDE.md rule 9); the feedback, if any, is the reason.
    await this.audit.log({
      actorId: actor.userId,
      action: 'quiz_attempt.mark',
      entity: 'quiz_attempt',
      entityId: id,
      before: { needsMarking: true },
      after: { score, passed, marks, userId: a.userId, lessonId: a.lessonId, reason: feedback || 'marked' },
      ip,
    });
    if (passed) await this.lessonPassed(a.userId, c, a.lessonId);
    await this.notify.notify(a.userId, {
      category: 'account',
      type: 'quiz_marked',
      title: M.courses.markedTitle(passed),
      body: M.courses.markedBody(a.lesson.title, c.title, score, passMark),
      link: `/learn/courses/${c.slug}/${a.lessonId}`,
    });
    return { score, passed };
  }
}

@Controller()
export class LearnWorkController {
  constructor(private readonly work: LearnWorkService) {}

  @Post('learn/lessons/:id/quiz/start')
  @HttpCode(200)
  start(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string) {
    return this.work.startQuiz(auth, id);
  }

  @Put('learn/quiz-attempts/:id/answers')
  save(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(lessonQuizAnswersSchema)) b: z.infer<typeof lessonQuizAnswersSchema>) {
    return this.work.saveAnswers(auth, id, b.answers);
  }

  @Post('learn/quiz-attempts/:id/submit')
  @HttpCode(200)
  submitQuiz(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(lessonQuizAnswersSchema)) b: z.infer<typeof lessonQuizAnswersSchema>) {
    return this.work.submitQuiz(auth, id, b.answers);
  }

  @Put('learn/lessons/:id/assignment/draft')
  draft(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(assignmentDraftSchema)) b: z.infer<typeof assignmentDraftSchema>) {
    return this.work.saveDraft(auth, id, b);
  }

  @Post('learn/lessons/:id/assignment/files/start')
  @HttpCode(200)
  uploadStart(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(uploadStartSchema)) b: z.infer<typeof uploadStartSchema>) {
    return this.work.startUpload(auth, id, b);
  }

  @Post('learn/lessons/:id/assignment/files/finish')
  @HttpCode(200)
  uploadFinish(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(uploadFinishSchema)) b: z.infer<typeof uploadFinishSchema>) {
    return this.work.finishUpload(auth, id, b);
  }

  @Delete('learn/assignment-files/:id')
  removeFile(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string) {
    return this.work.removeFile(auth, id);
  }

  @Get('learn/assignment-files/:id')
  async file(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Res() res: Response) {
    res.setHeader('Cache-Control', 'no-store');
    res.redirect(302, await this.work.fileLink(auth, id));
  }

  @Post('learn/lessons/:id/assignment/submit')
  @HttpCode(200)
  submit(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string) {
    return this.work.submit(auth, id);
  }

  @PermAny('library.manage', 'courses.teach')
  @Get('admin/learn/submissions')
  submissions(@Auth() auth: AuthContext, @Query('courseId') courseId?: string, @Query('status') status?: string) {
    const ok = (v?: string) => (v && /^[0-9a-f-]{36}$/i.test(v) ? v : undefined);
    return this.work.submissions(auth, ok(courseId), status && ['submitted', 'needs_changes', 'approved', 'replaced'].includes(status) ? status : undefined);
  }

  @PermAny('library.manage', 'courses.teach')
  @Get('admin/learn/quiz-marking')
  markingQueue(@Auth() auth: AuthContext, @Query('courseId') courseId?: string) {
    return this.work.markingQueue(auth, courseId && /^[0-9a-f-]{36}$/i.test(courseId) ? courseId : undefined);
  }

  @PermAny('library.manage', 'courses.teach')
  @Put('admin/learn/quiz-attempts/:id/marks')
  mark(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(quizMarkingSchema)) b: z.infer<typeof quizMarkingSchema>, @ClientIp() ip?: string) {
    return this.work.mark(auth, id, b, ip);
  }

  @PermAny('library.manage', 'courses.teach')
  @Put('admin/learn/submissions/:id/review')
  review(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(submissionReviewSchema)) b: z.infer<typeof submissionReviewSchema>, @ClientIp() ip?: string) {
    return this.work.review(auth, id, b, ip);
  }
}
