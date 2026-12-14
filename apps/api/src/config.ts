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
  // 32 random bytes, base64 (openssl rand -base64 32). Encrypts secrets at rest; separate from SESSION_SECRET.
  ENCRYPTION_KEY: z.string().optional(),
  // Older keys, comma separated, still accepted for reading during a rotation.
  ENCRYPTION_KEY_PREVIOUS: z.string().optional(),

  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  LINKEDIN_CLIENT_ID: z.string().optional(),
  LINKEDIN_CLIENT_SECRET: z.string().optional(),

  PAYMENT_PROVIDER: z.enum(['mock', 'flutterwave']).default('mock'),
  FLUTTERWAVE_BASE_URL: z.string().url().default('https://api.flutterwave.com'),
  FLUTTERWAVE_SECRET_KEY: z.string().optional(),
  FLUTTERWAVE_WEBHOOK_HASH: z.string().optional(),
  MOCK_PAYMENT_DELAY_MS: z.coerce.number().default(3000),

  EMAIL_TRANSPORT: z.enum(['log', 'smtp']).default('log'),
  SMTP_URL: z.string().optional(),
  EMAIL_FROM: z.string().default('AGI Community <no-reply@agi.example>'),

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
});

export type Config = z.infer<typeof schema>;

let cached: Config | null = null;

export function config(): Config {
  if (cached) return cached;
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    throw new Error('Invalid configuration: ' + parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '));
  }
  const c = parsed.data;
  if (c.NODE_ENV === 'production') {
    // Safety rails from build prompt Part 6.3 and F-14: production must never run with mocks or dev secrets.
    if (c.PAYMENT_PROVIDER === 'mock') throw new Error('The mock payment provider cannot run in production');
    if (c.SESSION_SECRET.startsWith('dev-only')) throw new Error('SESSION_SECRET must be set in production');
    if (Buffer.from(c.ENCRYPTION_KEY?.trim() ?? '', 'base64').length !== 32) throw new Error('ENCRYPTION_KEY must be 32 random bytes in base64 in production (openssl rand -base64 32)');
    if (c.ENCRYPTION_KEY?.trim() === c.SESSION_SECRET.trim()) throw new Error('ENCRYPTION_KEY must differ from SESSION_SECRET');
    if (!c.COOKIE_SECURE) throw new Error('COOKIE_SECURE must be true in production');
    if (c.ENABLE_DEV_TOOLS) throw new Error('ENABLE_DEV_TOOLS must be false in production');
  }
  cached = c;
  return c;
}

export function resetConfigForTests() {
  cached = null;
}

export const isDevTools = () => config().NODE_ENV !== 'production' && (config().ENABLE_DEV_TOOLS || config().NODE_ENV === 'test');
