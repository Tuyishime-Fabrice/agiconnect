import type { NestExpressApplication } from '@nestjs/platform-express';
import { createApp, login, makeUser, seedReference } from './helpers';
import { resetConfigForTests } from '../src/config';
import type { PrismaService } from '../src/common/prisma.service';

/** Launch without a payment provider (PAYMENT_PROVIDER=none, A-27): the free plan only, nobody charged or told they paid. */
describe('Free plan only (no payment provider yet)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  const before = process.env.PAYMENT_PROVIDER;
  beforeAll(async () => {
    process.env.PAYMENT_PROVIDER = 'none';
    resetConfigForTests();
    ({ app, prisma } = await createApp());
    await seedReference(prisma);
  });
  afterAll(async () => {
    await app.close();
    process.env.PAYMENT_PROVIDER = before;
    resetConfigForTests();
  });

  it('shows paid plans as not open, refuses checkout without creating a payment, and closes paid tickets', async () => {
    const member = await makeUser(prisma);
    const c = await login(app, member.email);
    const tiers = (await c.get('/tiers')).body as { key: string; checkoutOpen: boolean }[];
    expect(tiers.find((x) => x.key === 'explorer')!.checkoutOpen).toBe(false);
    expect(tiers.find((x) => x.key === 'professional')!.checkoutOpen).toBe(false);

    const r = await c.post('/membership/checkout', { tierKey: 'professional', method: 'mtn_momo', phone: '0788123456' });
    expect(r.status).toBe(503);
    expect(r.body.code).toBe('payments_closed');
    expect(await prisma.payment.count({ where: { userId: member.id } })).toBe(0);

    const staff = await login(app, (await makeUser(prisma, { roles: ['event_coordinator'], totp: true })).email, true);
    const start = new Date(Date.now() + 2 * 86400_000);
    const ev = await staff.post('/admin/events', { title: 'Paid workshop', type: 'webinar', startsAt: start.toISOString(), endsAt: new Date(start.getTime() + 3600_000).toISOString(), capacity: 10, audience: 'public', cpdMinutes: 60, status: 'published', videoUrl: 'https://meet.example.com/x', priceRwf: 5000 });
    expect(ev.status).toBe(201);
    const view = await c.get(`/events/${ev.body.slug}`);
    expect(view.body.canRegister).toBe(false);
    expect((await c.post(`/events/${ev.body.id}/register`, { method: 'mtn_momo', phone: '0788000000' })).status).toBe(403);
    expect(await prisma.payment.count({ where: { userId: member.id } })).toBe(0);
  });
});
