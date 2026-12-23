import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { Client, createApp, login, makeUser, seedReference } from './helpers';
import type { PrismaService } from '../src/common/prisma.service';
import { LearnService } from '../src/modules/courses/learn';
import { DEMO_COURSE_SLUG } from '../src/seed/learn-demo-course';
import { resetConfigForTests } from '../src/config';

describe('AGI Learn Phase 1: catalogue, course page, player, video progress and My learning', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let staff: Client;
  beforeAll(async () => {
    ({ app, prisma } = await createApp());
    await seedReference(prisma);
    staff = await login(app, (await makeUser(prisma, { roles: ['administrator'], totp: true })).email, true);
  });
  afterAll(() => app.close());

  async function paidCourse() {
    const base = { title: `Paid course ${Date.now()}`, summary: 'Members only.', level: 'intermediate', accessLevel: 'member', estimatedMinutes: 300, status: 'draft', outcomes: ['Read a balance sheet'], audience: 'Professionals' };
    const c = (await staff.post('/admin/courses', base)).body;
    const mod = (await staff.post(`/admin/courses/${c.id}/modules`, { title: 'Module A', order: 0 })).body;
    const l = (await staff.post(`/admin/courses/${c.id}/lessons`, { title: 'Members lesson', body: '<p>Secret text</p>', moduleId: mod.id })).body;
    expect((await staff.put(`/admin/courses/${c.id}`, { ...base, status: 'published' })).status).toBe(200);
    return { c, l };
  }

  it('creates the Demo course once and lists it with a Demo label', async () => {
    const a = (await staff.post('/admin/learn/demo-course')).body;
    const b = (await staff.post('/admin/learn/demo-course')).body;
    expect(a.slug).toBe(DEMO_COURSE_SLUG);
    expect(b).toMatchObject({ id: a.id, created: false });
    const anon = await new Client(app).init();
    // Searched for, so the check holds however many courses earlier runs left in the test database (the list shows 100).
    const list = (await anon.get(`/learn/courses?q=${encodeURIComponent('Getting around AGI Learn')}`)).body as { slug: string; isDemo: boolean; isFree: boolean; access: string; moduleCount: number }[];
    expect(list.find((c) => c.slug === DEMO_COURSE_SLUG)).toMatchObject({ isDemo: true, isFree: true, access: 'sign_in', moduleCount: 3 });
    // Only the YouTube ID is stored, never a link.
    const video = await prisma.courseLesson.findFirst({ where: { course: { slug: DEMO_COURSE_SLUG }, kind: 'video' } });
    expect(video?.youtubeId).toBe('M7lc1UVf-VE');
  });

  it('filters the catalogue by search, price and length', async () => {
    const { c } = await paidCourse();
    const anon = await new Client(app).init();
    const slugs = async (q: string) => ((await anon.get(`/learn/courses?${q}`)).body as { slug: string }[]).map((x) => x.slug);
    expect(await slugs('price=paid')).toContain(c.slug);
    expect(await slugs('price=free')).not.toContain(c.slug);
    expect(await slugs('length=long')).toContain(c.slug);
    expect(await slugs('length=short')).not.toContain(c.slug);
    expect(await slugs(`q=${encodeURIComponent(c.title.slice(0, 12).toUpperCase())}`)).toContain(c.slug);
    expect((await anon.get('/learn/courses?price=cheap')).status).toBe(400);
  });

  it('takes a learner through the Demo course: resume, optional lesson, video at 80 percent, certificate', async () => {
    const anon = await new Client(app).init();
    const pub = (await anon.get(`/learn/courses/${DEMO_COURSE_SLUG}`)).body;
    expect(pub).toMatchObject({ cta: 'sign_in', certificateEnabled: true, progress: null });
    expect(pub.outcomes.length).toBeGreaterThan(0);
    expect(pub.modules).toHaveLength(3);
    // Module 3 holds an optional quiz lesson and an optional assignment (Phase 2), so they do not change the totals below.
    expect(pub.modules[2].lessons.map((l: { kind: string; required: boolean }) => [l.kind, l.required])).toEqual([
      ['quiz', false],
      ['assignment', false],
    ]);
    const [text, video] = pub.modules[0].lessons;
    const [optional, last] = pub.modules[1].lessons;
    expect(optional.required).toBe(false);
    expect((await anon.get(`/learn/courses/${DEMO_COURSE_SLUG}/lessons/${text.id}`)).status).toBe(401);

    const m = await login(app, (await makeUser(prisma)).email);
    expect((await m.get(`/learn/courses/${DEMO_COURSE_SLUG}`)).body.cta).toBe('enrol');
    expect((await m.post(`/learn/courses/${pub.id}/enrol`)).body).toMatchObject({ started: true, resumeLessonId: text.id, total: 3, done: 0 });

    const l1 = (await m.get(`/learn/courses/${DEMO_COURSE_SLUG}/lessons/${text.id}`)).body;
    expect(l1).toMatchObject({ locked: false, nextId: video.id, prevId: null, lesson: { kind: 'text', done: false } });
    expect(l1.lesson.body).toContain('<pre><code>');
    expect((await m.put(`/learn/lessons/${text.id}/complete`)).body).toMatchObject({ done: 1, total: 3, percent: 33 });

    // Opening the video lesson makes it the place to come back to.
    const l2 = (await m.get(`/learn/courses/${DEMO_COURSE_SLUG}/lessons/${video.id}`)).body;
    expect(l2.lesson.video).toMatchObject({ youtubeId: 'M7lc1UVf-VE', position: 0, percent: 0 });
    expect((await m.get(`/learn/courses/${DEMO_COURSE_SLUG}`)).body).toMatchObject({ cta: 'continue', progress: { resumeLessonId: video.id } });

    expect((await m.put(`/learn/lessons/${video.id}/video`, { position: 60, duration: 200 })).body).toMatchObject({ percent: 30, watched: false, done: false });
    // Going back in the video keeps the best share watched but saves the new position.
    expect((await m.put(`/learn/lessons/${video.id}/video`, { position: 20, duration: 200 })).body).toMatchObject({ percent: 30 });
    expect((await m.get(`/learn/courses/${DEMO_COURSE_SLUG}/lessons/${video.id}`)).body.lesson.video).toMatchObject({ position: 20, percent: 30 });
    expect((await m.put(`/learn/lessons/${video.id}/video`, { position: 170, duration: 200 })).body).toMatchObject({ percent: 85, watched: true, done: true });
    expect((await m.put(`/learn/lessons/${text.id}/video`, { position: 1, duration: 2 })).status).toBe(400);

    // The optional lesson gets its tick but does not move the progress bar.
    expect((await m.put(`/learn/lessons/${optional.id}/complete`)).body).toMatchObject({ done: 2, total: 3 });
    const fin = (await m.put(`/learn/lessons/${last.id}/complete`)).body;
    expect(fin).toMatchObject({ done: 3, percent: 100 });
    expect(fin.passedAt).toBeTruthy();
    expect(fin.certificateCode).toBeTruthy();
    expect((await m.get(`/learn/courses/${DEMO_COURSE_SLUG}`)).body.cta).toBe('review');

    const dash = (await m.get('/learn/me')).body;
    expect(dash.continue).toBeNull();
    expect(dash.courses[0]).toMatchObject({ slug: DEMO_COURSE_SLUG });
    expect(dash.certificates[0]).toMatchObject({ code: fin.certificateCode, cpdMinutes: 0 });
    expect((await (await new Client(app).init()).get(`/verify/${fin.certificateCode}`)).status).toBe(200);
  });

  it('shows a paid course to a free member as locked, with no lesson content, and opens it for a Member', async () => {
    const { c, l } = await paidCourse();
    const free = await login(app, (await makeUser(prisma)).email);
    expect((await free.get(`/learn/courses/${c.slug}`)).body).toMatchObject({ cta: 'upgrade', access: 'upgrade', audience: 'Professionals' });
    const locked = await free.get(`/learn/courses/${c.slug}/lessons/${l.id}`);
    expect(locked.status).toBe(200);
    expect(locked.body.locked).toBe(true);
    expect(locked.body.modules[0].lessons[0].locked).toBe(true);
    expect(JSON.stringify(locked.body)).not.toContain('Secret text');
    expect((await free.post(`/learn/courses/${c.id}/enrol`)).status).toBe(403);
    expect((await free.put(`/learn/lessons/${l.id}/complete`)).status).toBe(403);

    const member = await login(app, (await makeUser(prisma, { tierKey: 'member' })).email);
    const open = (await member.get(`/learn/courses/${c.slug}/lessons/${l.id}`)).body;
    expect(open).toMatchObject({ locked: false, lesson: { body: '<p>Secret text</p>' } });
    // The first lesson done finishes this one-lesson course; it has a certificate.
    expect((await member.put(`/learn/lessons/${l.id}/complete`)).body.certificateCode).toBeTruthy();
  });

  it('keeps only the YouTube ID from a pasted link and refuses other links', async () => {
    const { c } = await paidCourse();
    const ok = await staff.post(`/admin/courses/${c.id}/lessons`, { title: 'Video', youtubeUrl: 'https://youtu.be/M7lc1UVf-VE?si=x', videoSummary: '<p>Sum</p><script>x</script>', keyPoints: ['One point'] });
    expect(ok.status).toBe(201);
    expect(ok.body).toMatchObject({ youtubeId: 'M7lc1UVf-VE', kind: 'video', videoSummary: '<p>Sum</p>' });
    expect((await staff.post(`/admin/courses/${c.id}/lessons`, { title: 'Video', youtubeUrl: 'https://vimeo.com/1' })).status).toBe(400);
    // A module from another course is refused.
    const other = await paidCourse();
    const mod = await prisma.courseModule.findFirstOrThrow({ where: { courseId: other.c.id } });
    expect((await staff.post(`/admin/courses/${c.id}/lessons`, { title: 'Wrong module', moduleId: mod.id })).status).toBe(400);
    expect((await staff.del(`/admin/course-modules/${mod.id}`)).status).toBe(400);
  });

  it('flags videos that YouTube reports as private or deleted', async () => {
    const actor = { userId: (await prisma.user.findFirstOrThrow()).id } as never;
    const seen: string[] = [];
    const fake = (async (url: string) => {
      seen.push(url);
      return { ok: false, status: 404 } as Response;
    }) as unknown as typeof fetch;
    const rows = await app.get(LearnService).checkVideos(actor, undefined, fake);
    expect(seen.every((u) => u.startsWith('https://www.youtube.com/oembed?format=json&url='))).toBe(true);
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((r) => r.videoStatus === 'unavailable')).toBe(true);
    const failing = (async () => {
      throw new Error('offline');
    }) as unknown as typeof fetch;
    expect((await app.get(LearnService).checkVideos(actor, undefined, failing)).every((r) => r.videoStatus === 'unknown')).toBe(true);
    // Members see the flag, so the player can offer the summary instead.
    const m = await login(app, (await makeUser(prisma)).email);
    const demo = (await m.get(`/learn/courses/${DEMO_COURSE_SLUG}`)).body;
    await app.get(LearnService).checkVideos(actor, undefined, fake);
    const v = (await m.get(`/learn/courses/${DEMO_COURSE_SLUG}/lessons/${demo.modules[0].lessons[1].id}`)).body;
    expect(v.lesson.video.unavailable).toBe(true);
  });

  it('shares sign-in with the subdomain when COOKIE_DOMAIN is set', async () => {
    const u = await makeUser(prisma);
    process.env.COOKIE_DOMAIN = '.agi.test';
    resetConfigForTests();
    try {
      const csrf = await request(app.getHttpServer()).get('/api/auth/csrf');
      const token = (csrf.headers['set-cookie'] as unknown as string[]).find((c) => c.startsWith('agi_csrf=') && c.includes('Domain=.agi.test'))!;
      expect(token).toBeTruthy();
      const r = await request(app.getHttpServer())
        .post('/api/auth/login')
        .set('Cookie', token.split(';')[0])
        .set('x-csrf-token', decodeURIComponent(token.split(';')[0].split('=')[1]))
        .send({ email: u.email, password: 'correct-horse-battery-9' });
      expect(r.status).toBe(200);
      const set = r.headers['set-cookie'] as unknown as string[];
      expect(set.some((c) => c.startsWith('agi_session=') && /Domain=\.agi\.test/.test(c) && /HttpOnly/.test(c))).toBe(true);
      // The old host-only copy is cleared in the same response.
      expect(set.some((c) => c.startsWith('agi_session=;') && !/Domain=/.test(c))).toBe(true);
    } finally {
      delete process.env.COOKIE_DOMAIN;
      resetConfigForTests();
    }
  });
});
