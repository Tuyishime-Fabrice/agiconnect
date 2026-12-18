import type { NestExpressApplication } from '@nestjs/platform-express';
import { createApp, login, makeUser, seedReference } from './helpers';
import type { PrismaService } from '../src/common/prisma.service';

const DAY = 86400_000;
const iso = (ms: number) => new Date(Date.now() + ms).toISOString();

describe('Phase 3: hackathons, mentorship, stories and search', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  beforeAll(async () => {
    ({ app, prisma } = await createApp());
    await seedReference(prisma);
  });
  afterAll(() => app.close());

  it('runs a hackathon: no prizes until entered, project links from registered people only, closed after the deadline', async () => {
    const staff = await login(app, (await makeUser(prisma, { roles: ['event_coordinator'], totp: true })).email, true);
    const base = { type: 'hackathon', language: 'English', audience: 'public', status: 'published', videoUrl: 'https://meet.example.com/h' };
    const ev = (await staff.post('/admin/events', { ...base, title: `Data for farmers ${Date.now()}`, startsAt: iso(-DAY), endsAt: iso(2 * DAY), teamSizeMax: 4, rules: 'Build in teams of up to four.' })).body;
    expect(ev.teamSizeMax).toBe(4);

    const visitor = await login(app, (await makeUser(prisma)).email);
    const d = (await visitor.get(`/events/${ev.slug}`)).body;
    expect(d.hackathon).toMatchObject({ prizes: null, teamSizeMax: 4, rules: 'Build in teams of up to four.', submissionOpen: false, mySubmission: null });
    const list = (await visitor.get('/events?type=hackathon')).body.items.find((x: { id: string }) => x.id === ev.id);
    expect(list.hackathon).toMatchObject({ hasPrizes: false, teamSizeMax: 4 });

    // Not registered yet: cannot send a project.
    expect((await visitor.put(`/events/${ev.id}/submission`, { projectUrl: 'https://github.com/example/app' })).status).toBe(403);
    expect((await visitor.post(`/events/${ev.id}/register`, {})).status).toBe(201);
    expect((await visitor.put(`/events/${ev.id}/submission`, { projectUrl: 'http://insecure.example.com' })).status).toBe(400);
    const sent = await visitor.put(`/events/${ev.id}/submission`, { teamName: 'Team Rain', projectUrl: 'https://github.com/example/app', projectNote: 'A rainfall alert app.' });
    expect(sent.status).toBe(200);
    expect((await visitor.get(`/events/${ev.slug}`)).body.hackathon).toMatchObject({ submissionOpen: true, mySubmission: { teamName: 'Team Rain', projectUrl: 'https://github.com/example/app' } });
    const regs = (await staff.get(`/admin/events/${ev.id}/registrations`)).body;
    expect(regs[0]).toMatchObject({ teamName: 'Team Rain', projectUrl: 'https://github.com/example/app' });

    // Prizes appear only once staff enter them; hackathon fields are dropped on other event types.
    await staff.put(`/admin/events/${ev.id}`, { ...base, title: ev.title, startsAt: ev.startsAt, endsAt: ev.endsAt, teamSizeMax: 4, prizes: 'First place: a certificate.' });
    expect((await visitor.get(`/events/${ev.slug}`)).body.hackathon.prizes).toBe('First place: a certificate.');
    const web = (await staff.post('/admin/events', { ...base, type: 'webinar', status: 'draft', title: 'Not a hackathon', startsAt: iso(DAY), endsAt: iso(DAY + 3600_000), prizes: 'Should not be kept' })).body;
    expect(web.prizes).toBeNull();

    // Deadline before the start is refused; after the deadline, projects are closed.
    expect((await staff.post('/admin/events', { ...base, title: 'Bad dates', startsAt: iso(DAY), endsAt: iso(2 * DAY), submissionClosesAt: iso(0) })).status).toBe(400);
    const closed = (await staff.post('/admin/events', { ...base, title: `Closed hack ${Date.now()}`, startsAt: iso(-3 * DAY), endsAt: iso(DAY), submissionClosesAt: iso(-DAY) })).body;
    await visitor.post(`/events/${closed.id}/register`, {});
    expect((await visitor.put(`/events/${closed.id}/submission`, { projectUrl: 'https://github.com/example/late' })).status).toBe(400);
  });

  it('lists approved mentors and keeps to each mentor’s monthly limit', async () => {
    const mentor = await makeUser(prisma, { profile: { mentorStatus: 'approved', directoryVisible: true, openToIntros: false, mentorMonthlyCap: 1, mentorTopics: ['Banking careers'] } });
    const hidden = await makeUser(prisma, { profile: { mentorStatus: 'approved', directoryVisible: false, mentorTopics: ['Hidden'] } });
    const a = await login(app, (await makeUser(prisma, { tierKey: 'member' })).email);
    const b = await login(app, (await makeUser(prisma, { tierKey: 'member' })).email);
    const explorer = await login(app, (await makeUser(prisma)).email);

    const list = (await a.get('/mentors')).body;
    const row = list.items.find((x: { id: string }) => x.id === mentor.id);
    expect(row).toMatchObject({ spacesLeft: 1, mentorTopics: ['Banking careers'], requested: false });
    expect(list.items.find((x: { id: string }) => x.id === hidden.id)).toBeUndefined();
    expect(list.canRequest).toBe(true);
    expect((await explorer.get('/mentors')).body.canRequest).toBe(false);

    const note = 'I would like advice on moving into banking.';
    expect((await a.post('/introductions', { recipientId: mentor.id, reason: 'career_advice', note })).status).toBe(400);
    expect((await a.post('/introductions', { recipientId: mentor.id, reason: 'mentoring', note })).status).toBe(201);
    expect((await a.get('/mentors')).body.items.find((x: { id: string }) => x.id === mentor.id)).toMatchObject({ spacesLeft: 0, requested: true });
    const full = await b.post('/introductions', { recipientId: mentor.id, reason: 'mentoring', note });
    expect(full.status).toBe(400);
    expect(full.body.code).toBe('mentor_full');
    expect((await explorer.post('/introductions', { recipientId: mentor.id, reason: 'mentoring', note })).status).toBe(403);
  });

  it('publishes a story only with consent, takes it down when withdrawn, and keeps search to public content', async () => {
    const token = `zebra${Date.now()}`;
    const u = await makeUser(prisma);
    const m = await login(app, u.email);
    const story = { name: 'Test Member', role: 'Analyst', outcome: 'job', quote: `I found my first analyst job through a listing ${token}.`, body: 'Longer text.' };
    expect((await m.post('/me/stories', story)).status).toBe(400);
    expect((await m.post('/me/stories', { ...story, consent: false })).status).toBe(400);
    const sent = await m.post('/me/stories', { ...story, consent: true });
    expect(sent.status).toBe(201);
    expect(await prisma.consentRecord.count({ where: { userId: u.id, purpose: 'success_story', granted: true } })).toBe(1);
    expect(((await m.get('/stories')).body as { id: string }[]).find((s) => s.id === sent.body.id)).toBeUndefined();

    const editor = await login(app, (await makeUser(prisma, { roles: ['event_coordinator'], totp: true })).email, true);
    expect((await editor.get('/admin/stories')).status).toBe(403);
    const admin = await login(app, (await makeUser(prisma, { roles: ['administrator'], totp: true })).email, true);
    const pub = await admin.put(`/admin/stories/${sent.body.id}`, { ...story, status: 'published', featured: true });
    expect(pub.status).toBe(200);
    expect(await prisma.notification.count({ where: { userId: u.id, type: 'story_published' } })).toBe(1);
    const featured = (await m.get('/stories?featured=true')).body as { id: string; slug: string }[];
    const live = featured.find((s) => s.id === sent.body.id)!;
    expect(live).toBeTruthy();
    expect((await m.get(`/stories/${live.slug}`)).status).toBe(200);

    const found = (await m.get(`/search?q=${token}`)).body;
    expect(found.counts.stories).toBe(1);
    expect(found.groups.stories[0].href).toBe(`/stories/${live.slug}`);
    expect((await m.get('/search?q=a')).status).toBe(400);

    // The member takes it down: gone from the site and from search, and staff cannot put it back.
    expect((await m.post(`/me/stories/${sent.body.id}/withdraw`)).status).toBe(200);
    expect((await m.get(`/stories/${live.slug}`)).status).toBe(404);
    expect((await m.get(`/search?q=${token}`)).body.total).toBe(0);
    expect((await admin.put(`/admin/stories/${sent.body.id}`, { ...story, status: 'published' })).status).toBe(400);
    expect(await prisma.auditLog.count({ where: { entity: 'story', entityId: sent.body.id } })).toBe(2);

    // Staff may add a story only when they confirm the written consent they hold.
    const staffStory = { name: 'Another Member', outcome: 'scholarship', quote: 'The scholarship list helped me apply in time.', status: 'published' };
    expect((await admin.post('/admin/stories', staffStory)).status).toBe(400);
    expect((await admin.post('/admin/stories', { ...staffStory, consentConfirmed: true, consentNote: 'short' })).status).toBe(400);
    const ok = await admin.post('/admin/stories', { ...staffStory, consentConfirmed: true, consentNote: 'Signed consent form, kept in the shared drive.' });
    expect(ok.status).toBe(201);
    expect(ok.body).toMatchObject({ consentSource: 'staff_recorded', status: 'published' });

    // Search never shows drafts or invitation-only events.
    const ev = await login(app, (await makeUser(prisma, { roles: ['event_coordinator'], totp: true })).email, true);
    const common = { type: 'webinar', language: 'English', startsAt: iso(DAY), endsAt: iso(DAY + 3600_000) };
    await ev.post('/admin/events', { ...common, title: `Draft ${token} event`, status: 'draft', audience: 'public' });
    await ev.post('/admin/events', { ...common, title: `Private ${token} event`, status: 'published', audience: 'invitation' });
    await ev.post('/admin/events', { ...common, title: `Open ${token} event`, status: 'published', audience: 'public' });
    const evs = (await m.get(`/search?q=${token}&kind=events`)).body;
    expect(evs.counts.events).toBe(1);
    expect(evs.groups.events[0].title).toBe(`Open ${token} event`);
  });
});
