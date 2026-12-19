import type { NestExpressApplication } from '@nestjs/platform-express';
import { createApp, login, makeUser, seedReference } from './helpers';
import type { PrismaService } from '../src/common/prisma.service';

const ALL_CHECKS = { official_domain: true, organisation_exists: true, deadline_confirmed: true, eligibility_confirmed: true, no_fee: true, no_payment_details: true, proper_contact: true };
const future = () => new Date(Date.now() + 20 * 86400_000).toISOString().slice(0, 10);

describe('Verified opportunities (OPP)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  beforeAll(async () => {
    ({ app, prisma } = await createApp());
    await seedReference(prisma);
  });
  afterAll(() => app.close());

  const submit = async (c: Awaited<ReturnType<typeof login>>, over: Record<string, unknown> = {}) =>
    c.post('/opportunities', { title: 'Junior data analyst', organisationName: 'Example Org', type: 'job', officialUrl: 'https://careers.example.org/jobs/1', description: 'Analyse data and build dashboards for our programmes.', deadline: future(), ...over });

  it('flags scam signals and blocks publication', async () => {
    const m = await login(app, (await makeUser(prisma)).email);
    const r = await submit(m, { description: 'Pay a processing fee via momo number 0781234567 to start', officialUrl: 'https://bit.ly/abc' });
    expect(r.status).toBe(201);
    expect(r.body.redFlagCount).toBeGreaterThanOrEqual(2);
    expect(r.body.sourceTrustLevel).toBe(3);
    const ed = await login(app, (await makeUser(prisma, { roles: ['opportunities_editor'], totp: true })).email, true);
    await ed.put(`/admin/opportunities/${r.body.id}/checklist`, { items: ALL_CHECKS });
    const p = await ed.post(`/admin/opportunities/${r.body.id}/publish`);
    expect(p.status).toBe(400);
    expect(p.body.code).toBe('red_flags');
  });

  it('needs the full checklist, and a second reviewer for unknown sources', async () => {
    const m = await login(app, (await makeUser(prisma)).email);
    // A word only this listing has, so the search finds it however many test listings exist.
    const word = `zebra${Date.now().toString(36)}`;
    const r = await submit(m, { title: `Junior data analyst ${word}` });
    const e1 = await login(app, (await makeUser(prisma, { roles: ['opportunities_editor'], totp: true })).email, true);
    const e2 = await login(app, (await makeUser(prisma, { roles: ['opportunities_editor'], totp: true })).email, true);
    expect((await e1.post(`/admin/opportunities/${r.body.id}/publish`)).body.code).toBe('checklist_incomplete');
    await e1.put(`/admin/opportunities/${r.body.id}/checklist`, { items: ALL_CHECKS });
    expect((await e1.post(`/admin/opportunities/${r.body.id}/publish`)).body.code).toBe('second_check_required');
    expect((await e1.post(`/admin/opportunities/${r.body.id}/second-check`)).status).toBe(403);
    expect((await e2.post(`/admin/opportunities/${r.body.id}/second-check`)).status).toBe(200);
    const pub = await e1.post(`/admin/opportunities/${r.body.id}/publish`);
    expect(pub.status).toBe(200);
    expect(pub.body.status).toBe('published');
    const list = await m.get(`/opportunities?q=${word}`);
    expect(list.body.items.map((i: { id: string }) => i.id)).toContain(r.body.id);
    const n = await prisma.notification.findFirst({ where: { type: 'opportunity_published' } });
    expect(n).toBeTruthy();
  });

  it('hides an opportunity after three reports until reviewed', async () => {
    const ed = await login(app, (await makeUser(prisma, { roles: ['opportunities_editor'], totp: true })).email, true);
    const r = await submit(ed, { title: 'Reported role' });
    expect(r.body.sourceTrustLevel).toBe(1);
    await ed.put(`/admin/opportunities/${r.body.id}/checklist`, { items: ALL_CHECKS });
    expect((await ed.post(`/admin/opportunities/${r.body.id}/publish`)).status).toBe(200);
    for (let i = 0; i < 3; i++) {
      const m = await login(app, (await makeUser(prisma)).email);
      await m.post(`/opportunities/${r.body.id}/report`, { reason: 'Looks like a scam' });
    }
    const o = await prisma.opportunity.findUniqueOrThrow({ where: { id: r.body.id } });
    expect(o.status).toBe('under_review');
    const anon = await login(app, (await makeUser(prisma)).email);
    expect((await anon.get(`/opportunities/${o.slug}`)).status).toBe(404);
  });

  it('saves with a deadline reminder and records outcomes', async () => {
    const ed = await login(app, (await makeUser(prisma, { roles: ['opportunities_editor'], totp: true })).email, true);
    const r = await submit(ed, { title: 'Scholarship to save' });
    await ed.put(`/admin/opportunities/${r.body.id}/checklist`, { items: ALL_CHECKS });
    await ed.post(`/admin/opportunities/${r.body.id}/publish`);
    const m = await login(app, (await makeUser(prisma)).email);
    const s = await m.put(`/opportunities/${r.body.id}/save`, { remind: true });
    expect(s.body.remindAt).toBeTruthy();
    expect((await m.put(`/opportunities/${r.body.id}/outcome`, { outcome: 'applied' })).body.outcome).toBe('applied');
    expect((await m.get('/me/saved')).body[0].myOutcome).toBe('applied');
  });
});
