import type { NestExpressApplication } from '@nestjs/platform-express';
import { Client, createApp, login, makeUser, seedReference, until } from './helpers';
import type { PrismaService } from '../src/common/prisma.service';

describe('Events, attendance and certificates (EVT, REC)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  beforeAll(async () => {
    ({ app, prisma } = await createApp());
    await seedReference(prisma);
  });
  afterAll(() => app.close());

  async function staffEvent(over: Record<string, unknown> = {}) {
    const staff = await login(app, (await makeUser(prisma, { roles: ['event_coordinator'], totp: true })).email, true);
    const start = new Date(Date.now() + 2 * 86400_000);
    const r = await staff.post('/admin/events', { title: 'Data careers evening', type: 'webinar', startsAt: start.toISOString(), endsAt: new Date(start.getTime() + 3600_000).toISOString(), capacity: 1, audience: 'public', cpdMinutes: 60, status: 'published', videoUrl: 'https://meet.example.com/x', ...over });
    expect(r.status).toBe(201);
    return { staff, event: r.body };
  }

  it('waitlists when full and promotes when a place opens', async () => {
    const { event } = await staffEvent();
    const a = await login(app, (await makeUser(prisma)).email);
    const b = await login(app, (await makeUser(prisma)).email);
    expect((await a.post(`/events/${event.id}/register`)).body.registration.status).toBe('registered');
    expect((await b.post(`/events/${event.id}/register`)).body.registration.status).toBe('waitlisted');
    await a.del(`/events/${event.id}/registration`);
    const d = await b.get(`/events/${event.slug}`);
    expect(d.body.myRegistration.status).toBe('registered');
    expect(d.body.joinUrl).toBeNull(); // the link appears only shortly before the start
  });

  it('checks in by QR, finalises attendance and issues a verifiable certificate with CPD', async () => {
    const { staff, event } = await staffEvent({ capacity: 10 });
    const u = await makeUser(prisma);
    const m = await login(app, u.email);
    await m.post(`/events/${event.id}/register`);
    const t = await m.get(`/events/${event.id}/ticket`);
    expect(t.body.qr).toMatch(/^data:image\/png;base64,/);
    const ci = await staff.post(`/admin/events/${event.id}/checkin`, { token: `AGI:${t.body.token}` });
    expect(ci.body.status).toBe('ok');
    expect((await staff.post(`/admin/events/${event.id}/checkin`, { token: t.body.token })).body.status).toBe('already');
    const f = await staff.post(`/admin/events/${event.id}/finalise`);
    expect(f.body.attended).toBe(1);
    const certs = await m.get('/me/certificates');
    expect(certs.body).toHaveLength(1);
    const pub = await new Client(app).init();
    const v = await pub.get(`/verify/${certs.body[0].code}`);
    expect(v.body.valid).toBe(true);
    expect(v.body.recipientName).toContain('Test');
    expect((await m.get('/me/cpd')).body.totalMinutes).toBe(60);
    expect((await m.get('/me/points')).body.total).toBeGreaterThan(0);
    expect((await pub.get('/verify/AGI-NOPE-NOPE')).status).toBe(404);
  });

  it('keeps member-only events for paid tiers', async () => {
    const { event } = await staffEvent({ audience: 'members', capacity: 5 });
    const free = await login(app, (await makeUser(prisma)).email);
    expect((await free.post(`/events/${event.id}/register`)).status).toBe(403);
    const paid = await login(app, (await makeUser(prisma, { tierKey: 'professional' })).email);
    expect((await paid.post(`/events/${event.id}/register`)).status).toBe(201);
  });

  it('confirms a paid event registration after payment', async () => {
    const { event } = await staffEvent({ capacity: 5, priceRwf: 5000 });
    const m = await login(app, (await makeUser(prisma)).email);
    expect((await m.post(`/events/${event.id}/register`)).body.code).toBe('payment_required');
    const r = await m.post(`/events/${event.id}/register`, { method: 'mtn_momo', phone: '0788000000' });
    expect(r.body.registration.status).toBe('payment_pending');
    await until(() => m.get(`/payments/${r.body.payment.id}`), (x) => x.body.status === 'successful');
    expect((await m.get(`/events/${event.slug}`)).body.myRegistration.status).toBe('registered');
  });
});
