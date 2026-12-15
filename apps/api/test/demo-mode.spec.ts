import { randomBytes } from 'node:crypto';
import request from 'supertest';
import { config, resetConfigForTests } from '../src/config';
import { MockPaymentProvider } from '../src/modules/payments/mock.provider';
import { createApp } from './helpers';

const PROD = {
  NODE_ENV: 'production',
  SESSION_SECRET: 's'.repeat(40),
  ENCRYPTION_KEY: randomBytes(32).toString('base64'),
  COOKIE_SECURE: 'true',
  ENABLE_DEV_TOOLS: 'false',
};

function withEnv(env: Record<string, string | undefined>, fn: () => void) {
  const before = Object.fromEntries(Object.keys(env).map((k) => [k, process.env[k]]));
  try {
    for (const [k, v] of Object.entries(env)) v === undefined ? delete process.env[k] : (process.env[k] = v);
    resetConfigForTests();
    fn();
  } finally {
    for (const [k, v] of Object.entries(before)) v === undefined ? delete process.env[k] : (process.env[k] = v);
    resetConfigForTests();
  }
}

describe('demo mode (a public demo on Vercel)', () => {
  it('production still refuses the mock payment provider without DEMO_MODE', () => {
    withEnv({ ...PROD, DEMO_MODE: undefined }, () => expect(() => config()).toThrow('mock payment provider cannot run in production'));
  });

  it('production with DEMO_MODE runs on mocks, with every other production rail still on', () => {
    withEnv({ ...PROD, DEMO_MODE: 'true' }, () => expect(config().DEMO_MODE).toBe(true));
    withEnv({ ...PROD, DEMO_MODE: 'true', COOKIE_SECURE: 'false' }, () => expect(() => config()).toThrow('COOKIE_SECURE'));
    withEnv({ ...PROD, DEMO_MODE: 'true', ENABLE_DEV_TOOLS: 'true' }, () => expect(() => config()).toThrow('ENABLE_DEV_TOOLS'));
    withEnv({ ...PROD, DEMO_MODE: 'true', ENCRYPTION_KEY: undefined }, () => expect(() => config()).toThrow('ENCRYPTION_KEY'));
  });

  it('a demo can never use a real provider or hold a real provider key', () => {
    withEnv({ ...PROD, DEMO_MODE: 'true', PAYMENT_PROVIDER: 'flutterwave' }, () => expect(() => config()).toThrow('mock payment, SMS and WhatsApp'));
    withEnv({ ...PROD, DEMO_MODE: 'true', SMS_PROVIDER: 'pindo' }, () => expect(() => config()).toThrow('mock payment, SMS and WhatsApp'));
    withEnv({ ...PROD, DEMO_MODE: 'true', FLUTTERWAVE_SECRET_KEY: 'live-looking-key' }, () => expect(() => config()).toThrow('real provider keys'));
    withEnv({ ...PROD, DEMO_MODE: 'true', WHATSAPP_TOKEN: 'token' }, () => expect(() => config()).toThrow('real provider keys'));
  });

  it('the mock provider works out a payment from its reference alone', () => {
    const at = (msAgo: number, sc: string, amount = 50000) => `MOCK-${sc}-${(Date.now() - msAgo).toString(36)}-${amount.toString(36)}-abc`;
    expect(MockPaymentProvider.fromRef(at(0, 'success')).status).toBe('pending'); // still within the simulated delay
    expect(MockPaymentProvider.fromRef(at(10_000, 'success'))).toMatchObject({ status: 'successful', amountRwf: 50000 });
    expect(MockPaymentProvider.fromRef(at(10_000, 'insufficient_funds'))).toMatchObject({ status: 'failed', failureCode: 'insufficient_funds' });
    expect(MockPaymentProvider.fromRef(at(10_000, 'timeout')).status).toBe('pending');
    expect(MockPaymentProvider.fromRef('FLW-12345').status).toBe('pending');
    expect(MockPaymentProvider.fromRef(null).status).toBe('pending');
  });

  it('on Vercel, a request whose /api prefix was stripped still reaches its route', async () => {
    process.env.VERCEL = '1';
    const { app } = await createApp();
    try {
      expect((await request(app.getHttpServer()).get('/health')).status).toBe(200);
      expect((await request(app.getHttpServer()).get('/api/health')).status).toBe(200);
    } finally {
      delete process.env.VERCEL;
      await app.close();
    }
  });
});

describe('why the API could not start (shown on Vercel instead of a bare crash)', () => {
  it('shows configuration problems by setting name, and never a value, host or password', async () => {
    const { startupReason } = await import('../src/startup');
    let caught: unknown;
    withEnv({ ...PROD, DEMO_MODE: undefined }, () => {
      try {
        config();
      } catch (e) {
        caught = e;
      }
    });
    expect(startupReason(caught)).toBe('The mock payment provider cannot run in production');

    class PrismaClientInitializationError extends Error {
      errorCode = 'P1001';
    }
    const db = startupReason(new PrismaClientInitializationError("Can't reach database server at db.secret-host.example:5432 with password hunter2"));
    expect(db).toContain('(P1001)');
    expect(db).not.toMatch(/secret-host|hunter2|5432/);

    const engine = new Error('Prisma Client could not locate the Query Engine for runtime "rhel-openssl-3.0.x" at /var/task/node_modules/.prisma');
    expect(startupReason(engine)).toContain('query engine is missing');
    expect(startupReason(engine)).not.toContain('/var/task');
    expect(startupReason(new Error("Cannot find module '@agi/shared'\nRequire stack:\n- /var/task/apps/api/dist/x.js"))).toContain('missing from the deployment: @agi/shared.');
    expect(startupReason(new Error("Cannot find module '/var/task/private/dir/thing.js'"))).not.toContain('/var/task');
    expect(startupReason(new Error("Cannot find module '/var/task/packages/shared/dist/index.js'"))).toContain('missing from the deployment: shared/dist/index.js.');
    class UnknownDependenciesException extends Error {}
    expect(startupReason(new UnknownDependenciesException('Nest cannot resolve dependencies of the AuthService (?)'))).toContain('decorator metadata');
    expect(startupReason(new Error('ENOENT /var/task/something/private'))).toBe('The API failed while starting. The function logs have the details.');
  });
});

describe('finding the database address on Vercel (Neon names, any prefix)', () => {
  const pg = 'postgres://u:p@pool.example/db';
  const direct = 'postgresql://u:p@direct.example/db';

  it('prefers DATABASE_URL, then the Prisma style name, and keeps pooled and direct apart', async () => {
    const { findDatabaseUrl, databaseVariables } = await import('../src/database-url');
    expect(findDatabaseUrl({ DATABASE_URL: pg, POSTGRES_PRISMA_URL: 'postgres://other' })?.name).toBe('DATABASE_URL');
    const neon = { POSTGRES_URL: pg, POSTGRES_PRISMA_URL: pg, DATABASE_URL_UNPOOLED: direct, POSTGRES_URL_NON_POOLING: direct, PGHOST: 'pool.example' };
    expect(findDatabaseUrl(neon)?.name).toBe('POSTGRES_PRISMA_URL');
    expect(findDatabaseUrl(neon, 'direct')?.name).toBe('DATABASE_URL_UNPOOLED');
    expect(findDatabaseUrl({ STORAGE_DATABASE_URL: pg, STORAGE_DATABASE_URL_UNPOOLED: direct })).toEqual({ name: 'STORAGE_DATABASE_URL', url: pg });
    expect(findDatabaseUrl({ STORAGE_DATABASE_URL: pg }, 'direct')?.name).toBe('STORAGE_DATABASE_URL');
    expect(findDatabaseUrl({ PGHOST: 'x', REDIS_URL: 'redis://x', APP_URL: 'https://x' })).toBeUndefined();
    expect(databaseVariables(neon, 'pooled')).toEqual(['POSTGRES_PRISMA_URL', 'POSTGRES_URL']);
  });

  it('says what to do when no database is connected, without showing values', async () => {
    const { startupReason } = await import('../src/startup');
    const { ConfigError } = await import('../src/config');
    const saved = { ...process.env };
    try {
      for (const k of Object.keys(process.env)) if (/^postgres/i.test(process.env[k] ?? '')) delete process.env[k];
      const reason = startupReason(new ConfigError('Invalid configuration: DATABASE_URL: Required'));
      expect(reason).toContain('connect the database to this project');
      expect(reason).toContain('redeploy');
      process.env.SOME_DATABASE_URL = pg;
      expect(startupReason(new ConfigError('Invalid configuration: DATABASE_URL: Required'))).toBe('Invalid configuration: DATABASE_URL: Required');
    } finally {
      process.env = saved;
    }
  });
});
