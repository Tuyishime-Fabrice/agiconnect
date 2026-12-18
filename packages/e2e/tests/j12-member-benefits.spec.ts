import { expect, test } from '@playwright/test';
import { newMember, signInStaff } from './helpers';

const base = process.env.BASE_URL || 'http://localhost:3000';

// J12: a paid member books a one-to-one session and chooses email alerts; staff book the session.
test('J12 member requests a session, sets alerts, and staff book it', async ({ page, context, browser }) => {
  const email = await newMember(context, base, { paid: true, prefix: 'j12' });
  await page.goto('/home');
  const card = page.locator('#sessions');
  await expect(card.getByText('0 of 4 sessions used this month')).toBeAttached();
  await card.getByText('Request a session').click();
  await card.getByLabel('What do you need?').selectOption('application_help');
  await card.getByLabel('Tell us what you would like to work on').fill('Review my cover letter for a junior analyst role.');
  await card.getByRole('button', { name: 'Send request' }).click();
  await expect(card.getByText('Request sent.')).toBeVisible();
  await expect(card.getByText('1 of 4 sessions used this month')).toBeAttached();

  await page.goto('/me/settings');
  const alerts = page.locator('#alerts');
  await alerts.getByLabel('Email me about new listings in my fields').check();
  await alerts.getByLabel('Job', { exact: true }).check();
  await alerts.getByRole('button', { name: 'Save alerts' }).click();
  await expect(alerts.getByText('Alerts saved.')).toBeVisible();

  const staff = await browser.newContext({ baseURL: base });
  const admin = await staff.newPage();
  await signInStaff(admin);
  await admin.goto('/admin/sessions');
  const row = admin.getByRole('row', { name: new RegExp(email.replace(/[.+]/g, '\\$&')) });
  await row.getByRole('button', { name: 'Update' }).click();
  await admin.getByLabel('Status').last().selectOption('scheduled');
  const when = new Date(Date.now() + 2 * 86400_000);
  await admin.getByLabel('Date and time (Kigali)').fill(`${when.toISOString().slice(0, 10)}T15:00`);
  await admin.getByLabel('Meeting link').fill('https://meet.example.com/j12');
  await admin.getByRole('button', { name: 'Save' }).click();
  await expect(row.getByText('Booked')).toBeVisible();
  await staff.close();

  await page.goto('/home');
  await expect(card.getByText('Booked')).toBeVisible();
  await expect(card.getByRole('link', { name: /Join/ })).toHaveAttribute('href', 'https://meet.example.com/j12');
});

// J12: a visitor uses the new listing pages and every plan on the comparison has a working button.
test('J12 visitor filters remote jobs, sees webinars and compares plans', async ({ page, request }) => {
  await page.goto('/opportunities/remote-jobs');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Remote work');
  await expect(page.getByRole('link', { name: 'Internships' })).toBeVisible();

  await page.goto('/events/webinars');
  await expect(page.getByRole('heading', { name: 'Coming up' })).toBeVisible();

  await page.goto('/membership');
  const table = page.getByRole('region', { name: 'Compare the plans' });
  await expect(table.getByRole('row', { name: /One-to-one sessions/ })).toContainText('Up to 4 a month');
  const links = table.locator('tfoot a');
  const count = await links.count();
  expect(count).toBe(4);
  for (let i = 0; i < count; i++) {
    const href = await links.nth(i).getAttribute('href');
    expect((await request.get(base + href)).status(), href!).toBe(200);
  }
});
