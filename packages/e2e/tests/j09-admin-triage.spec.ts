import { expect, test } from '@playwright/test';
import { api, newMember, signInStaff } from './helpers';

// J9: the administrator signs in with two-factor and works through the Today queues.
test('J9 morning triage from the Today screen', async ({ page }) => {
  await signInStaff(page);
  await page.goto('/admin');
  await expect(page.getByRole('heading', { name: 'Today' })).toBeVisible();
  await page.getByRole('link', { name: /Opportunities waiting for review/ }).click();
  await page.waitForURL(/\/admin\/opportunities/);
  await expect(page.getByRole('heading', { name: 'Opportunity review' })).toBeVisible();
  await page.goto('/admin/payments');
  await expect(page.getByRole('heading', { name: 'Payments' })).toBeVisible();
});

test('J9 staff without two-factor cannot open the admin area', async ({ page }) => {
  await page.goto('/admin');
  await page.waitForURL(/\/login/);
});

test('J9 staff check a payment with the provider', async ({ page, browser, baseURL }) => {
  const base = baseURL ?? 'http://localhost:3000';
  const member = await browser.newContext({ baseURL: base });
  await newMember(member, base, { prefix: 'check' });
  const p = await api<{ id: string }>(member, base, 'POST', '/membership/checkout', { tierKey: 'professional', method: 'mtn_momo', phone: '0781234570' });
  await expect.poll(async () => (await api<{ status: string }>(member, base, 'GET', `/payments/${p.id}`)).status, { timeout: 30_000 }).toBe('successful');
  await member.close();

  await signInStaff(page);
  await page.goto(`/admin/payments/${p.id}`);
  await page.getByRole('button', { name: 'Check with provider' }).click();
  await expect(page.getByRole('status')).toContainText('The provider agrees with this payment');
});
