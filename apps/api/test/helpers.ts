import { Test } from '@nestjs/testing';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { authenticator } from 'otplib';
import { hash } from '@node-rs/argon2';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/bootstrap';
import { PrismaService } from '../src/common/prisma.service';
import { RateLimitService } from '../src/common/rate-limit.service';
import { createCipheriv, createHash, randomBytes } from 'node:crypto';
import { encrypt } from '../src/common/crypto';
import { config } from '../src/config';

export const PASSWORD = 'correct-horse-battery-9';
export const TOTP_SECRET = 'JBSWY3DPEHPK3PXP';

export async function createApp() {
  const mod = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = mod.createNestApplication<NestExpressApplication>({ bodyParser: false, logger: ['error'] });
  configureApp(app);
  // Listen on a real port so concurrent supertest calls share one server instead of racing ephemeral ones.
  await app.listen(0, '127.0.0.1');
  return { app, prisma: app.get(PrismaService), rl: app.get(RateLimitService) };
}

/** A browser-like client: keeps cookies and sends the CSRF header the way the web app does. */
export class Client {
  private cookies = new Map<string, string>();
  constructor(private readonly app: NestExpressApplication) {}

  private store(res: request.Response) {
    const set = res.headers['set-cookie'] as unknown as string[] | undefined;
    for (const c of set ?? []) {
      const [pair] = c.split(';');
      const i = pair.indexOf('=');
      const k = pair.slice(0, i);
      const v = decodeURIComponent(pair.slice(i + 1));
      if (v === '' || /Expires=Thu, 01 Jan 1970/.test(c)) this.cookies.delete(k);
      else this.cookies.set(k, v);
    }
    return res;
  }

  private header() {
    return [...this.cookies].map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('; ');
  }

  async init() {
    this.store(await request(this.app.getHttpServer()).get('/api/auth/csrf'));
    return this;
  }

  async get(path: string) {
    return this.store(await request(this.app.getHttpServer()).get('/api' + path).set('Cookie', this.header()));
  }

  async send(method: 'post' | 'put' | 'delete', path: string, body?: unknown, headers: Record<string, string> = {}) {
    const r = request(this.app.getHttpServer())[method]('/api' + path).set('Cookie', this.header()).set('x-csrf-token', this.cookies.get('agi_csrf') ?? '');
    for (const [k, v] of Object.entries(headers)) r.set(k, v);
    return this.store(await (body === undefined ? r : r.send(body as object)));
  }

  post(path: string, body?: unknown, headers?: Record<string, string>) {
    return this.send('post', path, body ?? {}, headers);
  }
  put(path: string, body?: unknown) {
    return this.send('put', path, body ?? {});
  }
  del(path: string) {
    return this.send('delete', path);
  }
  /** A multipart upload in the field "file", as the admin upload buttons send it. */
  async upload(path: string, buf: Buffer, filename: string, contentType: string) {
    const r = request(this.app.getHttpServer()).post('/api' + path).set('Cookie', this.header()).set('x-csrf-token', this.cookies.get('agi_csrf') ?? '');
    return this.store(await r.attach('file', buf, { filename, contentType }));
  }
  /** A GET of a full path, such as a signed file link that already starts with /api. */
  async raw(path: string) {
    return this.store(await request(this.app.getHttpServer()).get(path).set('Cookie', this.header()));
  }
}

let counter = 0;
export async function makeUser(
  prisma: PrismaService,
  opts: { roles?: string[]; tierKey?: string; totp?: boolean; profile?: Record<string, unknown>; email?: string } = {},
) {
  counter++;
  const email = opts.email ?? `user${counter}-${Date.now()}@test.example`;
  const tiers = await prisma.membershipTier.findMany();
  const tier = (k: string) => tiers.find((t) => t.key === k)!.id;
  const end = new Date(Date.now() + 365 * 86400_000);
  return prisma.user.create({
    data: {
      email,
      emailVerifiedAt: new Date(),
      passwordHash: await hash(PASSWORD),
      totpSecret: opts.totp ? encrypt(TOTP_SECRET) : null,
      totpEnabledAt: opts.totp ? new Date() : null,
      profile: { create: { firstName: 'Test', lastName: `User${counter}`, onboardingCompletedAt: new Date(), ...(opts.profile ?? {}) } },
      roles: { create: (opts.roles ?? []).map((role) => ({ role })) },
      memberships: {
        create: [
          { tierId: tier('explorer'), source: 'signup', startAt: new Date() },
          ...(opts.tierKey ? [{ tierId: tier(opts.tierKey), source: 'grant', startAt: new Date(), endAt: end }] : []),
        ],
      },
    },
  });
}

export async function login(app: NestExpressApplication, email: string, totp = false) {
  app.get(RateLimitService).reset(); // many sign-ins from one test IP
  const c = await new Client(app).init();
  const r = await c.post('/auth/login', { email, password: PASSWORD, ...(totp ? { totp: authenticator.generate(TOTP_SECRET) } : {}) });
  if (r.status !== 200) throw new Error(`login failed ${r.status} ${JSON.stringify(r.body)}`);
  return c;
}

export async function seedReference(prisma: PrismaService) {
  const tiers = [
    { key: 'explorer', name: 'Explorer', priceRwf: 0, isFree: true, selfCheckout: false, order: 0, entitlements: [] as string[] },
    { key: 'member', name: 'Member', priceRwf: 10000, requiresVerification: true, order: 1, sessionsPerMonth: 4, entitlements: ['library.full', 'events.member', 'circles.join', 'directory.search', 'introductions.send', 'certificates', 'cpd', 'alerts.early', 'sessions.book'] },
    { key: 'professional', name: 'Professional', priceRwf: 50000, order: 2, sessionsPerMonth: 4, entitlements: ['library.full', 'events.member', 'circles.join', 'circles.priority', 'directory.search', 'introductions.send', 'certificates', 'cpd', 'mentor.apply', 'alerts.early', 'sessions.book'] },
  ];
  for (const t of tiers) await prisma.membershipTier.upsert({ where: { key: t.key }, create: t, update: { entitlements: t.entitlements, sessionsPerMonth: 'sessionsPerMonth' in t ? t.sessionsPerMonth : 0 } });
  await prisma.pillar.upsert({ where: { slug: 'data-science-ai' }, create: { slug: 'data-science-ai', name: 'Data Science & AI', colour: '#0F2E25', icon: 'cpu' }, update: {} });
}

export const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function until<T>(fn: () => Promise<T>, ok: (v: T) => boolean, ms = 3000): Promise<T> {
  const end = Date.now() + ms;
  let v = await fn();
  while (!ok(v) && Date.now() < end) {
    await wait(25);
    v = await fn();
  }
  return v;
}

/** How the first build encrypted secrets (key derived from SESSION_SECRET), to prove old rows still open. */
export function legacyEncrypt(plain: string): string {
  const key = createHash('sha256').update('enc:' + config().SESSION_SECRET).digest();
  const iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', key, iv);
  const body = Buffer.concat([c.update(plain, 'utf8'), c.final()]);
  return ['v1', iv.toString('base64url'), c.getAuthTag().toString('base64url'), body.toString('base64url')].join('.');
}
