import { expect, test } from '@playwright/test';

// SEC: every page carries a strict Content-Security-Policy with a fresh nonce, and HSTS.
test('pages send a nonce-based Content-Security-Policy and HSTS', async ({ request }) => {
  const nonces = new Set<string>();
  for (const path of ['/', '/login', '/offline']) {
    const res = await request.get(path);
    expect(res.status()).toBe(200);
    const csp = res.headers()['content-security-policy'] ?? '';
    const nonce = csp.match(/'nonce-([^']+)'/)?.[1];
    expect(nonce, `nonce on ${path}`).toBeTruthy();
    nonces.add(nonce!);
    expect(csp).toContain("'strict-dynamic'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).not.toContain('unsafe-eval');
    // Next.js puts the same nonce on its scripts, so they run and nothing else does.
    expect(await res.text()).toContain(`nonce="${nonce}"`);
    expect(res.headers()['strict-transport-security']).toBe('max-age=31536000');
  }
  expect(nonces.size).toBe(3);
});

test('no Content-Security-Policy violations while using the site', async ({ page }) => {
  const violations: string[] = [];
  page.on('console', (m) => {
    if (/Content Security Policy/i.test(m.text())) violations.push(m.text());
  });
  for (const path of ['/', '/membership', '/events', '/opportunities', '/login', '/offline']) await page.goto(path, { waitUntil: 'networkidle' });
  // A client component still responds, so the app's own scripts were allowed.
  await page.goto('/login');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.locator('[aria-invalid=true], [role=alert]').first()).toBeVisible();
  expect(violations).toEqual([]);
});

test('the offline page appears without a connection', async ({ page, context }) => {
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  await page.reload(); // the service worker now controls the page
  await context.setOffline(true);
  await page.goto('/never-visited-page').catch(() => undefined);
  await expect(page.getByRole('link', { name: /try again/i })).toBeVisible();
  await context.setOffline(false);
});
