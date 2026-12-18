import { expect, test } from '@playwright/test';
import { linkFromOutbox, resetLimits, signInStaff, testEmail, unique } from './helpers';

const base = process.env.BASE_URL || 'http://localhost:3000';

// J11: an administrator manages the FAQ and Team without code changes, and a visitor signs up to the newsletter.
test('J11 admin adds a FAQ item that appears on the home page', async ({ page }) => {
  await signInStaff(page);
  const q = `Test question ${unique('q')}?`;
  await page.goto('/admin/faq');
  await page.getByRole('button', { name: 'New' }).click();
  await page.getByLabel('Question').fill(q);
  await page.getByLabel('Answer').fill('A test answer written by the end-to-end test.');
  await page.getByLabel('Home page').check();
  await page.getByLabel('Published').check();
  await page.getByRole('button', { name: 'Create' }).click();
  await expect(page.getByRole('cell', { name: q })).toBeVisible();

  await page.goto('/admin/team');
  await expect(page.getByRole('cell', { name: 'Tech Lead and AI Specialist' })).toBeVisible();
  await expect(page.getByText('Hidden').first()).toBeVisible(); // Benjamin's card is prepared but not shown

  // Staff are sent to /admin, so read the public page in a fresh context.
  const visitor = await page.context().browser()!.newContext();
  const home = await visitor.newPage();
  await home.goto(`${base}/`);
  await expect(home.getByText(q)).toBeVisible();
  await visitor.close();

  await page.goto('/admin/faq');
  await page.getByRole('row', { name: new RegExp(q.replace(/[?]/g, '\\?')) }).getByRole('button', { name: 'Edit' }).click();
  await page.getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByRole('cell', { name: q })).toHaveCount(0);
});

test('J11 visitor signs up to the newsletter and confirms', async ({ page, context }) => {
  await resetLimits(context, base);
  const email = testEmail('news');
  await page.goto('/about');
  const form = page.locator('form', { has: page.locator('#nl-footer-email') });
  await page.fill('#nl-footer-email', email);
  await form.getByText('Courses', { exact: true }).click();
  await page.check('#nl-footer-consent');
  await form.getByRole('button', { name: 'Sign up' }).click();
  await expect(page.getByText('Check your inbox')).toBeVisible();
  const link = await linkFromOutbox(context, base, email, '/newsletter/confirm');
  await page.goto(link.replace(/^https?:\/\/[^/]+/, base));
  await page.getByRole('button', { name: 'Confirm my sign-up' }).click();
  await expect(page.getByText('You are signed up')).toBeVisible();
});
