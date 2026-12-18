import type { NestExpressApplication } from '@nestjs/platform-express';
import { createApp, login, makeUser, seedReference } from './helpers';
import type { PrismaService } from '../src/common/prisma.service';

const ALL_CHECKS = { official_domain: true, organisation_exists: true, deadline_confirmed: true, eligibility_confirmed: true, no_fee: true, no_payment_details: true, proper_contact: true };
const future = () => new Date(Date.now() + 20 * 86400_000).toISOString().slice(0, 10);

describe('Phase 2: member sessions, early alerts, remote jobs and webinars', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  beforeAll(async () => {
    ({ app, prisma } = await createApp());
    await seedReference(prisma);
  });
  afterAll(() => app.close());

  it('counts sessions per month, stops at the limit and frees a declined one', async () => {
    const free = await login(app, (await makeUser(prisma)).email);
    expect((await free.get('/me/sessions')).body).toMatchObject({ limit: 0, used: 0, eligible: false });
    expect((await free.post('/me/sessions', { kind: 'application_help', topic: 'Help with my cover letter please' })).status).toBe(403);

    const u = await makeUser(prisma, { tierKey: 'member' });
    const m = await login(app, u.email);
    expect((await m.get('/me/sessions')).body).toMatchObject({ limit: 4, used: 0, eligible: true });
    expect((await m.post('/me/sessions', { kind: 'application_help', topic: 'short' })).status).toBe(400);
    const ids: string[] = [];
    for (let i = 0; i < 4; i++) {
      const r = await m.post('/me/sessions', { kind: 'interview_practice', topic: `Practice interview number ${i + 1} for a bank role` });
      expect(r.status).toBe(201);
      ids.push(r.body.id);
    }
    const over = await m.post('/me/sessions', { kind: 'career_guidance', topic: 'One more session about my career' });
    expect(over.status).toBe(400);
    expect(over.body.code).toBe('limit_reached');
    expect((await m.get('/me/sessions')).body).toMatchObject({ used: 4, limit: 4 });

    const staff = await login(app, (await makeUser(prisma, { roles: ['administrator'], totp: true })).email, true);
    expect((await staff.put(`/admin/sessions/${ids[0]}`, { status: 'declined' })).status).toBe(400); // reason required
    expect((await staff.put(`/admin/sessions/${ids[1]}`, { status: 'scheduled' })).status).toBe(400); // time required
    expect((await staff.put(`/admin/sessions/${ids[0]}`, { status: 'declined', reason: 'We could not find a coach for this topic.' })).status).toBe(200);
    const when = new Date(Date.now() + 3 * 86400_000).toISOString();
    expect((await staff.put(`/admin/sessions/${ids[1]}`, { status: 'scheduled', scheduledAt: when, meetingUrl: 'https://meet.example.com/s1' })).status).toBe(200);

    const mine = (await m.get('/me/sessions')).body;
    expect(mine.used).toBe(3);
    expect(mine.items.find((s: { id: string }) => s.id === ids[1]).meetingUrl).toBe('https://meet.example.com/s1');
    expect(await prisma.notification.count({ where: { userId: u.id, type: 'session_declined' } })).toBe(1);
    expect(await prisma.auditLog.count({ where: { entity: 'member_session', entityId: ids[0] } })).toBe(1);
    expect((await m.post('/me/sessions', { kind: 'career_guidance', topic: 'One more session about my career' })).status).toBe(201);
    expect((await free.get('/admin/sessions')).status).toBe(403);
  });

  it('sends early alerts to members only, and filters remote and paid jobs by country', async () => {
    const member = await makeUser(prisma, { tierKey: 'member' });
    const explorer = await makeUser(prisma);
    const mc = await login(app, member.email);
    const ec = await login(app, explorer.email);
    expect((await mc.put('/me/alerts', { alertsEnabled: true, alertTypes: ['job'], alertPillarIds: [] })).body).toMatchObject({ alertsEnabled: true, early: true });
    expect((await ec.put('/me/alerts', { alertsEnabled: true, alertTypes: ['job'], alertPillarIds: [] })).body).toMatchObject({ alertsEnabled: true, early: false });
    expect((await ec.put('/me/alerts', { alertsEnabled: true, alertTypes: ['not-a-type'] })).status).toBe(400);

    const title = `Remote data analyst ${Date.now()}`;
    const body = { title, organisationName: 'Example Org', type: 'job', officialUrl: 'https://careers.example.org/jobs/2', description: 'Analyse data and build dashboards for our programmes.', deadline: future(), remote: true, eligibleCountries: ['Kenya', 'Rwanda'], salaryText: 'USD 800 a month' };
    const sub = await mc.post('/opportunities', body);
    expect(sub.status).toBe(201);
    const e1 = await login(app, (await makeUser(prisma, { roles: ['opportunities_editor'], totp: true })).email, true);
    const e2 = await login(app, (await makeUser(prisma, { roles: ['opportunities_editor'], totp: true })).email, true);
    expect((await e1.put(`/admin/opportunities/${sub.body.id}`, { ...body, pay: 'paid' })).status).toBe(200);
    await e1.put(`/admin/opportunities/${sub.body.id}/checklist`, { items: ALL_CHECKS });
    await e2.post(`/admin/opportunities/${sub.body.id}/second-check`);
    expect((await e1.post(`/admin/opportunities/${sub.body.id}/publish`)).status).toBe(200);

    expect(await prisma.notification.count({ where: { userId: member.id, type: 'opportunity_alert' } })).toBe(1);
    expect(await prisma.notification.count({ where: { userId: explorer.id, type: 'opportunity_alert' } })).toBe(0);

    const ids = async (q: string) => ((await ec.get(`/opportunities?${q}`)).body.items as { id: string }[]).map((i) => i.id);
    expect(await ids('type=job&mode=remote_or_hybrid&pay=paid&country=kenya')).toContain(sub.body.id);
    expect(await ids('type=job&country=Ghana')).not.toContain(sub.body.id);
    expect(await ids('type=job&pay=unpaid')).not.toContain(sub.body.id);
    expect(await ids('type=job&mode=onsite')).not.toContain(sub.body.id);
    expect((await ec.get('/opportunities/facets?type=job')).body.countries).toEqual(expect.arrayContaining(['Kenya', 'Rwanda']));
    const card = (await ec.get(`/opportunities?type=job&country=Kenya`)).body.items.find((i: { id: string }) => i.id === sub.body.id);
    expect(card).toMatchObject({ pay: 'paid', salaryText: 'USD 800 a month', remote: true });
    expect((await mc.post('/opportunities', { ...body, pay: 'paid' })).body.pay).toBeUndefined(); // members cannot mark a listing as paid
  });

  it('shows webinar speakers and language, emails calendar links and gates the recap', async () => {
    const staff = await login(app, (await makeUser(prisma, { roles: ['event_coordinator'], totp: true })).email, true);
    const start = new Date(Date.now() + 5 * 86400_000);
    const ev = (await staff.post('/admin/events', { title: 'Webinar with a guest', type: 'webinar', language: 'French', startsAt: start.toISOString(), endsAt: new Date(start.getTime() + 3600_000).toISOString(), audience: 'public', status: 'published', videoUrl: 'https://meet.example.com/w' })).body;
    expect((await staff.put(`/admin/events/${ev.id}/speakers`, { speakers: [{ role: 'speaker' }] })).status).toBe(400);
    const sp = await staff.put(`/admin/events/${ev.id}/speakers`, { speakers: [{ name: 'Guest Speaker', title: 'Head of Data, Example Org', role: 'speaker' }] });
    expect(sp.status).toBe(200);
    await staff.put(`/admin/events/${ev.id}/materials`, { recordingUrl: 'https://video.example.com/r', recap: 'Three points from the session.' });

    const anon = await login(app, (await makeUser(prisma)).email);
    const d = (await anon.get(`/events/${ev.slug}`)).body;
    expect(d.language).toBe('French');
    expect(d.speakers[0]).toMatchObject({ name: 'Guest Speaker', title: 'Head of Data, Example Org', photoUrl: null });
    expect(d.recap).toBeNull();
    expect(d.materialsLocked).toBe(true);
    // The test database keeps events from earlier runs, so look through the pages.
    let list: { speakers: unknown[] } | undefined;
    for (let page = 1; !list && page <= 20; page++) {
      const items = (await anon.get(`/events?type=webinar&page=${page}`)).body.items as { id: string; speakers: unknown[] }[];
      if (!items.length) break;
      list = items.find((i) => i.id === ev.id);
    }
    expect(list).toMatchObject({ language: 'French', hasRecap: true, materialsOpen: false });
    expect(list.speakers).toHaveLength(1);

    const u = await makeUser(prisma);
    const c = await login(app, u.email);
    expect((await c.post(`/events/${ev.id}/register`, {})).status).toBe(201);
    const mail = await prisma.outboundMessage.findFirstOrThrow({ where: { userId: u.id, template: 'event_registered' } });
    expect(mail.body).toContain('calendar.google.com/calendar/render');
    expect(mail.body).toContain(`/api/events/${ev.slug}/calendar.ics`);
    expect(mail.body).toContain('(Kigali)');
    expect((await c.get(`/events/${ev.slug}`)).body.recap).toBe('Three points from the session.');
  });
});
