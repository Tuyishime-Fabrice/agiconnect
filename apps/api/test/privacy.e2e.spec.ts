import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { createApp, login, makeUser, PASSWORD, seedReference } from './helpers';
import type { PrismaService } from '../src/common/prisma.service';
import { PrivacyService } from '../src/modules/privacy/privacy.module';
import { NotificationService } from '../src/infra/notifications.service';

describe('Privacy, consent and messaging (PRV, NTF)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  beforeAll(async () => {
    ({ app, prisma } = await createApp());
    await seedReference(prisma);
  });
  afterAll(() => app.close());

  it('exports my data and anonymises the account after the grace period', async () => {
    const u = await makeUser(prisma, { profile: { bio: 'Analyst in Kigali', directoryVisible: true } });
    const c = await login(app, u.email);
    const ex = await c.get('/me/data-export');
    expect(ex.status).toBe(200);
    const data = JSON.parse(ex.text);
    expect(data.user.email).toBe(u.email);
    expect(data.profile.bio).toBe('Analyst in Kigali');

    expect((await c.post('/me/delete-account', { confirm: 'DELETE', password: 'wrong' })).status).toBe(400);
    expect((await c.post('/me/delete-account', { confirm: 'DELETE', password: PASSWORD })).status).toBe(200);
    expect((await c.get('/home')).status).toBe(401);
    await prisma.user.update({ where: { id: u.id }, data: { deletionRequestedAt: new Date(Date.now() - 40 * 86400_000) } });
    await app.get(PrivacyService).dailyRetention();
    const after = await prisma.user.findUniqueOrThrow({ where: { id: u.id }, include: { profile: true } });
    expect(after.status).toBe('deleted');
    expect(after.email).not.toBe(u.email);
    expect(after.profile?.bio).toBeNull();
    expect(after.profile?.directoryVisible).toBe(false);
  });

  it('sends WhatsApp only with consent, and STOP opts out', async () => {
    const u = await makeUser(prisma);
    const n = app.get(NotificationService);
    const msg = { category: 'event_reminders' as const, type: 't1', title: 'Reminder', body: 'Soon', urgent: true, whatsapp: { template: 'event_reminder', params: ['x'], pricing: 'utility' as const } };
    await n.notify(u.id, msg);
    expect(await prisma.outboundMessage.count({ where: { userId: u.id, channel: 'whatsapp' } })).toBe(0);
    const c = await login(app, u.email);
    expect((await c.put('/me/whatsapp', { granted: true, phone: '0788555666' })).status).toBe(200);
    await n.notify(u.id, { ...msg, type: 't2' });
    expect(await prisma.outboundMessage.count({ where: { userId: u.id, channel: 'whatsapp' } })).toBe(1);
    await request(app.getHttpServer())
      .post('/api/whatsapp/webhook')
      .send({ entry: [{ changes: [{ value: { messages: [{ from: '250788555666', type: 'text', text: { body: 'stop' } }] } }] }] })
      .expect(200);
    await n.notify(u.id, { ...msg, type: 't3' });
    expect(await prisma.outboundMessage.count({ where: { userId: u.id, channel: 'whatsapp' } })).toBe(1);
  });

  it('does not let members switch off payment emails', async () => {
    const c = await login(app, (await makeUser(prisma)).email);
    const r = await c.put('/me/preferences', { items: [{ category: 'payments', channel: 'email', enabled: false }] });
    expect(r.status).toBe(400);
    expect((await c.put('/me/preferences', { items: [{ category: 'digest', channel: 'email', enabled: false }] })).status).toBe(200);
  });

  it('keeps the audit log append-only', async () => {
    await prisma.auditLog.create({ data: { action: 'test', entity: 'test' } });
    await expect(prisma.auditLog.deleteMany({ where: { action: 'test' } })).rejects.toThrow();
  });
});
