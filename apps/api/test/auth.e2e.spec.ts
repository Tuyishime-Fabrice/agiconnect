import type { NestExpressApplication } from '@nestjs/platform-express';
import { authenticator } from 'otplib';
import { Client, createApp, legacyEncrypt, login, makeUser, PASSWORD, seedReference, TOTP_SECRET } from './helpers';
import { decrypt } from '../src/common/crypto';
import { reencryptSecrets } from '../src/tools/reencrypt-secrets';
import type { PrismaService } from '../src/common/prisma.service';
import { resetConfigForTests } from '../src/config';
import { SettingsService } from '../src/common/settings.service';

describe('Accounts and security (IAM)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  beforeAll(async () => {
    ({ app, prisma } = await createApp());
    await seedReference(prisma);
  });
  afterAll(async () => {
    await setConfirmation(false);
    await app.close();
  });

  /** Email confirmation is a setting (A-26), off by default; the confirmation tests switch it on. */
  const setConfirmation = async (on: boolean) => {
    await prisma.setting.upsert({ where: { key: 'auth.requireEmailConfirmation' }, create: { key: 'auth.requireEmailConfirmation', value: on }, update: { value: on } });
    app.get(SettingsService).clearCache();
  };

  it('without email confirmation, signs a new member in at once and refuses a taken email', async () => {
    await setConfirmation(false);
    const email = `instant.${Date.now()}@test.example`;
    const c = await new Client(app).init();
    const r = await c.post('/auth/register', { email, password: PASSWORD, firstName: 'Instant', lastName: 'Member', acceptTerms: true });
    expect(r.status).toBe(202);
    expect(r.body).toEqual({ status: 'signed_in' });
    const me = await c.get('/auth/me');
    expect(me.status).toBe(200);
    expect(me.body.user.emailVerified).toBe(true);
    expect(await prisma.outboundMessage.count({ where: { toAddress: email, template: 'email_verify' } })).toBe(0);
    // A member area route that needs a confirmed email works straight away.
    expect((await c.get('/me/profile')).status).toBe(200);

    const again = await new Client(app).init();
    const taken = await again.post('/auth/register', { email, password: PASSWORD, firstName: 'X', lastName: 'Y', acceptTerms: true });
    expect(taken.status).toBe(409);
    expect(taken.body.errors[0].field).toBe('email');

    // An older account that never confirmed can use the platform while confirmation is off, and is asked again when it is on.
    const old = await makeUser(prisma);
    await prisma.user.update({ where: { id: old.id }, data: { emailVerifiedAt: null } });
    const o = await login(app, old.email);
    expect((await o.get('/me/profile')).status).toBe(200);
    await setConfirmation(true);
    expect((await o.get('/me/profile')).status).toBe(403);
    await setConfirmation(false);
  });

  describe('with email confirmation switched on', () => {
    beforeAll(() => setConfirmation(true));
    afterAll(() => setConfirmation(false));

  it('registers, verifies email with the link, signs in and reads /me', async () => {
    const email = `new.person.${Date.now()}@test.example`;
    const c = await new Client(app).init();
    const r = await c.post('/auth/register', { email: email, password: PASSWORD, firstName: 'New', lastName: 'Person', acceptTerms: true });
    expect(r.status).toBe(202);
    expect(r.body).toEqual({ status: 'check_email' });

    const user = await prisma.user.findUniqueOrThrow({ where: { email: email } });
    expect(user.passwordHash).toMatch(/^\$argon2id\$/);
    const consents = await prisma.consentRecord.findMany({ where: { userId: user.id } });
    expect(consents.map((x) => x.purpose).sort()).toEqual(['privacy_notice', 'terms']);

    const mail = await prisma.outboundMessage.findFirstOrThrow({ where: { toAddress: user.email, template: 'email_verify' } });
    const token = /token=([A-Za-z0-9_-]+)/.exec(mail.body)![1];
    const v = await c.post('/auth/verify-email', { token });
    expect(v.status).toBe(200);
    expect(v.body.signedIn).toBe(true);

    const me = await c.get('/auth/me');
    expect(me.body.user.email).toBe(email);
    expect(me.body.user.tierKey).toBe('explorer');

    const again = await c.post('/auth/verify-email', { token });
    expect(again.status).toBe(400);
  });

  it('sends the confirmation email at once where no worker runs (SEND_EMAIL_NOW), and queues it otherwise', async () => {
    const register = async (flag: string) => {
      process.env.SEND_EMAIL_NOW = flag;
      resetConfigForTests();
      const email = `now.${flag}.${Date.now()}@test.example`;
      const c = await new Client(app).init();
      expect((await c.post('/auth/register', { email, password: PASSWORD, firstName: 'Now', lastName: 'Person', acceptTerms: true })).status).toBe(202);
      return prisma.outboundMessage.findFirstOrThrow({ where: { toAddress: email, template: 'email_verify' } });
    };
    try {
      const now = await register('true');
      expect(now.status).toBe('sent');
      expect(now.sentAt).not.toBeNull();
      expect(now.attempts).toBe(1);
      const queued = await register('false');
      expect(queued.status).toBe('queued');
      expect(queued.sentAt).toBeNull();
    } finally {
      delete process.env.SEND_EMAIL_NOW;
      resetConfigForTests();
    }
  });

  it('does not reveal whether an email is registered', async () => {
    const u = await makeUser(prisma);
    const c = await new Client(app).init();
    const r = await c.post('/auth/register', { email: u.email, password: PASSWORD, firstName: 'X', lastName: 'Y', acceptTerms: true });
    expect(r.status).toBe(202);
    expect(r.body).toEqual({ status: 'check_email' });
    const f1 = await c.post('/auth/password/forgot', { email: u.email });
    const f2 = await c.post('/auth/password/forgot', { email: 'nobody@test.example' });
    expect([f1.status, f1.body]).toEqual([f2.status, f2.body]);
  });

  });

  it('rejects state-changing requests without the CSRF header', async () => {
    const c = await new Client(app).init();
    const res = await (await import('supertest')).default(app.getHttpServer()).post('/api/auth/login').send({ email: 'a@b.c', password: 'x' });
    expect(res.status).toBe(403);
    expect(res.body.code).toBe('csrf');
    expect(res.headers['content-type']).toContain('application/problem+json');
    expect((await c.post('/auth/login', { email: 'nobody@test.example', password: 'wrong-password' })).status).toBe(401);
  });

  it('returns field errors in RFC 7807 format', async () => {
    const c = await new Client(app).init();
    const r = await c.post('/auth/register', { email: 'bad', password: 'short' });
    expect(r.status).toBe(400);
    expect(r.body.errors.map((e: { field: string }) => e.field)).toEqual(expect.arrayContaining(['email', 'password', 'firstName']));
  });

  it('rejects weak passwords that contain the email name', async () => {
    const c = await new Client(app).init();
    const name = `kamanzi${Date.now()}`;
    const r = await c.post('/auth/register', { email: `${name}@test.example`, password: `${name}-pass`, firstName: 'K', lastName: 'M', acceptTerms: true });
    expect(r.status).toBe(400);
  });

  it('resets the password with a one-time link and signs out other sessions', async () => {
    const u = await makeUser(prisma);
    const old = await login(app, u.email);
    const c = await new Client(app).init();
    await c.post('/auth/password/forgot', { email: u.email });
    const mail = await prisma.outboundMessage.findFirstOrThrow({ where: { toAddress: u.email, template: 'password_reset' } });
    const token = /token=([A-Za-z0-9_-]+)/.exec(mail.body)![1];
    expect((await c.post('/auth/password/reset', { token, password: 'a-brand-new-secret-77' })).status).toBe(200);
    expect((await old.get('/home')).status).toBe(401);
    expect((await c.post('/auth/login', { email: u.email, password: 'a-brand-new-secret-77' })).status).toBe(200);
  });

  it('keeps members out of the admin area and asks staff for two-factor', async () => {
    const member = await makeUser(prisma);
    const m = await login(app, member.email);
    expect((await m.get('/admin/today')).status).toBe(403);

    const staffNoMfa = await makeUser(prisma, { roles: ['administrator'] });
    const s = await login(app, staffNoMfa.email);
    const r = await s.get('/admin/today');
    expect(r.status).toBe(403);
    expect(r.body.code).toBe('mfa_required');

    const staff = await makeUser(prisma, { roles: ['administrator'], totp: true });
    const noCode = await new Client(app).init();
    const r2 = await noCode.post('/auth/login', { email: staff.email, password: PASSWORD });
    expect(r2.body.code).toBe('totp_required');
    const ok = await login(app, staff.email, true);
    expect((await ok.get('/admin/today')).status).toBe(200);
    expect((await ok.get('/admin/tiers')).status).toBe(200);
    // Administrators cannot change tiers: that is Super Administrator only (SRS 3.1).
    expect((await ok.post('/admin/tiers', { key: 'x', name: 'Xx', priceRwf: 1, durationMonths: 12, requiresVerification: false })).status).toBe(403);
  });

  it('accepts each authenticator code only once (replay protection)', async () => {
    const staff = await makeUser(prisma, { roles: ['administrator'], totp: true });
    const code = authenticator.generate(TOTP_SECRET);
    const first = await new Client(app).init();
    expect((await first.post('/auth/login', { email: staff.email, password: PASSWORD, totp: code })).status).toBe(200);
    const again = await new Client(app).init();
    const r = await again.post('/auth/login', { email: staff.email, password: PASSWORD, totp: code });
    expect(r.status).toBe(401);
    expect(r.body.code).toBe('totp_invalid');
  });

  it('moves an authenticator secret from the first build to ENCRYPTION_KEY at sign-in', async () => {
    const staff = await makeUser(prisma, { roles: ['administrator'], totp: true });
    await prisma.user.update({ where: { id: staff.id }, data: { totpSecret: legacyEncrypt(TOTP_SECRET) } });
    await login(app, staff.email, true); // the old secret still works
    const after = await prisma.user.findUniqueOrThrow({ where: { id: staff.id } });
    expect(after.totpSecret?.startsWith('v2.')).toBe(true);
    expect(decrypt(after.totpSecret!)).toBe(TOTP_SECRET);
  });

  it('re-encrypts every stale secret with the bulk command, and is safe to repeat', async () => {
    const a = await makeUser(prisma, { roles: ['administrator'], totp: true });
    await prisma.user.update({ where: { id: a.id }, data: { totpSecret: legacyEncrypt(TOTP_SECRET) } });
    const first = await reencryptSecrets(prisma);
    expect(first.updated).toBeGreaterThanOrEqual(1);
    expect(first.failed).toEqual([]);
    expect((await prisma.user.findUniqueOrThrow({ where: { id: a.id } })).totpSecret?.startsWith('v2.')).toBe(true);
    expect((await reencryptSecrets(prisma)).updated).toBe(0);
  });

  it('limits repeated failed sign-ins', async () => {
    const u = await makeUser(prisma);
    const c = await new Client(app).init();
    const codes: number[] = [];
    for (let i = 0; i < 10; i++) codes.push((await c.post('/auth/login', { email: u.email, password: 'wrong-password' })).status);
    expect(codes).toContain(429);
  });
});
