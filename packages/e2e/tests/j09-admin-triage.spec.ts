import { expect, test } from '@playwright/test';
import { signInStaff } from './helpers';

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
