import { expect, test } from '@playwright/test';
import { newMember, signInStaff, unique } from './helpers';

// J5: a member shares an opportunity; an admin completes the checklist. A member's submission is trust level 3,
// so a second staff member records a second check before it can be published.
test('J5 submit, verify with the checklist and publish', async ({ browser, baseURL }) => {
  const member = await browser.newContext();
  const page = await member.newPage();
  await newMember(member, baseURL!, { prefix: 'j5' });
  const word = unique('');
  const title = `Graduate analyst programme ${word}`;
  await page.goto('/opportunities/submit');
  await page.getByLabel('Title').fill(title);
  await page.getByLabel('Organisation').fill('Example Microfinance Ltd');
  await page.getByLabel('Official link').fill('https://careers.example.org/graduate-analyst');
  await page.getByLabel('Deadline', { exact: true }).fill(new Date(Date.now() + 30 * 86400_000).toISOString().slice(0, 10));
  await page.getByLabel('Description').fill('Twelve month graduate programme in credit analysis for recent graduates in Kigali.');
  await page.getByRole('button', { name: 'Send for checking' }).click();
  await expect(page.getByText(/Thank you|received/i).first()).toBeVisible();

  const staff = await browser.newContext();
  const admin = await staff.newPage();
  await signInStaff(admin);
  await admin.goto('/admin/opportunities');
  await admin.getByRole('link', { name: title }).click();
  const boxes = admin.getByRole('listitem').getByRole('checkbox');
  await expect(boxes).toHaveCount(7); // the seven checks from the build prompt, once the page has loaded
  for (const box of await boxes.all()) await box.check();
  await admin.getByRole('button', { name: 'Save checklist' }).click();
  await expect(admin.getByText('In review').first()).toBeVisible();

  const second = await (await browser.newContext()).newPage();
  await signInStaff(second, 'editor@demo.agi.example');
  await second.goto(admin.url());
  await second.getByRole('button', { name: 'Record my second check' }).click();
  await expect(second.getByText('Second check recorded').first()).toBeVisible();
  await second.getByRole('button', { name: 'Publish' }).click();
  await expect(second.getByText('Published').first()).toBeVisible();

  const anon = await browser.newContext();
  const pub = await anon.newPage();
  // Searched by its own word, so it is found however many test listings exist.
  await pub.goto(`/opportunities?q=${word}`);
  await expect(pub.getByText(title)).toBeVisible();
});
