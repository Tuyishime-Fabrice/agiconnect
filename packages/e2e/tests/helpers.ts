import { expect, type APIRequestContext, type BrowserContext, type Page } from '@playwright/test';
import { authenticator } from 'otplib';

export const PASSWORD = 'demo-password-2026';
/** Demo staff secret printed by the seed. Development data only. */
export const STAFF_TOTP_SECRET = 'JBSWY3DPEHPK3PXP';

export const unique = (prefix: string) => `${prefix}${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`;
export const testEmail = (prefix: string) => `${unique(prefix)}@e2e.agi.example`;

async function csrf(ctx: BrowserContext | APIRequestContext, base: string): Promise<string> {
  const req = 'request' in ctx ? ctx.request : ctx;
  await req.get(`${base}/api/auth/csrf`);
  const state = await req.storageState();
  return state.cookies.find((c) => c.name === 'agi_csrf')?.value ?? '';
}

/** JSON call through the web origin, as the browser would make it. */
export async function api<T = unknown>(ctx: BrowserContext, base: string, method: string, path: string, data?: unknown): Promise<T> {
  const token = method === 'GET' ? '' : await csrf(ctx, base);
  const res = await ctx.request.fetch(`${base}/api${path}`, { method, data, headers: token ? { 'x-csrf-token': token } : {} });
  const body = await res.text();
  if (!res.ok()) throw new Error(`${method} ${path} ${res.status()}: ${body.slice(0, 300)}`);
  return (body ? JSON.parse(body) : undefined) as T;
}

/** Clears the API's rate-limit counters (development tools only) so the suite can run many times an hour. */
export async function resetLimits(ctx: BrowserContext, base: string) {
  await api(ctx, base, 'POST', '/dev/rate-limits/reset');
}

/** Waits for a message from the mock adapters and returns the first link in it that contains `fragment`. */
export async function linkFromOutbox(ctx: BrowserContext, base: string, to: string, fragment: string): Promise<string> {
  for (let i = 0; i < 30; i++) {
    const msgs = await api<{ body: string }[]>(ctx, base, 'GET', `/dev/outbox?to=${encodeURIComponent(to)}`);
    for (const m of msgs) {
      const hit = m.body.match(new RegExp(`https?://[^\\s"']*${fragment}[^\\s"']*`));
      if (hit) return hit[0];
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`No message with ${fragment} for ${to}`);
}

export async function signIn(page: Page, email: string, password = PASSWORD) {
  await page.goto('/login');
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForURL((u) => /^\/(home|onboarding|admin)/.test(u.pathname));
}

/** Staff sign-in through the form, including the authenticator code step (SEC-03). */
export async function signInStaff(page: Page, email = 'admin@demo.agi.example') {
  await resetLimits(page.context(), process.env.BASE_URL || 'http://localhost:3000');
  await page.goto('/login?next=/admin');
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();
  const code = page.locator('input[name=totp]');
  await code.waitFor();
  await code.fill(authenticator.generate(STAFF_TOTP_SECRET));
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForURL((u) => u.pathname.startsWith('/admin'));
}

/** Staff session for setting up data through the API, without the browser UI. */
export async function staffContext(ctx: BrowserContext, base: string) {
  await resetLimits(ctx, base);
  await api(ctx, base, 'POST', '/auth/login', { email: 'admin@demo.agi.example', password: PASSWORD, totp: authenticator.generate(STAFF_TOTP_SECRET) });
}

/** Registers (confirming the email if the setting asks for it) and onboards a member through the API. With `paid`, buys Professional with mock mobile money. */
export async function newMember(ctx: BrowserContext, base: string, opts: { paid?: boolean; prefix?: string } = {}) {
  const email = testEmail(opts.prefix ?? 'member');
  await resetLimits(ctx, base);
  const r = await api<{ status: string }>(ctx, base, 'POST', '/auth/register', { email, password: `${unique('pw')}-Strong!`, firstName: 'Test', lastName: 'Member', acceptTerms: true });
  if (r.status !== 'signed_in') {
    // Email confirmation switched on (setting auth.requireEmailConfirmation): confirm with the link first.
    const link = await linkFromOutbox(ctx, base, email, 'verify-email');
    await api(ctx, base, 'POST', '/auth/verify-email', { token: new URL(link).searchParams.get('token') });
  }
  const pillars = await api<{ id: string }[]>(ctx, base, 'GET', '/pillars');
  await api(ctx, base, 'POST', '/me/onboarding', { pillarIds: [pillars[0].id], careerStage: 'professional', directoryVisible: true, openToIntros: true });
  if (opts.paid) {
    const p = await api<{ id: string }>(ctx, base, 'POST', '/membership/checkout', { tierKey: 'professional', method: 'mtn_momo', phone: '0781234560' });
    await expect
      .poll(async () => (await api<{ status: string }>(ctx, base, 'GET', `/payments/${p.id}`)).status, { timeout: 30_000 })
      .toBe('successful');
  }
  return email;
}
