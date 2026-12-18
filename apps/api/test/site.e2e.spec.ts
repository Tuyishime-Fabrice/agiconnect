import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { Client, createApp, login, makeUser, PASSWORD, seedReference } from './helpers';
import type { PrismaService } from '../src/common/prisma.service';
import { RateLimitService } from '../src/common/rate-limit.service';
import { PrivacyService } from '../src/modules/privacy/privacy.module';

/** Pulls the two tokens out of the confirmation email that the sign-up queued. */
async function tokens(prisma: PrismaService, email: string) {
  const m = await prisma.outboundMessage.findFirstOrThrow({ where: { toAddress: email, template: 'newsletter_confirm' }, orderBy: { createdAt: 'desc' } });
  return {
    confirm: m.body.match(/confirm\?token=([\w-]+)/)![1]!,
    unsubscribe: m.body.match(/unsubscribe\?token=([\w-]+)/)![1]!,
    headers: m.headers as Record<string, string>,
  };
}

describe('Site content and newsletter (CMS-10, NTF-09, RPT-06)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  beforeAll(async () => {
    ({ app, prisma } = await createApp());
    await seedReference(prisma);
  });
  afterAll(() => app.close());

  it('needs consent and a topic, confirms by link and unsubscribes with one click', async () => {
    app.get(RateLimitService).reset();
    const c = await new Client(app).init();
    const email = `news-${Date.now()}@test.example`;
    expect((await c.post('/newsletter', { email, topics: ['jobs'], consent: false })).status).toBe(400);
    expect((await c.post('/newsletter', { email, topics: [], consent: true })).status).toBe(400);
    expect((await c.post('/newsletter', { email: email.toUpperCase(), topics: ['jobs', 'webinars'], consent: true })).status).toBe(202);

    const row = await prisma.newsletterSubscriber.findUniqueOrThrow({ where: { email } });
    expect(row.status).toBe('pending');
    expect(row.consentText).toContain('jobs and webinars');
    const tk = await tokens(prisma, email);
    expect(tk.headers['List-Unsubscribe-Post']).toBe('List-Unsubscribe=One-Click');
    expect(tk.headers['List-Unsubscribe']).toContain(tk.unsubscribe);

    expect((await c.post('/newsletter/confirm', { token: tk.confirm })).status).toBe(200);
    expect((await prisma.newsletterSubscriber.findUniqueOrThrow({ where: { email } })).status).toBe('confirmed');
    expect((await c.post('/newsletter/confirm', { token: tk.confirm })).status).toBe(400); // single use

    // A known address gets the same reply and no second email; topics are merged.
    expect((await c.post('/newsletter', { email, topics: ['courses'], consent: true })).status).toBe(202);
    expect(await prisma.outboundMessage.count({ where: { toAddress: email, template: 'newsletter_confirm' } })).toBe(1);
    expect((await prisma.newsletterSubscriber.findUniqueOrThrow({ where: { email } })).topics.sort()).toEqual(['courses', 'jobs', 'webinars']);

    // RFC 8058: a mail app posts without cookies or a CSRF header.
    const r = await request(app.getHttpServer()).post(`/api/newsletter/unsubscribe?token=${tk.unsubscribe}`).type('form').send('List-Unsubscribe=One-Click');
    expect(r.status).toBe(200);
    expect((await prisma.newsletterSubscriber.findUniqueOrThrow({ where: { email } })).status).toBe('unsubscribed');
  });

  it('removes the subscription when the member deletes their account', async () => {
    app.get(RateLimitService).reset();
    const u = await makeUser(prisma);
    const c = await login(app, u.email);
    expect((await c.post('/newsletter', { email: u.email, topics: ['jobs'], consent: true })).status).toBe(202);
    const ex = JSON.parse((await c.get('/me/data-export')).text);
    expect(ex.newsletter.status).toBe('pending');
    expect((await c.post('/me/delete-account', { confirm: 'DELETE', password: PASSWORD })).status).toBe(200);
    await prisma.user.update({ where: { id: u.id }, data: { deletionRequestedAt: new Date(Date.now() - 40 * 86400_000) } });
    await app.get(PrivacyService).dailyRetention();
    expect(await prisma.newsletterSubscriber.count({ where: { email: u.email } })).toBe(0);
  });

  it('hides the home numbers until an admin turns them on, and leaves out demo data', async () => {
    const c = await new Client(app).init();
    expect((await c.get('/numbers')).body).toEqual({ visible: false });
    const admin = await login(app, (await makeUser(prisma, { roles: ['super_admin'], totp: true })).email, true);
    const before = (await admin.get('/admin/numbers')).body;
    await makeUser(prisma, { email: `member-${Date.now()}@agi.test` });
    await makeUser(prisma, { email: `someone-${Date.now()}@demo.agi.example` });
    expect((await admin.get('/admin/numbers')).body.members).toBe(before.members + 1);
    expect((await admin.put('/admin/settings/home.showNumbers', { value: true })).status).toBe(200);
    expect((await c.get('/numbers')).body.visible).toBe(true);
    expect((await admin.put('/admin/settings/home.showNumbers', { value: false })).status).toBe(200);
  });
});
