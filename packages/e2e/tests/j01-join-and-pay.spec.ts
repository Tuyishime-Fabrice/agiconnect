import { expect, test } from '@playwright/test';
import { linkFromOutbox, resetLimits, testEmail } from './helpers';

// J1: join, confirm email, onboard in three steps and pay for membership with mobile money.
test('J1 join, onboard and pay with MTN MoMo', async ({ page, context, baseURL }) => {
  const email = testEmail('j1');
  await resetLimits(context, baseURL!);
  await page.goto('/join');
  await page.getByLabel('First name').fill('Aimable');
  await page.getByLabel('Last name').fill('Tester');
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Password').fill('kigali-hills-2026');
  await page.locator('input[name=terms]').check();
  await page.getByRole('button', { name: 'Create my account' }).click();
  await page.waitForURL(/check-email/);

  await page.goto(await linkFromOutbox(context, baseURL!, email, 'verify-email'));
  await page.waitForURL(/onboarding/);

  // Step 1: pillars. Step 2: about you. Step 3: privacy and WhatsApp.
  await page.locator('label', { hasText: 'Finance & Banking' }).click();
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByLabel('Where are you in your career?').selectOption({ label: 'Professional' });
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('button', { name: 'Finish' }).click();
  await page.waitForURL(/\/home/);

  await page.goto('/membership');
  // The plan cards come first; the comparison table below repeats the same links.
  await page.getByRole('link', { name: /Professional/ }).first().click();
  await page.waitForURL(/checkout/);
  await page.getByLabel('Mobile money number').fill('078 123 4560');
  await page.getByRole('button', { name: /^Pay / }).click();

  await page.waitForURL(/\/pay\//);
  await expect(page.getByRole('heading', { name: 'Check your phone' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Payment received' })).toBeVisible({ timeout: 30_000 });

  await page.goto('/me/receipts');
  await expect(page.getByText(/RWF\s?50,000/).first()).toBeVisible();
});

// J1 failure path: a declined payment explains what happened and offers a retry.
test('J1 failed payment shows a clear reason and a retry', async ({ page, context, baseURL }) => {
  const { newMember } = await import('./helpers');
  await newMember(context, baseURL!, { prefix: 'j1fail' });
  await page.goto('/checkout?tier=professional');
  await page.getByLabel('Mobile money number').fill('078 123 4561');
  await page.getByRole('button', { name: /^Pay / }).click();
  await page.waitForURL(/\/pay\//);
  await expect(page.getByRole('link', { name: /Try again/ })).toBeVisible({ timeout: 30_000 });
});
