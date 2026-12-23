import type { NestExpressApplication } from '@nestjs/platform-express';
import { Client, createApp, login, makeUser, seedReference } from './helpers';
import type { PrismaService } from '../src/common/prisma.service';

describe('AGI Learn: question types, marking written answers, assignment points, rubrics and resubmission', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let staff: Client;
  let teacher: Client;
  let teacherId: string;
  const base = { summary: 'Test.', level: 'beginner', accessLevel: 'explorer', estimatedMinutes: 30, cpdMinutes: 0, certificateEnabled: true };

  beforeAll(async () => {
    ({ app, prisma } = await createApp());
    await seedReference(prisma);
    staff = await login(app, (await makeUser(prisma, { roles: ['administrator'], totp: true })).email, true);
    const t = await makeUser(prisma, { roles: ['instructor'], totp: true });
    teacherId = t.id;
    teacher = await login(app, t.email, true);
  });
  afterAll(() => app.close());

  /** A published course, taught by the test instructor, whose only lesson is the one given. */
  async function course(lesson: Record<string, unknown>) {
    const info = { ...base, title: `Marking course ${Date.now()}`, status: 'draft' };
    const c = (await staff.post('/admin/courses', info)).body;
    expect((await staff.post(`/admin/courses/${c.id}/instructors`, { userId: teacherId, reason: 'Teaches it' })).status).toBe(201);
    const l = (await staff.post(`/admin/courses/${c.id}/lessons`, { title: 'The work', order: 0, ...lesson })).body;
    expect(l.id).toBeDefined();
    expect((await staff.put(`/admin/courses/${c.id}`, { ...info, status: 'published' })).status).toBe(200);
    return { c, l };
  }

  async function learner() {
    const u = await makeUser(prisma);
    return { u, m: await login(app, u.email) };
  }

  it('builds true or false and short answer questions, with fixed answers and checks', async () => {
    const { c, l } = await course({ kind: 'quiz', passMark: 50 });
    const tf = await staff.post(`/admin/courses/${c.id}/questions`, { type: 'true_false', prompt: 'A real job never asks for a fee?', correctAnswer: 1, options: ['ignored'], lessonId: l.id });
    expect(tf.status).toBe(201);
    expect(tf.body).toMatchObject({ type: 'true_false', options: ['True', 'False'], correctIndex: 0, acceptedAnswers: [] });
    expect((await staff.post(`/admin/courses/${c.id}/questions`, { type: 'true_false', prompt: 'Too many answers?', correctAnswer: 3, lessonId: l.id })).status).toBe(400);
    const short = await staff.post(`/admin/courses/${c.id}/questions`, { type: 'short', prompt: 'Name the money app most people use?', acceptedAnswers: [' MoMo ', 'mobile money', 'MoMo'], options: ['x', 'y'], lessonId: l.id });
    expect(short.body).toMatchObject({ type: 'short', options: [], acceptedAnswers: ['MoMo', 'mobile money'] });
    // The final quiz is marked straight away, so its short answers need accepted answers.
    expect((await staff.post(`/admin/courses/${c.id}/questions`, { type: 'short', prompt: 'Final short question?', lessonId: null })).status).toBe(400);
    expect((await staff.post(`/admin/courses/${c.id}/questions`, { type: 'choice', prompt: 'Only one option?', options: ['a'], correctAnswer: 1, lessonId: l.id })).status).toBe(400);
  });

  it('marks accepted short answers and true or false straight away, ignoring case and spaces', async () => {
    const { c, l } = await course({ kind: 'quiz', passMark: 100 });
    const tf = (await staff.post(`/admin/courses/${c.id}/questions`, { type: 'true_false', prompt: 'A real job never asks for a fee?', correctAnswer: 1, lessonId: l.id })).body;
    const sh = (await staff.post(`/admin/courses/${c.id}/questions`, { type: 'short', prompt: 'Name the money app most people use?', acceptedAnswers: ['mobile money'], lessonId: l.id })).body;
    const { m } = await learner();
    const open = (await m.post(`/learn/lessons/${l.id}/quiz/start`)).body.open;
    expect(open.questions.map((q: { type: string }) => q.type)).toEqual(['true_false', 'short']);
    // A short answer must be text, and a true or false answer one of the two options.
    expect((await m.put(`/learn/quiz-attempts/${open.id}/answers`, { answers: { [sh.id]: 1 } })).status).toBe(400);
    expect((await m.put(`/learn/quiz-attempts/${open.id}/answers`, { answers: { [tf.id]: 2 } })).status).toBe(400);
    expect((await m.put(`/learn/quiz-attempts/${open.id}/answers`, { answers: { [sh.id]: '  Mobile   MONEY. ' } })).status).toBe(200);
    const r = (await m.post(`/learn/quiz-attempts/${open.id}/submit`, { answers: { [tf.id]: 0 } })).body;
    expect(r).toMatchObject({ passed: true, bestScore: 100, awaitingMarking: false });
    expect(r.lastResult.questions[1]).toMatchObject({ type: 'short', chosen: '  Mobile   MONEY. ', correct: true, acceptedAnswers: ['mobile money'] });
  });

  it('holds written answers for an instructor, who marks them; the score, pass and lesson follow', async () => {
    const { c, l } = await course({ kind: 'quiz', passMark: 60 });
    const q1 = (await staff.post(`/admin/courses/${c.id}/questions`, { type: 'choice', prompt: 'Who checks a listing?', options: ['Nobody', 'AGI staff'], correctAnswer: 2, lessonId: l.id })).body;
    const q2 = (await staff.post(`/admin/courses/${c.id}/questions`, { type: 'short', prompt: 'Describe one warning sign in your own words?', lessonId: l.id })).body;
    const q3 = (await staff.post(`/admin/courses/${c.id}/questions`, { type: 'short', prompt: 'Describe a second warning sign?', lessonId: l.id })).body;
    const { u, m } = await learner();
    const open = (await m.post(`/learn/lessons/${l.id}/quiz/start`)).body.open;
    // q3 is left empty: it is simply wrong and never waits for marking.
    const r = (await m.post(`/learn/quiz-attempts/${open.id}/submit`, { answers: { [q1.id]: 1, [q2.id]: 'They ask for a fee to apply.', [q3.id]: '  ' } })).body;
    expect(r).toMatchObject({ passed: false, awaitingMarking: true, bestScore: null });
    expect(r.attempts[0]).toMatchObject({ score: null, pending: true });
    expect(r.lastResult).toMatchObject({ score: null, pending: true, revealed: false });
    expect(r.lastResult.questions.map((q: { correct: boolean | null }) => q.correct)).toEqual([true, null, false]);
    // No new attempt while one waits for marking.
    expect((await m.post(`/learn/lessons/${l.id}/quiz/start`)).status).toBe(400);
    expect(await prisma.notification.findFirst({ where: { userId: teacherId, type: 'quiz_to_mark' } })).toMatchObject({ link: '/admin/grading' });
    const today = (await teacher.get('/admin/today')).body.tasks.find((t: { key: string }) => t.key === 'assignments_to_review');
    expect(today.count).toBeGreaterThanOrEqual(1);

    // The instructor sees the learner's name and answer, never the email; other instructors' courses stay hidden.
    const queue = (await teacher.get(`/admin/learn/quiz-marking?courseId=${c.id}`)).body;
    expect(queue).toHaveLength(1);
    expect(queue[0]).toMatchObject({ total: 3, autoRight: 1, passMark: 60, learner: { email: null }, toMark: [{ id: q2.id, answer: 'They ask for a fee to apply.' }] });
    expect(JSON.stringify(queue)).not.toContain(u.email);
    expect((await staff.get(`/admin/learn/quiz-marking?courseId=${c.id}`)).body[0].learner.email).toBe(u.email);
    const outsider = await login(app, (await makeUser(prisma, { roles: ['instructor'], totp: true })).email, true);
    expect((await outsider.get(`/admin/learn/quiz-marking?courseId=${c.id}`)).body).toEqual([]);
    expect((await outsider.put(`/admin/learn/quiz-attempts/${queue[0].id}/marks`, { marks: { [q2.id]: true } })).status).toBe(404);
    expect((await m.put(`/admin/learn/quiz-attempts/${queue[0].id}/marks`, { marks: { [q2.id]: true } })).status).toBe(403);

    // Every written answer needs a mark.
    expect((await teacher.put(`/admin/learn/quiz-attempts/${queue[0].id}/marks`, { marks: {} })).status).toBe(400);
    const marked = await teacher.put(`/admin/learn/quiz-attempts/${queue[0].id}/marks`, { marks: { [q2.id]: true }, feedback: 'Good, that is the main one.' });
    expect(marked.status).toBe(200);
    expect(marked.body).toMatchObject({ score: 67, passed: true });
    expect(await prisma.auditLog.findFirst({ where: { action: 'quiz_attempt.mark', entityId: queue[0].id } })).toMatchObject({ after: expect.objectContaining({ score: 67, passed: true, reason: 'Good, that is the main one.' }) });
    expect((await teacher.put(`/admin/learn/quiz-attempts/${queue[0].id}/marks`, { marks: { [q2.id]: false } })).status).toBe(404);
    expect(await prisma.notification.findFirst({ where: { userId: u.id, type: 'quiz_marked' } })).toMatchObject({ title: 'Quiz marked: you passed' });

    const after = (await m.get(`/learn/courses/${c.slug}/lessons/${l.id}`)).body;
    expect(after.lesson.done).toBe(true);
    expect(after.lesson.quiz).toMatchObject({ passed: true, awaitingMarking: false, bestScore: 67 });
    expect(after.lesson.quiz.lastResult).toMatchObject({ score: 67, pending: false, feedback: 'Good, that is the main one.', revealed: true });
    expect(after.progress.passedAt).toBeTruthy();
    // The gradebook shows the marked score.
    const gb = (await teacher.get(`/admin/courses/${c.id}/gradebook`)).body;
    expect(gb.rows[0].cells[l.id]).toMatchObject({ score: 67, passed: true, pending: false });
  });

  it('marks a short answer in the final quiz against its accepted answers', async () => {
    const info = { ...base, title: `Final quiz course ${Date.now()}`, status: 'draft', passMark: 100 };
    const c = (await staff.post('/admin/courses', info)).body;
    await staff.post(`/admin/courses/${c.id}/lessons`, { title: 'Read', body: '<p>x</p>' });
    await staff.post(`/admin/courses/${c.id}/questions`, { type: 'true_false', prompt: 'Is a fee to apply a warning sign?', correctAnswer: 1 });
    await staff.post(`/admin/courses/${c.id}/questions`, { type: 'short', prompt: 'Which body licenses banks in Rwanda?', acceptedAnswers: ['BNR', 'National Bank of Rwanda'] });
    await staff.put(`/admin/courses/${c.id}`, { ...info, status: 'published' });
    const { m } = await learner();
    const lesson = (await staff.get(`/admin/courses/${c.id}`)).body.lessons[0];
    await m.put(`/courses/${c.id}/lessons/${lesson.id}/done`);
    const quiz = (await m.get(`/courses/${c.slug}/quiz`)).body;
    expect(quiz.questions.map((q: { type: string }) => q.type)).toEqual(['true_false', 'short']);
    const wrong = (await m.post(`/courses/${c.id}/quiz`, { answers: [0, 'Ministry'] })).body;
    expect(wrong).toMatchObject({ score: 50, passed: false });
    const right = (await m.post(`/courses/${c.id}/quiz`, { answers: [0, ' bnr '] })).body;
    expect(right).toMatchObject({ score: 100, passed: true });
    expect(right.results[1]).toMatchObject({ correct: true, acceptedAnswers: ['BNR', 'National Bank of Rwanda'] });
    expect(await prisma.courseAttempt.findFirst({ where: { courseId: c.id, score: 100 } })).toMatchObject({ answers: [0, -1], written: { [quiz.questions[1].id]: ' bnr ' } });
  });

  it('grades assignments in points with a rubric, and approval needs the pass mark', async () => {
    const rubric = [
      { title: 'Budget', description: 'Income and costs add up.', points: 6 },
      { title: 'Savings plan', points: 4 },
    ];
    const { c, l } = await course({ kind: 'assignment', submissionTypes: ['text'], passMark: 70, rubric, maxPoints: 50 });
    // A rubric sets the maximum itself.
    expect(await prisma.courseLesson.findUnique({ where: { id: l.id } })).toMatchObject({ maxPoints: null, passMark: 70, allowResubmit: true });
    const { u, m } = await learner();
    const state = (await m.get(`/learn/courses/${c.slug}/lessons/${l.id}`)).body.lesson.assignment;
    expect(state).toMatchObject({ maxPoints: 10, passPoints: 7, rubric: [{ title: 'Budget', points: 6 }, { title: 'Savings plan', points: 4 }] });
    await m.put(`/learn/lessons/${l.id}/assignment/draft`, { text: 'My budget' });
    await m.post(`/learn/lessons/${l.id}/assignment/submit`);
    const s = (await teacher.get(`/admin/learn/submissions?courseId=${c.id}`)).body[0];
    expect(s).toMatchObject({ maxPoints: 10, passPoints: 7, learner: { email: null } });
    const review = (b: Record<string, unknown>) => teacher.put(`/admin/learn/submissions/${s.id}/review`, b);
    expect((await review({ status: 'approved', rubricScores: [6] })).body.title).toBe('Give points for each of the 2 rubric criteria.');
    expect((await review({ status: 'approved', rubricScores: [7, 4] })).body.title).toBe('"Budget" can earn at most 6 points.');
    // 3 + 2 = 5 of 10 is below 7: approval is refused, asking for changes is fine.
    expect((await review({ status: 'approved', rubricScores: [3, 2] })).body.title).toMatch(/below the pass mark \(7 of 10 points\)/);
    expect((await review({ status: 'needs_changes', feedback: 'Add your savings.', rubricScores: [3, 2] })).status).toBe(200);
    expect(await prisma.assignmentSubmission.findUnique({ where: { id: s.id } })).toMatchObject({ grade: 5, rubricScores: [3, 2] });
    expect(await prisma.auditLog.findFirst({ where: { action: 'assignment.review', entityId: s.id } })).toMatchObject({ after: expect.objectContaining({ grade: 5, maxPoints: 10, rubricScores: [3, 2] }) });

    await m.put(`/learn/lessons/${l.id}/assignment/draft`, { text: 'My budget and savings' });
    await m.post(`/learn/lessons/${l.id}/assignment/submit`);
    const s2 = (await teacher.get(`/admin/learn/submissions?courseId=${c.id}&status=submitted`)).body[0];
    expect((await teacher.put(`/admin/learn/submissions/${s2.id}/review`, { status: 'approved', feedback: 'Well done.', rubricScores: [6, 3] })).status).toBe(200);
    const done = (await m.get(`/learn/courses/${c.slug}/lessons/${l.id}`)).body;
    expect(done.lesson.done).toBe(true);
    expect(done.lesson.assignment.versions[0]).toMatchObject({ grade: 9, rubricScores: [6, 3] });
    expect(done.progress.passedAt).toBeTruthy();
    expect(await prisma.certificate.findFirst({ where: { userId: u.id, courseId: c.id } })).not.toBeNull();
    // Gradebook and CSV show points out of the maximum.
    const gb = (await staff.get(`/admin/courses/${c.id}/gradebook`)).body;
    expect(gb.items[0]).toMatchObject({ kind: 'assignment', maxPoints: 10 });
    expect(gb.rows[0].cells[l.id]).toMatchObject({ grade: 9, max: 10 });
    expect((await staff.get(`/admin/courses/${c.id}/gradebook.csv`)).text).toContain('Approved (9/10)');
  });

  it('grades in points out of a maximum without a rubric', async () => {
    const { c, l } = await course({ kind: 'assignment', submissionTypes: ['text'], maxPoints: 20 });
    const { m } = await learner();
    await m.put(`/learn/lessons/${l.id}/assignment/draft`, { text: 'Answer' });
    await m.post(`/learn/lessons/${l.id}/assignment/submit`);
    const s = (await staff.get(`/admin/learn/submissions?courseId=${c.id}`)).body[0];
    // The course pass mark (70 by default) of 20 is 14 points.
    expect(s).toMatchObject({ maxPoints: 20, passPoints: 14, rubric: [] });
    expect((await staff.put(`/admin/learn/submissions/${s.id}/review`, { status: 'approved', grade: 21 })).body.title).toBe('The grade can be at most 20 points.');
    expect((await staff.put(`/admin/learn/submissions/${s.id}/review`, { status: 'approved', grade: 13 })).status).toBe(400);
    expect((await staff.put(`/admin/learn/submissions/${s.id}/review`, { status: 'approved', grade: 14 })).status).toBe(200);
  });

  it('lets learners replace a version only while allowed: before the due date, and if the lesson allows it', async () => {
    // Resubmission turned off: one version per review.
    const closed = await course({ kind: 'assignment', submissionTypes: ['text'], allowResubmit: false });
    const a = await learner();
    await a.m.put(`/learn/lessons/${closed.l.id}/assignment/draft`, { text: 'First' });
    await a.m.post(`/learn/lessons/${closed.l.id}/assignment/submit`);
    let st = (await a.m.get(`/learn/courses/${closed.c.slug}/lessons/${closed.l.id}`)).body.lesson.assignment;
    expect(st).toMatchObject({ canEdit: false, allowResubmit: false, blockedReason: 'You have sent this assignment. You can send a new version if your instructor asks for changes.' });
    expect((await a.m.put(`/learn/lessons/${closed.l.id}/assignment/draft`, { text: 'Second' })).status).toBe(400);
    // After changes are asked, a new version is always possible.
    const sub = (await staff.get(`/admin/learn/submissions?courseId=${closed.c.id}`)).body[0];
    await staff.put(`/admin/learn/submissions/${sub.id}/review`, { status: 'needs_changes', feedback: 'Say more please.' });
    st = (await a.m.get(`/learn/courses/${closed.c.slug}/lessons/${closed.l.id}`)).body.lesson.assignment;
    expect(st).toMatchObject({ canEdit: true, blockedReason: null });
    expect((await a.m.put(`/learn/lessons/${closed.l.id}/assignment/draft`, { text: 'Second, with more' })).status).toBe(200);
    expect((await a.m.post(`/learn/lessons/${closed.l.id}/assignment/submit`)).status).toBe(200);

    // After the due date: a first (late) version is accepted, replacing it is not.
    const past = await course({ kind: 'assignment', submissionTypes: ['text'], dueAt: new Date(Date.now() - 86_400_000).toISOString() });
    const b = await learner();
    await b.m.put(`/learn/lessons/${past.l.id}/assignment/draft`, { text: 'Late but here' });
    const sent = (await b.m.post(`/learn/lessons/${past.l.id}/assignment/submit`)).body;
    expect(sent.versions[0]).toMatchObject({ status: 'submitted', late: true });
    expect(sent).toMatchObject({ canEdit: false, blockedReason: 'The due date has passed. You can send a new version if your instructor asks for changes.' });
    expect((await b.m.put(`/learn/lessons/${past.l.id}/assignment/draft`, { text: 'Changed my mind' })).status).toBe(400);
  });

  it('never lets a learner mark a quiz or assignment lesson complete by hand, on either endpoint', async () => {
    const { c, l } = await course({ kind: 'assignment', submissionTypes: ['text'] });
    const { m } = await learner();
    expect((await m.put(`/courses/${c.id}/lessons/${l.id}/done`)).status).toBe(400);
    expect((await m.put(`/learn/lessons/${l.id}/complete`)).status).toBe(400);
    expect(await prisma.lessonProgress.findFirst({ where: { lessonId: l.id, completedAt: { not: null } } })).toBeNull();
  });
});
