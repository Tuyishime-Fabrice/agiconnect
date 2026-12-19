import type { NestExpressApplication } from '@nestjs/platform-express';
import { Client, createApp, login, makeUser, seedReference } from './helpers';
import type { PrismaService } from '../src/common/prisma.service';

describe('Phase 4: courses, quizzes, progress and certificates', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  beforeAll(async () => {
    ({ app, prisma } = await createApp());
    await seedReference(prisma);
  });
  afterAll(() => app.close());

  async function makeCourse(extra: Record<string, unknown> = {}) {
    const staff = await login(app, (await makeUser(prisma, { roles: ['administrator'], totp: true })).email, true);
    const title = `Spot a fake offer ${Date.now()}`;
    const base = { title, summary: 'Short course.', description: '<p>Intro</p><script>alert(1)</script>', level: 'beginner', accessLevel: 'explorer', estimatedMinutes: 20, cpdMinutes: 30, passMark: 70, status: 'draft', ...extra };
    const c = (await staff.post('/admin/courses', base)).body;
    expect(c.description).toBe('<p>Intro</p>');
    // Cannot publish without a lesson.
    expect((await staff.put(`/admin/courses/${c.id}`, { ...base, status: 'published' })).status).toBe(400);
    const l1 = (await staff.post(`/admin/courses/${c.id}/lessons`, { title: 'Lesson one', order: 1, body: '<p>One</p>', minutes: 4 })).body;
    const l2 = (await staff.post(`/admin/courses/${c.id}/lessons`, { title: 'Lesson two', order: 2, body: '<p>Two</p>', minutes: 4, videoUrl: 'https://video.example.com/v', videoMb: 12 })).body;
    expect((await staff.post(`/admin/courses/${c.id}/lessons`, { title: 'Too long', body: 'x'.repeat(50_001) })).status).toBe(400);
    expect((await staff.post(`/admin/courses/${c.id}/questions`, { prompt: 'Pick the third', options: ['a', 'b'], correctAnswer: 3 })).status).toBe(400);
    await staff.post(`/admin/courses/${c.id}/questions`, { prompt: 'Should you pay to apply?', order: 1, options: ['Yes', 'No'], correctAnswer: 2, explanation: 'Never pay to apply.' });
    await staff.post(`/admin/courses/${c.id}/questions`, { prompt: 'Where do you check an offer?', order: 2, options: ['The official website', 'The link in the message'], correctAnswer: 1 });
    expect((await staff.put(`/admin/courses/${c.id}`, { ...base, status: 'published' })).status).toBe(200);
    return { staff, course: c, base, l1, l2 };
  }

  it('takes a member from first lesson to a verified certificate with CPD', async () => {
    const { staff, course, l1, l2 } = await makeCourse();
    const anon = (await import('supertest')).default(app.getHttpServer());
    const pub = await anon.get(`/api/courses/${course.slug}`);
    expect(pub.status).toBe(200);
    expect(pub.body).toMatchObject({ access: 'sign_in', lessonCount: 2, questionCount: 2, progress: null });
    expect(pub.body.lessons[1]).toMatchObject({ title: 'Lesson two', hasVideo: true });
    expect(pub.body.lessons[0].body).toBeUndefined();
    expect((await anon.get(`/api/courses/${course.slug}/lessons/${l1.id}`)).status).toBe(401);

    const u = await makeUser(prisma);
    const m = await login(app, u.email);
    const lesson = (await m.get(`/courses/${course.slug}/lessons/${l1.id}`)).body;
    expect(lesson).toMatchObject({ index: 0, total: 2, nextId: l2.id, done: false, hasQuiz: true });
    expect(lesson.lesson.body).toBe('<p>One</p>');

    // Quiz stays closed until every lesson is done, and never shows answers before a pass.
    const q0 = (await m.get(`/courses/${course.slug}/quiz`)).body;
    expect(q0.progress.quizOpen).toBe(false);
    expect(q0.questions[0].correctIndex).toBeUndefined();
    expect((await m.post(`/courses/${course.id}/quiz`, { answers: [1, 0] })).status).toBe(400);

    expect((await m.put(`/courses/${course.id}/lessons/${l1.id}/done`)).body).toMatchObject({ done: 1, total: 2, percent: 50, nextLessonId: l2.id });
    const p2 = (await m.put(`/courses/${course.id}/lessons/${l2.id}/done`)).body;
    expect(p2).toMatchObject({ done: 2, quizOpen: true, passedAt: null, certificateCode: null });

    expect((await m.post(`/courses/${course.id}/quiz`, { answers: [1] })).status).toBe(400);
    const fail = (await m.post(`/courses/${course.id}/quiz`, { answers: [0, 0] })).body;
    expect(fail).toMatchObject({ score: 50, passed: false, certificateCode: null });
    expect(fail.results[0]).toEqual({ id: expect.any(String), correct: false });

    const pass = (await m.post(`/courses/${course.id}/quiz`, { answers: [1, 0] })).body;
    expect(pass).toMatchObject({ score: 100, passed: true });
    expect(pass.results[0]).toMatchObject({ correct: true, correctIndex: 1, explanation: 'Never pay to apply.' });
    expect(pass.certificateCode).toEqual(expect.any(String));

    const v = (await anon.get(`/api/verify/${pass.certificateCode}`)).body;
    expect(v).toMatchObject({ kind: 'course', title: course.title, cpdMinutes: 30, valid: true });
    const cpd = (await m.get('/me/cpd')).body;
    expect(cpd.entries.find((e: { source: string }) => e.source === 'course')).toMatchObject({ minutes: 30 });

    // Passing again issues nothing new.
    await m.post(`/courses/${course.id}/quiz`, { answers: [1, 0] });
    expect(await prisma.certificate.count({ where: { userId: u.id, courseId: course.id } })).toBe(1);
    expect(await prisma.cpdEntry.count({ where: { userId: u.id, source: 'course', sourceId: course.id } })).toBe(1);

    const mine = (await m.get('/me/courses')).body;
    expect(mine[0]).toMatchObject({ id: course.id, progress: { percent: 100, certificateCode: pass.certificateCode } });
    const list = (await m.get('/courses')).body.find((x: { id: string }) => x.id === course.id);
    expect(list).toMatchObject({ access: 'ok', progress: { passedAt: expect.any(String) } });

    // Staff see learners and can download them; search finds the course; export includes progress.
    const learners = (await staff.get(`/admin/courses/${course.id}/learners`)).body;
    expect(learners[0]).toMatchObject({ lessonsDone: 2, lessonsTotal: 2, attempts: 3, bestScore: 100, certificateCode: pass.certificateCode });
    const csv = await staff.get(`/admin/courses/${course.id}/learners.csv`);
    expect(csv.status).toBe(200);
    expect(csv.text).toContain(u.email);
    const word = course.title.split(' ').pop();
    expect((await anon.get(`/api/search?q=${word}`)).body.groups.courses[0]).toMatchObject({ kind: 'courses', href: `/courses/${course.slug}` });
    const exp = (await m.get('/me/data-export')).body;
    expect(exp.courses[0]).toMatchObject({ bestScore: 100 });
  });

  it('lets staff attach PDF notes to a lesson that members can download', async () => {
    const { staff, course, l1 } = await makeCourse();
    const pdf = Buffer.from('%PDF-1.4\n1 0 obj << >> endobj\ntrailer << >>\n%%EOF\n');
    // Only PDFs, checked by content and not only by name.
    expect((await staff.upload(`/admin/course-lessons/${l1.id}/notes`, Buffer.from('not a pdf'), 'notes.pdf', 'application/pdf')).status).toBe(400);
    expect((await staff.upload(`/admin/course-lessons/${l1.id}/notes`, pdf, 'notes.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document')).status).toBe(400);
    expect((await staff.upload(`/admin/course-lessons/${l1.id}/notes`, pdf, 'notes.pdf', 'application/pdf')).body).toEqual({ notesBytes: pdf.length });

    const m = await login(app, (await makeUser(prisma)).email);
    expect((await m.upload(`/admin/course-lessons/${l1.id}/notes`, pdf, 'notes.pdf', 'application/pdf')).status).toBe(403);
    expect((await m.get(`/courses/${course.slug}`)).body.lessons[0]).toMatchObject({ hasNotes: true });
    const view = (await m.get(`/courses/${course.slug}/lessons/${l1.id}`)).body;
    expect(view.notes.bytes).toBe(pdf.length);
    const file = await m.raw(view.notes.url);
    expect(file.status).toBe(200);
    expect(file.headers['content-type']).toContain('application/pdf');
    expect(file.headers['content-disposition']).toContain('attachment');
    // Visitors get no link at all.
    const anon = await new Client(app).init();
    expect((await anon.get(`/courses/${course.slug}/lessons/${l1.id}`)).status).toBe(401);

    expect((await staff.del(`/admin/course-lessons/${l1.id}/notes`)).body).toEqual({ ok: true });
    expect((await m.get(`/courses/${course.slug}/lessons/${l1.id}`)).body.notes).toBeNull();
    // The old file is gone, so an old link stops working.
    expect((await m.raw(view.notes.url)).status).not.toBe(200);
    expect(await prisma.auditLog.count({ where: { entityId: l1.id, action: { in: ['course_lesson.notes', 'course_lesson.notes_delete'] } } })).toBe(2);
  });

  it('keeps paid courses for paid plans, hides drafts, and needs no quiz when a course has none', async () => {
    const { staff, course, base } = await makeCourse({ accessLevel: 'member' });
    const explorer = await login(app, (await makeUser(prisma)).email);
    const member = await login(app, (await makeUser(prisma, { tierKey: 'member' })).email);
    expect((await explorer.get(`/courses/${course.slug}`)).body.access).toBe('upgrade');
    expect((await explorer.post(`/courses/${course.id}/start`)).status).toBe(403);
    expect((await member.post(`/courses/${course.id}/start`)).body).toMatchObject({ started: true, done: 0 });

    await staff.put(`/admin/courses/${course.id}`, { ...base, status: 'draft' });
    expect((await member.get(`/courses/${course.slug}`)).status).toBe(404);
    expect((await staff.get(`/courses/${course.slug}`)).status).toBe(200); // staff preview
    expect((await member.get('/courses')).body.find((x: { id: string }) => x.id === course.id)).toBeUndefined();

    // A course without questions is passed when every lesson is done.
    const plain = (await staff.post('/admin/courses', { ...base, title: `No quiz ${Date.now()}`, accessLevel: 'explorer' })).body;
    const only = (await staff.post(`/admin/courses/${plain.id}/lessons`, { title: 'Only lesson', body: '<p>Read me</p>' })).body;
    await staff.put(`/admin/courses/${plain.id}`, { ...base, title: plain.title, accessLevel: 'explorer', status: 'published' });
    const done = (await explorer.put(`/courses/${plain.id}/lessons/${only.id}/done`)).body;
    expect(done).toMatchObject({ quizOpen: false, passedAt: expect.any(String), certificateCode: expect.any(String) });

    // Members cannot reach staff routes; changes are audited.
    expect((await member.get('/admin/courses')).status).toBe(403);
    expect(await prisma.auditLog.count({ where: { entity: 'course', entityId: course.id } })).toBeGreaterThan(1);
  });
});
