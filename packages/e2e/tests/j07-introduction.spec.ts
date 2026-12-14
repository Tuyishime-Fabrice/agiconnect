import { expect, test } from '@playwright/test';
import { newMember, signIn } from './helpers';

// J7: a paid member finds someone in the directory and asks for an introduction; the other member accepts.
test('J7 request an introduction and accept it', async ({ browser, baseURL }) => {
  const sender = await browser.newContext();
  const page = await sender.newPage();
  await newMember(sender, baseURL!, { prefix: 'j7', paid: true });
  await page.goto('/people?q=Grace');
  await page.getByRole('link', { name: /Grace Uwimana/ }).first().click();
  await expect(page.getByRole('heading', { name: 'Ask for an introduction' })).toBeVisible();
  await page.getByLabel(/A short note/).fill('I am moving into data work and would value ten minutes of advice on your path.');
  await page.getByRole('button', { name: 'Send request' }).click();
  await expect(page.getByText(/Request sent/)).toBeVisible();

  const recipient = await browser.newContext();
  const r = await recipient.newPage();
  await signIn(r, 'student@demo.agi.example');
  await r.goto('/me/introductions');
  await r.getByRole('button', { name: 'Accept and share my contact' }).first().click();
  await expect(r.getByText('Accepted').first()).toBeVisible();
});
