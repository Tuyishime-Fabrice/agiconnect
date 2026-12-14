import type { NestExpressApplication } from '@nestjs/platform-express';
import { createApp, login, makeUser, seedReference } from './helpers';
import type { PrismaService } from '../src/common/prisma.service';

describe('Directory and introductions (PPL, D-10)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  beforeAll(async () => {
    ({ app, prisma } = await createApp());
    await seedReference(prisma);
  });
  afterAll(() => app.close());

  it('lets paid members search and request; explorers can be listed and receive', async () => {
    const tag = `Visible${Date.now()}`;
    const explorer = await makeUser(prisma, { profile: { directoryVisible: true, openToIntros: true, firstName: tag } });
    const hidden = await makeUser(prisma, { profile: { directoryVisible: false, firstName: 'Hidden' } });
    const free = await login(app, (await makeUser(prisma)).email);
    expect((await free.get('/people')).body.code).toBe('upgrade_required');
    const pro = await login(app, (await makeUser(prisma, { tierKey: 'professional' })).email);
    const s = await pro.get(`/people?q=${tag}`);
    const ids = s.body.items.map((i: { id: string }) => i.id);
    expect(ids).toContain(explorer.id);
    expect(ids).not.toContain(hidden.id);
    const r = await pro.post('/introductions', { recipientId: explorer.id, reason: 'career_advice', note: 'I would value ten minutes of advice on data careers.' });
    expect(r.status).toBe(201);
    expect((await pro.post('/introductions', { recipientId: explorer.id, reason: 'career_advice', note: 'Second request for the same person.' })).status).toBe(409);
    const ex = await login(app, explorer.email);
    const inbox = await ex.get('/me/introductions');
    expect(inbox.body.received).toHaveLength(1);
    expect((await ex.post(`/introductions/${r.body.id}/accept`)).body.status).toBe('accepted');
    const shared = await prisma.notification.findFirstOrThrow({ where: { type: 'intro_accepted' }, orderBy: { createdAt: 'desc' } });
    expect(shared.body).toContain(explorer.email);
  });

  it('hides blocked members both ways', async () => {
    const a = await makeUser(prisma, { tierKey: 'professional', profile: { directoryVisible: true, firstName: 'Alpha' } });
    const b = await makeUser(prisma, { tierKey: 'professional', profile: { directoryVisible: true, firstName: 'Bravo' } });
    const ca = await login(app, a.email);
    await ca.post(`/people/${b.id}/block`);
    const cb = await login(app, b.email);
    expect((await cb.get(`/people/${a.id}`)).status).toBe(404);
    expect((await ca.get(`/people/${b.id}`)).status).toBe(404);
  });
});
