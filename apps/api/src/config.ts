import { z } from 'zod';

const bool = z
  .union([z.boolean(), z.string()])
  .transform((v) => v === true || v === 'true' || v === '1');

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(4000),
  DATABASE_URL: z.string().min(1),
  REDIS_URL: z.string().optional(),
  APP_URL: z.string().url().default('http://localhost:3000'),
  API_PUBLIC_URL: z.string().url().default('http://localhost:3000'),
  SESSION_SECRET: z.string().min(32).default('dev-only-session-secret-change-me-0000000000'),
  COOKIE_SECURE: bool.default(false),
  /** Shares sign-in between www and the AGI Learn subdomain, for example .growthinsightafrica.com. Empty: cookies stay on one host. */
  COOKIE_DOMAIN: z.preprocess((v) => (v === '' ? undefined : v), z.string().regex(/^\.?[a-z0-9.-]+\.[a-z]{2,}$/i, 'COOKIE_DOMAIN must be a domain such as .growthinsightafrica.com').optional()),
  // 32 random bytes, base64 (openssl rand -base64 32). Encrypts secrets at rest; separate from SESSION_SECRET.
  ENCRYPTION_KEY: z.string().optional(),
  // Older keys, comma separated, still accepted for reading during a rotation.
  ENCRYPTION_KEY_PREVIOUS: z.string().optional(),

  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  LINKEDIN_CLIENT_ID: z.string().optional(),
  LINKEDIN_CLIENT_SECRET: z.string().optional(),
  /** LinkedIn's numeric ID for the AGI Community page, so "Add to profile" links the certificate to it. Optional. */
  LINKEDIN_ORGANIZATION_ID: z.preprocess((v) => (v === '' ? undefined : v), z.string().regex(/^\d+$/).optional()),

  // none: no provider connected yet, paid checkout closed and the free plan only (A-27).
  PAYMENT_PROVIDER: z.enum(['mock', 'flutterwave', 'none']).default('mock'),
  FLUTTERWAVE_BASE_URL: z.string().url().default('https://api.flutterwave.com'),
  FLUTTERWAVE_SECRET_KEY: z.string().optional(),
  FLUTTERWAVE_WEBHOOK_HASH: z.string().optional(),
  MOCK_PAYMENT_DELAY_MS: z.coerce.number().default(3000),

  EMAIL_TRANSPORT: z.enum(['log', 'smtp']).default('log'),
  SMTP_URL: z.string().optional(),
  EMAIL_FROM: z.string().default('AGI Community <no-reply@agi.example>'),
  // Send email as soon as it is queued, not by the worker. Defaults to on where Vercel runs the API (no worker there).
  SEND_EMAIL_NOW: z.preprocess((v) => (v === '' ? undefined : v), bool.optional()),

  SMS_PROVIDER: z.enum(['mock', 'pindo']).default('mock'),
  PINDO_TOKEN: z.string().optional(),
  SMS_SENDER_ID: z.string().default('AGI'),

  WHATSAPP_PROVIDER: z.enum(['mock', 'cloud_api']).default('mock'),
  WHATSAPP_TOKEN: z.string().optional(),
  WHATSAPP_PHONE_NUMBER_ID: z.string().optional(),
  WHATSAPP_APP_SECRET: z.string().optional(),
  WHATSAPP_VERIFY_TOKEN: z.string().optional(),

  STORAGE_DRIVER: z.enum(['local', 's3']).default('local'),
  STORAGE_LOCAL_DIR: z.string().default('var/files'),
  S3_ENDPOINT: z.string().optional(),
  S3_REGION: z.string().default('us-east-1'),
  S3_BUCKET: z.string().optional(),
  S3_ACCESS_KEY: z.string().optional(),
  S3_SECRET_KEY: z.string().optional(),

  CHROMIUM_PATH: z.string().optional(),
  ALERT_EMAILS: z.string().default(''),
  ENABLE_DEV_TOOLS: bool.default(false),
  // A public demo (for example on Vercel): mock providers only, demo data allowed, a banner on every page.
  // It can never take real money or send real SMS or WhatsApp messages (see the checks below).
  DEMO_MODE: bool.default(false),
});

export type Config = z.infer<typeof schema>;

/** A configuration problem. Its message names settings, never their values, so it is safe to show. */
export class ConfigError extends Error {}

let cached: Config | null = null;

export function config(): Config {
  if (cached) return cached;
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    throw new ConfigError('Invalid configuration: ' + parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '));
  }
  const c = parsed.data;
  if (c.NODE_ENV === 'production') {
    // Safety rails from build prompt Part 6.3 and F-14: production must never run with mocks or dev secrets.
    // A demo is the one exception, and it must be all mock: it refuses any real provider or provider key.
    if (c.DEMO_MODE) {
      if (c.PAYMENT_PROVIDER !== 'mock' || c.SMS_PROVIDER !== 'mock' || c.WHATSAPP_PROVIDER !== 'mock') throw new ConfigError('DEMO_MODE runs with the mock payment, SMS and WhatsApp providers only');
      if (c.FLUTTERWAVE_SECRET_KEY || c.PINDO_TOKEN || c.WHATSAPP_TOKEN) throw new ConfigError('DEMO_MODE must not be given real provider keys');
    } else if (c.PAYMENT_PROVIDER === 'mock') {
      throw new ConfigError('The mock payment provider cannot run in production');
    }
    if (c.SESSION_SECRET.startsWith('dev-only')) throw new ConfigError('SESSION_SECRET must be set in production');
    if (Buffer.from(c.ENCRYPTION_KEY?.trim() ?? '', 'base64').length !== 32) throw new ConfigError('ENCRYPTION_KEY must be 32 random bytes in base64 in production (openssl rand -base64 32)');
    if (c.ENCRYPTION_KEY?.trim() === c.SESSION_SECRET.trim()) throw new ConfigError('ENCRYPTION_KEY must differ from SESSION_SECRET');
    if (!c.COOKIE_SECURE) throw new ConfigError('COOKIE_SECURE must be true in production');
    if (c.ENABLE_DEV_TOOLS) throw new ConfigError('ENABLE_DEV_TOOLS must be false in production');
    if (c.EMAIL_TRANSPORT === 'smtp' && !c.SMTP_URL) throw new ConfigError('EMAIL_TRANSPORT=smtp needs SMTP_URL');
  }
  cached = c;
  return c;
}

export function resetConfigForTests() {
  cached = null;
}

export const isDevTools = () => config().NODE_ENV !== 'production' && (config().ENABLE_DEV_TOOLS || config().NODE_ENV === 'test');
