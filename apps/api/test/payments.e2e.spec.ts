import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { createApp, login, makeUser, seedReference, until } from './helpers';
import type { PrismaService } from '../src/common/prisma.service';
import { MockPaymentProvider } from '../src/modules/payments/mock.provider';
import { PAYMENT_PROVIDER } from '../src/modules/payments/provider';

describe('Membership payments (PAY)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  beforeAll(async () => {
    ({ app, prisma } = await createApp());
    await seedReference(prisma);
  });
  afterAll(() => app.close());

  const pay = async (c: Awaited<ReturnType<typeof login>>, phone: string, key?: string, tierKey = 'professional') =>
    c.post('/membership/checkout', { tierKey, method: 'mtn_momo', phone }, key ? { 'idempotency-key': key } : {});

  it('activates membership and issues one receipt on success', async () => {
    const u = await makeUser(prisma);
    const c = await login(app, u.email);
    const r = await pay(c, '0788000000');
    expect(r.status).toBe(201);
    expect(r.body.status).toBe('pending');
    const done = await until(() => c.get(`/payments/${r.body.id}`), (x) => x.body.status !== 'pending');
    expect(done.body.status).toBe('successful');
    expect(done.body.receiptNumber).toMatch(/^AGI-\d{4}-\d{6}$/);
    const me = await c.get('/auth/me');
    expect(me.body.user.tierKey).toBe('professional');
    expect(me.body.user.entitlements).toContain('directory.search');
    expect(await prisma.receipt.count({ where: { paymentId: r.body.id } })).toBe(1);
  });

  it.each([
    ['0788000001', 'insufficient_funds'],
    ['0788000003', 'wrong_pin'],
  ])('fails cleanly for phone %s (%s) with a plain reason', async (phone, code) => {
    const u = await makeUser(prisma);
    const c = await login(app, u.email);
    const r = await pay(c, phone);
    const done = await until(() => c.get(`/payments/${r.body.id}`), (x) => x.body.status !== 'pending');
    expect(done.body.status).toBe('failed');
    expect(done.body.failureCode).toBe(code);
    expect(done.body.failureReason).toBeTruthy();
    expect((await c.get('/auth/me')).body.user.isPaid).toBe(false);
  });

  it('handles a duplicate webhook without a second receipt or membership', async () => {
    const u = await makeUser(prisma);
    const c = await login(app, u.email);
    const r = await pay(c, '0788000004');
    await until(() => c.get(`/payments/${r.body.id}`), (x) => x.body.status === 'successful');
    await until(() => prisma.paymentEvent.count({ where: { paymentId: r.body.id } }), (n) => n >= 2);
    expect(await prisma.receipt.count({ where: { paymentId: r.body.id } })).toBe(1);
    expect(await prisma.membership.count({ where: { paymentId: r.body.id } })).toBe(1);
    const events = await prisma.paymentEvent.findMany({ where: { paymentId: r.body.id } });
    expect(events.map((e) => e.processingResult)).toEqual(expect.arrayContaining(['completed', 'duplicate']));
  });

  it('expires a payment that is never confirmed (timeout scenario)', async () => {
    const u = await makeUser(prisma);
    const c = await login(app, u.email);
    const r = await pay(c, '0788000002');
    await prisma.payment.update({ where: { id: r.body.id }, data: { expiresAt: new Date(Date.now() - 1000) } });
    const done = await c.get(`/payments/${r.body.id}`);
    expect(done.body.status).toBe('expired');
  });

  it('returns the same payment for the same idempotency key', async () => {
    const u = await makeUser(prisma);
    const c = await login(app, u.email);
    const a = await pay(c, '0788000000', 'double-click-123');
    const b = await pay(c, '0788000000', 'double-click-123');
    expect(b.body.id).toBe(a.body.id);
    expect(await prisma.payment.count({ where: { userId: u.id } })).toBe(1);
  });

  it('rejects webhooks with a bad signature and logs them', async () => {
    const body = JSON.stringify({ id: 'evt_x', txRef: '00000000-0000-0000-0000-000000000000', status: 'successful' });
    const r = await request(app.getHttpServer()).post('/api/payments/webhook/mock').set('content-type', 'application/json').set('x-mock-signature', 'forged').send(body);
    expect(r.status).toBe(401);
    expect(await prisma.paymentEvent.count({ where: { signatureValid: false } })).toBeGreaterThan(0);
    const sig = MockPaymentProvider.sign(body);
    const ok = await request(app.getHttpServer()).post('/api/payments/webhook/mock').set('content-type', 'application/json').set('x-mock-signature', sig).send(body);
    expect(ok.status).toBe(200);
  });

  it('checks the phone network against the chosen method', async () => {
    const u = await makeUser(prisma);
    const c = await login(app, u.email);
    const r = await c.post('/membership/checkout', { tierKey: 'professional', method: 'airtel_money', phone: '0788123456' });
    expect(r.status).toBe(400);
  });

  it('blocks the student tier until eligibility is shown', async () => {
    const u = await makeUser(prisma);
    const c = await login(app, u.email);
    const r = await c.post('/membership/quote', { tierKey: 'member' });
    expect(r.body.code).toBe('not_eligible');
    await prisma.memberProfile.update({ where: { userId: u.id }, data: { graduationYear: new Date().getUTCFullYear() } });
    expect((await c.post('/membership/quote', { tierKey: 'member' })).body.totalRwf).toBe(10000);
  });

  it('applies waiver codes and completes a full waiver without the provider', async () => {
    const code = `SCHOLAR${Date.now()}`;
    await prisma.waiverCode.create({ data: { code, kind: 'percent', value: 100, maxUses: 1 } });
    const u = await makeUser(prisma);
    const c = await login(app, u.email);
    const r = await c.post('/membership/checkout', { tierKey: 'professional', method: 'mtn_momo', waiverCode: code.toLowerCase() });
    expect(r.body.status).toBe('successful');
    expect(r.body.amountRwf).toBe(0);
    const u2 = await makeUser(prisma);
    const c2 = await login(app, u2.email);
    expect((await c2.post('/membership/quote', { tierKey: 'professional', waiverCode: code })).status).toBe(400);
  });

  it('numbers receipts in sequence without gaps under concurrency', async () => {
    const users = await Promise.all([1, 2, 3, 4, 5].map(() => makeUser(prisma)));
    const clients = await Promise.all(users.map((u) => login(app, u.email)));
    const pays = await Promise.all(clients.map((c) => pay(c, '0788000000')));
    await Promise.all(pays.map((p, i) => until(() => clients[i].get(`/payments/${p.body.id}`), (x) => x.body.status === 'successful')));
    const year = new Date().getUTCFullYear();
    const seqs = (await prisma.receipt.findMany({ where: { year }, orderBy: { seq: 'asc' } })).map((r) => r.seq);
    expect(seqs[0]).toBe(1);
    expect(seqs).toEqual(seqs.map((_, i) => i + 1)); // no gaps and no duplicates
  });

  it('enforces the refund limit: administrators up to the limit, Super Administrator above it', async () => {
    const u = await makeUser(prisma);
    const c = await login(app, u.email);
    const r = await pay(c, '0788000000');
    await until(() => c.get(`/payments/${r.body.id}`), (x) => x.body.status === 'successful');
    const admin = await login(app, (await makeUser(prisma, { roles: ['administrator'], totp: true })).email, true);
    const denied = await admin.post(`/admin/payments/${r.body.id}/refund`, { amountRwf: 1000, reason: 'Duplicate charge' });
    expect(denied.status).toBe(403);
    const sa = await login(app, (await makeUser(prisma, { roles: ['super_admin'], totp: true })).email, true);
    const ok = await sa.post(`/admin/payments/${r.body.id}/refund`, { amountRwf: 50000, reason: 'Member left in first week' });
    expect(ok.status).toBe(200);
    expect(ok.body.status).toBe('refunded');
    expect((await c.get('/auth/me')).body.user.isPaid).toBe(false);
    expect(await prisma.auditLog.count({ where: { action: 'payment.refund', entityId: r.body.id } })).toBe(1);
  });

  it('completes a mock payment on another instance, with no webhook and no memory of it (Vercel demo)', async () => {
    const mock = app.get<MockPaymentProvider>(PAYMENT_PROVIDER);
    const handler = mock.handler;
    mock.handler = null; // the simulated webhook never arrives
    try {
      const u = await makeUser(prisma);
      const c = await login(app, u.email);
      const r = await pay(c, '0788000030');
      mock['state'].clear(); // the next request lands on an instance that never saw this payment
      await new Promise((res) => setTimeout(res, 60));
      const got = await c.get(`/payments/${r.body.id}`);
      expect(got.body.status).toBe('successful');
      expect(await prisma.receipt.count({ where: { paymentId: r.body.id } })).toBe(1);

      const failed = await pay(await login(app, (await makeUser(prisma)).email), '0788000033'); // 3: wrong PIN
      mock['state'].clear();
      await new Promise((res) => setTimeout(res, 60));
      expect((await prisma.payment.findUniqueOrThrow({ where: { id: failed.body.id } })).status).toBe('pending');
      expect(MockPaymentProvider.fromRef((await prisma.payment.findUniqueOrThrow({ where: { id: failed.body.id } })).providerRef)).toMatchObject({ status: 'failed', failureCode: 'wrong_pin' });
    } finally {
      mock.handler = handler;
    }
  });

  describe('admin check with provider', () => {
    const staff = async () => login(app, (await makeUser(prisma, { roles: ['administrator'], totp: true })).email, true);

    it('completes a paid payment whose webhook was lost, once, with an audit entry', async () => {
      const mock = app.get<MockPaymentProvider>(PAYMENT_PROVIDER);
      const handler = mock.handler;
      mock.handler = null; // the provider takes the money but its webhook never arrives
      try {
        const u = await makeUser(prisma);
        const c = await login(app, u.email);
        const r = await pay(c, '0788000010');
        await until(() => mock.query(r.body.id), (q) => q.status === 'successful');
        expect((await prisma.payment.findUniqueOrThrow({ where: { id: r.body.id } })).status).toBe('pending');

        const admin = await staff();
        const res = await admin.post(`/admin/payments/${r.body.id}/check`, {});
        expect(res.status).toBe(200);
        expect(res.body).toEqual({ outcome: 'completed', providerStatus: 'successful', status: 'successful' });
        expect(await prisma.receipt.count({ where: { paymentId: r.body.id } })).toBe(1);
        expect((await c.get('/auth/me')).body.user.tierKey).toBe('professional');

        const again = await admin.post(`/admin/payments/${r.body.id}/check`, {});
        expect(again.body.outcome).toBe('matches');
        expect(await prisma.receipt.count({ where: { paymentId: r.body.id } })).toBe(1);
        expect(await prisma.auditLog.count({ where: { action: 'payment.provider_check', entityId: r.body.id } })).toBe(2);
      } finally {
        mock.handler = handler;
      }
    });

    it('never reopens a closed payment, but flags money taken after it expired', async () => {
      const mock = app.get<MockPaymentProvider>(PAYMENT_PROVIDER);
      const handler = mock.handler;
      mock.handler = null;
      try {
        const u = await makeUser(prisma);
        const c = await login(app, u.email);
        const r = await pay(c, '0788000020');
        await until(() => mock.query(r.body.id), (q) => q.status === 'successful');
        await prisma.payment.update({ where: { id: r.body.id }, data: { status: 'expired' } });
        const res = await (await staff()).post(`/admin/payments/${r.body.id}/check`, {});
        expect(res.body).toEqual({ outcome: 'mismatch', providerStatus: 'successful', status: 'expired' });
        const p = await prisma.payment.findUniqueOrThrow({ where: { id: r.body.id } });
        expect(p.reconciliationStatus).toBe('mismatch');
        expect(await prisma.receipt.count({ where: { paymentId: r.body.id } })).toBe(0);
      } finally {
        mock.handler = handler;
      }
    });

    it('refuses payments that did not go through the provider, and members without permission', async () => {
      const u = await makeUser(prisma);
      const offline = await prisma.payment.create({ data: { userId: u.id, purpose: 'membership', method: 'offline', provider: 'none', amountRwf: 1000, listPriceRwf: 1000, status: 'successful', idempotencyKey: `t-${Date.now()}` } });
      const res = await (await staff()).post(`/admin/payments/${offline.id}/check`, {});
      expect(res.status).toBe(400);
      expect(res.body.code).toBe('no_provider');
      const member = await login(app, u.email);
      expect((await member.post(`/admin/payments/${offline.id}/check`, {})).status).toBe(403);
    });
  });
});
