import type { NestExpressApplication } from '@nestjs/platform-express';
import { Client, createApp, login, makeUser, seedReference } from './helpers';
import type { PrismaService } from '../src/common/prisma.service';

describe('AGI Learn Phase 3: instructors, builder, gradebook, reports and certificates', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let staff: Client;
  let teacher: Client;
  let teacherId: string;
  const base = { title: 'Instructor course', summary: 'Test.', level: 'beginner', accessLevel: 'explorer', estimatedMinutes: 30, cpdMinutes: 0, status: 'draft', certificateEnabled: true };

  beforeAll(async () => {
    ({ app, prisma } = await createApp());
    await seedReference(prisma);
    staff = await login(app, (await makeUser(prisma, { roles: ['administrator'], totp: true })).email, true);
    const t = await makeUser(prisma, { roles: ['instructor'], totp: true });
    teacherId = t.id;
    teacher = await login(app, t.email, true);
  });
  afterAll(() => app.close());

  async function teacherCourse(extra: Record<string, unknown> = {}) {
    const c = (await teacher.post('/admin/courses', { ...base, title: `Instructor course ${Date.now()}`, ...extra })).body;
    expect(c.id).toBeDefined();
    return c;
  }

  it('needs two-factor for instructors, like other staff', async () => {
    const t = await makeUser(prisma, { roles: ['instructor'] });
    const c = await login(app, t.email);
    expect((await c.get('/admin/courses')).status).toBe(403);
  });

  it('lets an instructor build only their own courses, and never publish them', async () => {
    const mine = await teacherCourse();
    expect(await prisma.courseInstructor.findUnique({ where: { courseId_userId: { courseId: mine.id, userId: teacherId } } })).not.toBeNull();
    const other = (await staff.post('/admin/courses', { ...base, title: 'Staff course' })).body;
    const otherLesson = (await staff.post(`/admin/courses/${other.id}/lessons`, { title: 'Staff lesson', body: '<p>x</p>' })).body;

    const list = (await teacher.get('/admin/courses')).body as { id: string }[];
    expect(list.map((c) => c.id)).toContain(mine.id);
    expect(list.map((c) => c.id)).not.toContain(other.id);
    // Other courses look as if they do not exist.
    expect((await teacher.get(`/admin/courses/${other.id}`)).status).toBe(404);
    expect((await teacher.put(`/admin/courses/${other.id}`, { ...base, title: 'Taken over' })).status).toBe(404);
    expect((await teacher.post(`/admin/courses/${other.id}/lessons`, { title: 'Sneaky', body: '<p>x</p>' })).status).toBe(404);
    expect((await teacher.put(`/admin/course-lessons/${otherLesson.id}`, { title: 'Changed', body: '<p>y</p>' })).status).toBe(404);
    expect((await teacher.send('delete', `/admin/course-lessons/${otherLesson.id}`)).status).toBe(404);
    expect((await teacher.get(`/admin/courses/${other.id}/gradebook`)).status).toBe(404);
    expect((await teacher.get(`/admin/courses/${other.id}/report`)).status).toBe(404);
    expect((await teacher.get(`/admin/courses/${other.id}/instructors`)).status).toBe(403);
    expect((await teacher.get(`/admin/courses/${other.id}/learners`)).status).toBe(403);

    const l = (await teacher.post(`/admin/courses/${mine.id}/lessons`, { title: 'First lesson', body: '<p>Hello</p>' })).body;
    expect(l.id).toBeDefined();
    const one = (await teacher.get(`/admin/courses/${mine.id}`)).body;
    expect(one.canPublish).toBe(false);
    expect((await staff.get(`/admin/courses/${mine.id}`)).body.canPublish).toBe(true);

    // Publishing, retiring, the plan and CPD hours stay with staff.
    expect((await teacher.put(`/admin/courses/${mine.id}`, { ...base, title: mine.title, status: 'published' })).status).toBe(403);
    expect((await teacher.put(`/admin/courses/${mine.id}`, { ...base, title: mine.title, accessLevel: 'member' })).status).toBe(403);
    expect((await teacher.put(`/admin/courses/${mine.id}`, { ...base, title: mine.title, cpdMinutes: 120 })).status).toBe(403);
    expect((await teacher.post('/admin/courses', { ...base, title: 'Straight to live', status: 'published' })).status).toBe(403);

    // Sending for review tells library staff.
    const sent = await teacher.put(`/admin/courses/${mine.id}`, { ...base, title: mine.title, status: 'review' });
    expect(sent.status).toBe(200);
    expect(sent.body.status).toBe('review');
    expect(await prisma.notification.findFirst({ where: { type: 'course_review', link: `/admin/courses/${mine.id}` } })).not.toBeNull();
    expect((await staff.put(`/admin/courses/${mine.id}`, { ...base, title: mine.title, status: 'published' })).status).toBe(200);
    // Once live, the instructor can still edit content but cannot take it down.
    expect((await teacher.put(`/admin/courses/${mine.id}`, { ...base, title: `${mine.title} v2`, status: 'published' })).status).toBe(200);
    expect((await teacher.put(`/admin/courses/${mine.id}`, { ...base, title: mine.title, status: 'draft' })).status).toBe(403);
  });

  it('lets staff assign instructors who hold the role, with a reason in the audit log', async () => {
    const c = (await staff.post('/admin/courses', { ...base, title: 'Assigned course' })).body;
    const member = await makeUser(prisma);
    expect((await staff.post(`/admin/courses/${c.id}/instructors`, { userId: member.id, reason: 'Guest speaker' })).status).toBe(400);
    expect((await staff.post(`/admin/courses/${c.id}/instructors`, { userId: teacherId })).status).toBe(400);
    const added = await staff.post(`/admin/courses/${c.id}/instructors`, { userId: teacherId, reason: 'Teaches the finance pillar' });
    expect(added.status).toBe(201);
    expect(added.body.map((i: { userId: string }) => i.userId)).toEqual([teacherId]);
    expect(await prisma.auditLog.findFirst({ where: { action: 'course.instructor_add', entityId: c.id } })).toMatchObject({ after: { userId: teacherId, reason: 'Teaches the finance pillar' } });
    expect((await staff.get('/admin/learn/instructor-candidates')).body.map((x: { userId: string }) => x.userId)).toContain(teacherId);
    expect((await teacher.get(`/admin/courses/${c.id}`)).status).toBe(200);
    const removed = await staff.send('delete', `/admin/courses/${c.id}/instructors/${teacherId}`, { reason: 'Term ended' });
    expect(removed.status).toBe(200);
    expect((await teacher.get(`/admin/courses/${c.id}`)).status).toBe(404);
  });

  it('saves the outline order from the builder and rejects an order that does not match', async () => {
    const c = await teacherCourse();
    const m1 = (await teacher.post(`/admin/courses/${c.id}/modules`, { title: 'Module one' })).body;
    const m2 = (await teacher.post(`/admin/courses/${c.id}/modules`, { title: 'Module two', order: 1 })).body;
    const a = (await teacher.post(`/admin/courses/${c.id}/lessons`, { title: 'Lesson A', body: '<p>a</p>', moduleId: m1.id })).body;
    const b = (await teacher.post(`/admin/courses/${c.id}/lessons`, { title: 'Lesson B', body: '<p>b</p>', moduleId: m1.id, order: 1 })).body;
    const d = (await teacher.post(`/admin/courses/${c.id}/lessons`, { title: 'Lesson D', body: '<p>d</p>', moduleId: m2.id })).body;

    // Module two first; B moves into module two after D; A stays in module one.
    const r = await teacher.put(`/admin/courses/${c.id}/outline`, { modules: [m2.id, m1.id], lessons: [{ id: d.id, moduleId: m2.id }, { id: b.id, moduleId: m2.id }, { id: a.id, moduleId: m1.id }] });
    expect(r.status).toBe(200);
    expect(r.body.modules.map((m: { id: string }) => m.id)).toEqual([m2.id, m1.id]);
    expect(r.body.lessons.map((l: { title: string }) => l.title)).toEqual(['Lesson D', 'Lesson B', 'Lesson A']);
    expect(await prisma.courseLesson.findUnique({ where: { id: b.id } })).toMatchObject({ moduleId: m2.id, order: 1 });

    // A lesson left out, a lesson from another course or a module from elsewhere is refused.
    expect((await teacher.put(`/admin/courses/${c.id}/outline`, { modules: [m1.id, m2.id], lessons: [{ id: a.id, moduleId: m1.id }] })).status).toBe(400);
    const other = await teacherCourse();
    const om = (await teacher.post(`/admin/courses/${other.id}/modules`, { title: 'Other module' })).body;
    expect((await teacher.put(`/admin/courses/${c.id}/outline`, { modules: [m1.id, m2.id], lessons: [{ id: a.id, moduleId: om.id }, { id: b.id, moduleId: m1.id }, { id: d.id, moduleId: m2.id }] })).status).toBe(400);

    // Question order inside a quiz.
    const q = (await teacher.post(`/admin/courses/${c.id}/lessons`, { title: 'Check', kind: 'quiz', moduleId: m1.id, order: 5 })).body;
    const q1 = (await teacher.post(`/admin/courses/${c.id}/questions`, { prompt: 'First question?', options: ['a', 'b'], correctAnswer: 1, lessonId: q.id })).body;
    const q2 = (await teacher.post(`/admin/courses/${c.id}/questions`, { prompt: 'Second question?', options: ['a', 'b'], correctAnswer: 2, lessonId: q.id })).body;
    const qo = await teacher.put(`/admin/courses/${c.id}/questions/order`, { lessonId: q.id, ids: [q2.id, q1.id] });
    expect(qo.status).toBe(200);
    expect(qo.body.filter((x: { lessonId: string }) => x.lessonId === q.id).map((x: { id: string }) => x.id)).toEqual([q2.id, q1.id]);
    expect((await teacher.put(`/admin/courses/${c.id}/questions/order`, { lessonId: null, ids: [q1.id] })).status).toBe(400);
  });

  /** A published course with a quiz lesson, an assignment and an optional reading. */
  async function liveCourse(rule: 'completion' | 'completion_all' | 'manual') {
    const c = await teacherCourse({ certificateRule: rule });
    const quiz = (await teacher.post(`/admin/courses/${c.id}/lessons`, { title: 'Quick check', kind: 'quiz', passMark: 50, order: 0 })).body;
    await teacher.post(`/admin/courses/${c.id}/questions`, { prompt: 'Is a fee to apply normal?', options: ['Yes', 'No'], correctAnswer: 2, lessonId: quiz.id });
    const task = (await teacher.post(`/admin/courses/${c.id}/lessons`, { title: 'Write it up', kind: 'assignment', submissionTypes: ['text'], order: 1 })).body;
    const extra = (await teacher.post(`/admin/courses/${c.id}/lessons`, { title: 'Further reading', body: '<p>More</p>', required: false, order: 2 })).body;
    expect((await staff.put(`/admin/courses/${c.id}`, { ...base, title: c.title, certificateRule: rule, status: 'published' })).status).toBe(200);
    const qs = await prisma.courseQuestion.findMany({ where: { lessonId: quiz.id } });
    return { c, quiz, task, extra, qs };
  }

  async function finish(m: Client, r: Awaited<ReturnType<typeof liveCourse>>) {
    const a = (await m.post(`/learn/lessons/${r.quiz.id}/quiz/start`)).body.open;
    await m.post(`/learn/quiz-attempts/${a.id}/submit`, { answers: { [r.qs[0].id]: 1 } });
    await m.put(`/learn/lessons/${r.task.id}/assignment/draft`, { text: 'My answer to the task.' });
    expect((await m.post(`/learn/lessons/${r.task.id}/assignment/submit`)).status).toBe(200);
    const queue = (await teacher.get(`/admin/learn/submissions?courseId=${r.c.id}&status=submitted`)).body;
    expect(queue).toHaveLength(1);
    // Instructors see names, not emails.
    expect(queue[0].learner.email).toBeNull();
    expect((await teacher.put(`/admin/learn/submissions/${queue[0].id}/review`, { status: 'approved', feedback: '', grade: 85 })).status).toBe(200);
  }

  it('fills the gradebook, its CSV and the course report, and keeps other courses out of the queue', async () => {
    const r = await liveCourse('completion');
    const learner = await makeUser(prisma, { profile: { firstName: 'Ada', lastName: 'Learner' } });
    const m = await login(app, learner.email);
    await finish(m, r);
    const g = (await teacher.get(`/admin/courses/${r.c.id}/gradebook`)).body;
    expect(g.items.map((i: { kind: string }) => i.kind)).toEqual(['quiz', 'assignment']);
    expect(g.canIssue).toBe(false);
    const row = g.rows.find((x: { userId: string }) => x.userId === learner.id);
    expect(row).toMatchObject({ name: 'Ada Learner', email: null, percent: 100 });
    expect(row.cells[r.quiz.id]).toMatchObject({ score: 100, passed: true, attempts: 1 });
    expect(row.cells[r.task.id]).toMatchObject({ status: 'approved', grade: 85 });
    expect(row.passedAt).not.toBeNull();
    expect(row.certificateCode).toMatch(/\w+/);

    const csv = await teacher.get(`/admin/courses/${r.c.id}/gradebook.csv`);
    expect(csv.headers['content-type']).toContain('text/csv');
    expect(csv.text).toContain('Ada Learner');
    expect(csv.text).toContain('Approved (85/100)');
    expect(csv.text).not.toContain(learner.email);
    expect(await prisma.auditLog.findFirst({ where: { action: 'export', entity: 'course_gradebook', entityId: r.c.id } })).not.toBeNull();
    // Staff with member access see emails.
    expect((await staff.get(`/admin/courses/${r.c.id}/gradebook.csv`)).text).toContain(learner.email);

    const rep = (await teacher.get(`/admin/courses/${r.c.id}/report`)).body;
    expect(rep.totals).toMatchObject({ enrolled: 1, passed: 1, completionRate: 100 });
    expect(rep.weeks).toHaveLength(12);
    expect(rep.weeks[11].enrolled).toBe(1);
    expect(rep.quizzes[0]).toMatchObject({ learners: 1, averageBest: 100, passRate: 100 });
    expect(rep.lessons.find((l: { id: string }) => l.id === r.quiz.id).completed).toBe(1);

    // Another instructor sees none of it.
    const t2 = await login(app, (await makeUser(prisma, { roles: ['instructor'], totp: true })).email, true);
    expect((await t2.get(`/admin/learn/submissions?courseId=${r.c.id}`)).body).toEqual([]);
    expect((await t2.get('/admin/learn/submissions')).body).toEqual([]);
    expect((await t2.get('/admin/learn/overview')).body).toEqual([]);
    const overview = (await teacher.get('/admin/learn/overview')).body.find((x: { id: string }) => x.id === r.c.id);
    expect(overview).toMatchObject({ enrolled: 1, passed: 1, completionRate: 100, toReview: 0 });
  });

  it('follows the certificate rule: on completion, only with every lesson, or by hand', async () => {
    const all = await liveCourse('completion_all');
    const m1u = await makeUser(prisma);
    const m1 = await login(app, m1u.email);
    await finish(m1, all);
    expect(await prisma.certificate.findFirst({ where: { userId: m1u.id, courseId: all.c.id } })).toBeNull();
    await m1.put(`/learn/lessons/${all.extra.id}/complete`);
    expect(await prisma.certificate.findFirst({ where: { userId: m1u.id, courseId: all.c.id } })).not.toBeNull();

    const manual = await liveCourse('manual');
    const m2u = await makeUser(prisma);
    const m2 = await login(app, m2u.email);
    await finish(m2, manual);
    expect(await prisma.courseEnrolment.findUnique({ where: { courseId_userId: { courseId: manual.c.id, userId: m2u.id } } })).toMatchObject({ passedAt: expect.any(Date) });
    expect(await prisma.certificate.findFirst({ where: { userId: m2u.id, courseId: manual.c.id } })).toBeNull();
    // Instructors cannot issue; staff can, with a reason.
    expect((await teacher.post(`/admin/courses/${manual.c.id}/certificates`, { userId: m2u.id, reason: 'Passed the oral check' })).status).toBe(403);
    expect((await staff.post(`/admin/courses/${manual.c.id}/certificates`, { userId: m2u.id })).status).toBe(400);
    const issued = await staff.post(`/admin/courses/${manual.c.id}/certificates`, { userId: m2u.id, reason: 'Passed the oral check' });
    expect(issued.status).toBe(200);
    expect((await staff.get(`/verify/${issued.body.code}`)).body).toMatchObject({ valid: true, kind: 'course', title: manual.c.title });
    // The learner's own view: QR for Verify and a LinkedIn "Add to profile" link. Nobody else can open it.
    const view = (await m2.get(`/me/certificates/${issued.body.code}`)).body;
    expect(view).toMatchObject({ code: issued.body.code, courseSlug: manual.c.slug, revoked: false });
    expect(view.qr).toContain('<svg');
    expect(view.verifyUrl).toMatch(new RegExp(`/verify/${issued.body.code}$`));
    const li = new URL(view.linkedinUrl);
    expect(li.hostname).toBe('www.linkedin.com');
    expect(li.searchParams.get('certId')).toBe(issued.body.code);
    expect(li.searchParams.get('certUrl')).toBe(view.verifyUrl);
    expect((await m1.get(`/me/certificates/${issued.body.code}`)).status).toBe(404);
    expect(await prisma.auditLog.findFirst({ where: { action: 'certificate.issue_manual' }, orderBy: { createdAt: 'desc' } })).toMatchObject({ after: { userId: m2u.id, reason: 'Passed the oral check' } });
    const stranger = await makeUser(prisma);
    expect((await staff.post(`/admin/courses/${manual.c.id}/certificates`, { userId: stranger.id, reason: 'Never enrolled' })).status).toBe(400);
  });

  it('treats an instructor taking their own draft as a preview: no certificate, no CPD and left out of reports', async () => {
    const c = await teacherCourse({ certificateRule: 'completion' });
    const l = (await teacher.post(`/admin/courses/${c.id}/lessons`, { title: 'Only lesson', body: '<p>x</p>' })).body;
    // Learners cannot see a draft.
    const m = await login(app, (await makeUser(prisma)).email);
    expect((await m.get(`/learn/courses/${c.slug}`)).status).toBe(404);
    expect((await teacher.get(`/learn/courses/${c.slug}`)).status).toBe(200);
    expect((await teacher.put(`/learn/lessons/${l.id}/complete`)).status).toBe(200);
    const e = await prisma.courseEnrolment.findUniqueOrThrow({ where: { courseId_userId: { courseId: c.id, userId: teacherId } } });
    expect(e).toMatchObject({ isPreview: true, passedAt: expect.any(Date) });
    expect(await prisma.certificate.findFirst({ where: { userId: teacherId, courseId: c.id } })).toBeNull();
    expect(await prisma.cpdEntry.findFirst({ where: { userId: teacherId, sourceId: c.id } })).toBeNull();
    expect((await teacher.get(`/admin/courses/${c.id}/report`)).body.totals.enrolled).toBe(0);
    expect((await teacher.get(`/admin/courses/${c.id}/gradebook`)).body.rows).toEqual([]);
  });
});
