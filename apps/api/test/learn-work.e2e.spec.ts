import type { NestExpressApplication } from '@nestjs/platform-express';
import { Client, createApp, login, makeUser, seedReference } from './helpers';
import type { PrismaService } from '../src/common/prisma.service';
import { PrivacyService } from '../src/modules/privacy/privacy.module';
import { sniffAssignmentFile } from '../src/modules/courses/learn-work';

const PDF = Buffer.from('%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\ntrailer << >>\n%%EOF\n', 'latin1');

/** Just enough of a ZIP to pass the checks: a local header first, and the central directory (file names) at the end. */
function fakeZip(names: string[]) {
  const head = Buffer.concat([Buffer.from('PK\x03\x04', 'latin1'), Buffer.alloc(60, 1)]);
  const tail = Buffer.concat([...names.map((n) => Buffer.from(`PK\x01\x02${n}`, 'latin1')), Buffer.from('PK\x05\x06', 'latin1'), Buffer.alloc(18)]);
  return Buffer.concat([head, tail]);
}

describe('AGI Learn Phase 2: quiz lessons and assignments', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let staff: Client;
  beforeAll(async () => {
    ({ app, prisma } = await createApp());
    await seedReference(prisma);
    staff = await login(app, (await makeUser(prisma, { roles: ['administrator'], totp: true })).email, true);
  });
  afterAll(() => app.close());

  /** A published free course whose only required lesson is the one given. */
  async function course(lesson: Record<string, unknown>) {
    const base = { title: `Phase 2 course ${Date.now()}`, summary: 'Test.', level: 'beginner', accessLevel: 'explorer', estimatedMinutes: 30, status: 'draft', certificateEnabled: true };
    const c = (await staff.post('/admin/courses', base)).body;
    const intro = (await staff.post(`/admin/courses/${c.id}/lessons`, { title: 'Read first', body: '<p>Intro</p>', order: 0, required: false })).body;
    const l = (await staff.post(`/admin/courses/${c.id}/lessons`, { title: 'The work', order: 1, ...lesson })).body;
    expect(l.id).toBeDefined();
    expect((await staff.put(`/admin/courses/${c.id}`, { ...base, status: 'published' })).status).toBe(200);
    return { c, l, intro };
  }

  async function quizCourse(settings: Record<string, unknown> = {}) {
    const r = await course({ kind: 'quiz', passMark: 50, maxAttempts: 2, ...settings });
    const q1 = (await staff.post(`/admin/courses/${r.c.id}/questions`, { prompt: 'Who checks a listing?', options: ['Nobody', 'AGI staff'], correctAnswer: 2, explanation: 'Staff check every listing.', lessonId: r.l.id })).body;
    const q2 = (await staff.post(`/admin/courses/${r.c.id}/questions`, { prompt: 'Should you pay a fee to apply?', options: ['Yes', 'No'], correctAnswer: 2, explanation: 'Real programmes do not charge to apply.', lessonId: r.l.id })).body;
    return { ...r, q1, q2 };
  }

  it('keeps quiz lesson questions out of the final quiz and checks the lesson they belong to', async () => {
    const { c, l } = await quizCourse();
    const pub = (await staff.get(`/learn/courses/${c.slug}`)).body;
    expect(pub.finalQuiz).toBeNull();
    const other = await course({ title: 'Text lesson' });
    expect((await staff.post(`/admin/courses/${c.id}/questions`, { prompt: 'Wrong lesson question?', options: ['a', 'b'], correctAnswer: 1, lessonId: other.l.id })).status).toBe(400);
    expect((await staff.post(`/admin/courses/${c.id}/questions`, { prompt: 'Text lesson question?', options: ['a', 'b'], correctAnswer: 1, lessonId: (await prisma.courseLesson.findFirstOrThrow({ where: { courseId: c.id, kind: 'text' } })).id })).status).toBe(400);
    expect(await prisma.courseLesson.findUnique({ where: { id: l.id } })).toMatchObject({ kind: 'quiz', passMark: 50, maxAttempts: 2, submissionTypes: [] });
  });

  it('runs a quiz lesson: autosave, marking, hidden answers until passed, attempts, completion and certificate', async () => {
    const { c, l, q1, q2 } = await quizCourse();
    const m = await login(app, (await makeUser(prisma)).email);
    const page = (await m.get(`/learn/courses/${c.slug}/lessons/${l.id}`)).body;
    expect(page.lesson.quiz).toMatchObject({ questionCount: 2, passMark: 50, maxAttempts: 2, attemptsLeft: 2, passed: false, open: null });
    expect(page.lesson.assignment).toBeNull();
    // A quiz lesson is completed by passing it, not by the button.
    expect((await m.put(`/learn/lessons/${l.id}/complete`)).status).toBe(400);

    const s1 = (await m.post(`/learn/lessons/${l.id}/quiz/start`)).body;
    expect(s1.open.questions).toHaveLength(2);
    expect(JSON.stringify(s1.open)).not.toContain('correct');
    expect(s1.attemptsLeft).toBe(1);
    // Starting again while one is open returns the same attempt.
    expect((await m.post(`/learn/lessons/${l.id}/quiz/start`)).body.open.id).toBe(s1.open.id);
    expect((await m.put(`/learn/quiz-attempts/${s1.open.id}/answers`, { answers: { [q1.id]: 0 } })).body).toMatchObject({ saved: 1 });
    expect((await m.put(`/learn/quiz-attempts/${s1.open.id}/answers`, { answers: { '0190a5b2-0000-7000-8000-000000000000': 0 } })).status).toBe(400);
    // Reloading the page brings the saved answer back.
    expect((await m.get(`/learn/courses/${c.slug}/lessons/${l.id}`)).body.lesson.quiz.open.answers).toEqual({ [q1.id]: 0 });

    const r1 = (await m.post(`/learn/quiz-attempts/${s1.open.id}/submit`, { answers: { [q2.id]: 0 } })).body;
    expect(r1).toMatchObject({ passed: false, attemptsUsed: 1, attemptsLeft: 1, bestScore: 0, open: null });
    expect(r1.lastResult).toMatchObject({ score: 0, passed: false, revealed: false });
    expect(r1.lastResult.questions[0]).toMatchObject({ chosen: 0, correct: false });
    expect(r1.lastResult.questions[0].correctIndex).toBeUndefined();
    expect(r1.lastResult.questions[0].explanation).toBeUndefined();
    expect((await m.post(`/learn/quiz-attempts/${s1.open.id}/submit`, { answers: {} })).status).toBe(409);

    const s2 = (await m.post(`/learn/lessons/${l.id}/quiz/start`)).body;
    const r2 = (await m.post(`/learn/quiz-attempts/${s2.open.id}/submit`, { answers: { [q1.id]: 1, [q2.id]: 1 } })).body;
    expect(r2).toMatchObject({ passed: true, bestScore: 100, attemptsLeft: 0 });
    expect(r2.lastResult).toMatchObject({ revealed: true, score: 100 });
    expect(r2.lastResult.questions[1]).toMatchObject({ correctIndex: 1, explanation: 'Real programmes do not charge to apply.' });
    expect((await m.post(`/learn/lessons/${l.id}/quiz/start`)).status).toBe(400);

    // The quiz was the only required lesson, so the course is passed and the certificate issued.
    const after = (await m.get(`/learn/courses/${c.slug}/lessons/${l.id}`)).body;
    expect(after.lesson.done).toBe(true);
    expect(after.progress.passedAt).toBeTruthy();
    expect(after.progress.certificateCode).toBeTruthy();
  });

  it('marks the saved answers when the time limit runs out and shows the answers once no attempts are left', async () => {
    const { c, l, q1, q2 } = await quizCourse({ maxAttempts: 1, timeLimitMinutes: 5 });
    const m = await login(app, (await makeUser(prisma)).email);
    const s = (await m.post(`/learn/lessons/${l.id}/quiz/start`)).body;
    expect(new Date(s.open.deadlineAt).getTime()).toBeGreaterThan(Date.now() + 4 * 60_000);
    await m.put(`/learn/quiz-attempts/${s.open.id}/answers`, { answers: { [q1.id]: 1 } });
    // Time passes beyond the limit and the 30 second grace.
    await prisma.quizAttempt.update({ where: { id: s.open.id }, data: { deadlineAt: new Date(Date.now() - 60_000) } });
    const late = await m.put(`/learn/quiz-attempts/${s.open.id}/answers`, { answers: { [q2.id]: 1 } });
    expect(late.status).toBe(409);
    expect(late.body.code).toBe('time_up');
    const state = (await m.get(`/learn/courses/${c.slug}/lessons/${l.id}`)).body.lesson.quiz;
    expect(state).toMatchObject({ passed: true, attemptsLeft: 0, open: null });
    expect(state.lastResult).toMatchObject({ score: 50, autoSubmitted: true, revealed: true });
    expect(state.attempts[0]).toMatchObject({ autoSubmitted: true, score: 50 });
  });

  it('checks files on the server: type, real content, size and number', async () => {
    expect(sniffAssignmentFile('pdf', PDF, PDF)).toBe(true);
    expect(sniffAssignmentFile('pdf', Buffer.from('hello'), Buffer.from('hello'))).toBe(false);
    const docx = fakeZip(['[Content_Types].xml', 'word/document.xml']);
    expect(sniffAssignmentFile('docx', docx, docx)).toBe(true);
    expect(sniffAssignmentFile('xlsx', docx, docx)).toBe(false);
    expect(sniffAssignmentFile('zip', docx, docx)).toBe(true);
    expect(sniffAssignmentFile('docx', PDF, PDF)).toBe(false);
    expect(sniffAssignmentFile('exe', PDF, PDF)).toBe(false);

    const { l } = await course({ kind: 'assignment', submissionTypes: ['file'] });
    const m = await login(app, (await makeUser(prisma)).email);
    expect((await m.post(`/learn/lessons/${l.id}/assignment/files/start`, { name: 'virus.exe', size: 100 })).status).toBe(400);
    expect((await m.post(`/learn/lessons/${l.id}/assignment/files/start`, { name: 'big.pdf', size: 21 * 1024 * 1024 })).status).toBe(400);
    expect((await m.put(`/learn/lessons/${l.id}/assignment/draft`, { text: 'Not allowed here' })).status).toBe(400);

    // A file that claims to be a PDF but is not is refused and deleted.
    const fake = Buffer.from('this is not a pdf at all');
    const t1 = (await m.post(`/learn/lessons/${l.id}/assignment/files/start`, { name: 'answer.pdf', size: fake.length })).body;
    expect(t1.url).toMatch(/^\/api\/uploads\//);
    expect((await m.send('put', t1.url.slice(4), fake, { 'content-type': 'application/pdf' })).status).toBe(204);
    expect((await m.post(`/learn/lessons/${l.id}/assignment/files/finish`, { key: t1.key, token: t1.token, name: 'answer.pdf', size: fake.length })).status).toBe(400);
    expect(await prisma.fileObject.findFirst({ where: { key: t1.key } })).toBeNull();

    // More bytes than were signed for are refused; a forged token is refused.
    const t2 = (await m.post(`/learn/lessons/${l.id}/assignment/files/start`, { name: 'answer.pdf', size: 10 })).body;
    expect((await m.send('put', t2.url.slice(4), PDF, { 'content-type': 'application/pdf' })).status).toBe(413);
    expect((await m.post(`/learn/lessons/${l.id}/assignment/files/finish`, { key: t2.key, token: 'x'.repeat(40), name: 'answer.pdf', size: 10 })).status).toBe(400);
    expect((await m.send('put', t2.url.slice(4).replace(/sig=[^&]+/, 'sig=forged'), PDF.subarray(0, 10), { 'content-type': 'application/pdf' })).status).toBe(404);
  });

  async function upload(m: Client, lessonId: string, name = 'answer.pdf', body = PDF) {
    const t = (await m.post(`/learn/lessons/${lessonId}/assignment/files/start`, { name, size: body.length })).body;
    expect((await m.send('put', t.url.slice(4), body, { 'content-type': 'application/pdf' })).status).toBe(204);
    const f = await m.post(`/learn/lessons/${lessonId}/assignment/files/finish`, { key: t.key, token: t.token, name, size: body.length });
    expect(f.status).toBe(200);
    return f.body as { id: string; name: string; bytes: number };
  }

  it('takes an assignment through draft, submit, changes asked, a new version and approval', async () => {
    const due = new Date(Date.now() + 3 * 86_400_000).toISOString();
    const { c, l } = await course({ kind: 'assignment', submissionTypes: ['file', 'text', 'link'], dueAt: due });
    const learner = await makeUser(prisma);
    const m = await login(app, learner.email);
    await m.post(`/learn/courses/${c.id}/enrol`);
    const first = (await m.get(`/learn/courses/${c.slug}/lessons/${l.id}`)).body.lesson.assignment;
    expect(first).toMatchObject({ status: 'not_started', submissionTypes: ['file', 'text', 'link'], maxFiles: 5, canEdit: true, versions: [] });
    expect((await m.get('/learn/me')).body.deadlines).toEqual([expect.objectContaining({ lessonId: l.id, overdue: false })]);
    expect((await m.put(`/learn/lessons/${l.id}/complete`)).status).toBe(400);
    expect((await m.post(`/learn/lessons/${l.id}/assignment/submit`)).status).toBe(400);

    // Autosave of the written answer, and a link that must be https.
    expect((await m.put(`/learn/lessons/${l.id}/assignment/draft`, { text: 'My plan', link: 'http://example.org' })).status).toBe(400);
    expect((await m.put(`/learn/lessons/${l.id}/assignment/draft`, { text: 'My plan', link: 'https://example.org/plan' })).status).toBe(200);
    const f = await upload(m, l.id);
    expect(f).toMatchObject({ name: 'answer.pdf', bytes: PDF.length });

    // The file is private: the learner and staff get a 5 minute link, anyone else gets nothing.
    const dl = await m.get(`/learn/assignment-files/${f.id}`);
    expect(dl.status).toBe(302);
    expect(dl.headers.location).toMatch(/\/api\/files\/assignment.+&dl=1/);
    expect((await staff.get(`/learn/assignment-files/${f.id}`)).status).toBe(302);
    const stranger = await login(app, (await makeUser(prisma)).email);
    expect((await stranger.get(`/learn/assignment-files/${f.id}`)).status).toBe(404);

    const v1 = (await m.post(`/learn/lessons/${l.id}/assignment/submit`)).body;
    expect(v1).toMatchObject({ status: 'submitted', draft: null });
    expect(v1.versions[0]).toMatchObject({ version: 1, status: 'submitted', text: 'My plan', link: 'https://example.org/plan', late: false });
    expect(v1.versions[0].files).toHaveLength(1);
    expect((await m.get('/learn/me')).body.deadlines).toEqual([]);
    expect(await prisma.notification.findFirst({ where: { userId: learner.id, type: 'assignment_received' } })).toMatchObject({ category: 'account' });

    const queue = (await staff.get(`/admin/learn/submissions?courseId=${c.id}`)).body as { id: string; status: string; learner: { email: string } }[];
    expect(queue).toEqual([expect.objectContaining({ status: 'submitted', learner: expect.objectContaining({ email: learner.email }) })]);
    // Asking for changes needs a note; it is audited with the note as the reason.
    expect((await staff.put(`/admin/learn/submissions/${queue[0].id}/review`, { status: 'needs_changes', feedback: '' })).status).toBe(400);
    expect((await staff.put(`/admin/learn/submissions/${queue[0].id}/review`, { status: 'needs_changes', feedback: 'Add a budget line.', grade: 40 })).status).toBe(200);
    expect(await prisma.auditLog.findFirst({ where: { action: 'assignment.review', entityId: queue[0].id } })).toMatchObject({ after: expect.objectContaining({ status: 'needs_changes', reason: 'Add a budget line.' }) });
    expect((await staff.put(`/admin/learn/submissions/${queue[0].id}/review`, { status: 'approved' })).status).toBe(400);
    expect(await prisma.notification.findFirst({ where: { userId: learner.id, type: 'assignment_reviewed' } })).toMatchObject({ title: 'Changes asked on your assignment' });
    expect((await m.get('/learn/me')).body.feedback[0]).toMatchObject({ lessonId: l.id, status: 'needs_changes' });

    // A new version starts from the last one: same text, link and files; the first version stays as it was.
    expect((await m.put(`/learn/lessons/${l.id}/assignment/draft`, { text: 'My plan with a budget', link: 'https://example.org/plan' })).status).toBe(200);
    const draft = (await m.get(`/learn/courses/${c.slug}/lessons/${l.id}`)).body.lesson.assignment;
    expect(draft).toMatchObject({ status: 'needs_changes', draft: { text: 'My plan with a budget' } });
    expect(draft.draft.files).toHaveLength(1);
    // Removing the carried-over file from the draft keeps it on version 1.
    await m.send('delete', `/learn/assignment-files/${draft.draft.files[0].id}`);
    expect((await m.get(`/learn/assignment-files/${f.id}`)).status).toBe(302);
    await upload(m, l.id, 'budget.pdf');
    const v2 = (await m.post(`/learn/lessons/${l.id}/assignment/submit`)).body;
    expect(v2.versions.map((v: { version: number; status: string }) => [v.version, v.status])).toEqual([
      [2, 'submitted'],
      [1, 'needs_changes'],
    ]);
    expect(v2.versions[0].files.map((x: { name: string }) => x.name)).toEqual(['budget.pdf']);
    expect(v2.versions[1]).toMatchObject({ feedback: 'Add a budget line.', grade: 40 });

    const id2 = (await prisma.assignmentSubmission.findFirstOrThrow({ where: { lessonId: l.id, userId: learner.id, version: 2 } })).id;
    expect((await staff.put(`/admin/learn/submissions/${id2}/review`, { status: 'approved', feedback: 'Clear and complete.', grade: 90 })).status).toBe(200);
    const done = (await m.get(`/learn/courses/${c.slug}/lessons/${l.id}`)).body;
    expect(done.lesson).toMatchObject({ done: true, assignment: { status: 'approved', canEdit: false } });
    expect(done.progress.passedAt).toBeTruthy();
    expect((await m.put(`/learn/lessons/${l.id}/assignment/draft`, { text: 'more' })).status).toBe(400);
    expect((await m.post(`/learn/lessons/${l.id}/assignment/submit`)).status).toBe(400);
  });

  it('replaces a version not yet reviewed, and exports and erases the work with the account', async () => {
    const { l } = await course({ kind: 'assignment', submissionTypes: ['text'], dueAt: new Date(Date.now() + 86_400_000).toISOString() });
    const learner = await makeUser(prisma);
    const m = await login(app, learner.email);
    await m.put(`/learn/lessons/${l.id}/assignment/draft`, { text: 'First go' });
    await m.post(`/learn/lessons/${l.id}/assignment/submit`);
    await m.put(`/learn/lessons/${l.id}/assignment/draft`, { text: 'Second go' });
    const s = (await m.post(`/learn/lessons/${l.id}/assignment/submit`)).body;
    expect(s.versions.map((v: { status: string; late: boolean }) => [v.status, v.late])).toEqual([
      ['submitted', false],
      ['replaced', false],
    ]);
    expect(((await staff.get('/admin/learn/submissions?status=submitted')).body as { lesson: { id: string } }[]).filter((x) => x.lesson.id === l.id)).toHaveLength(1);

    const exp = JSON.parse((await m.get('/me/data-export')).text);
    expect(exp.assignments.map((a: { text: string }) => a.text)).toEqual(['First go', 'Second go']);
    expect(exp.lessonQuizAttempts).toEqual([]);

    await app.get(PrivacyService).anonymise(learner.id, null);
    expect(await prisma.assignmentSubmission.count({ where: { userId: learner.id } })).toBe(0);
  });
});
