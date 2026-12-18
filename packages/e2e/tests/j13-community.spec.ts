import { expect, test } from '@playwright/test';
import { api, newMember, staffContext, unique } from './helpers';

const base = process.env.BASE_URL || 'http://localhost:3000';
const at = (ms: number) => new Date(Date.now() + ms).toISOString();
const DAY = 86400_000;

// J13: a registered member sends a hackathon project; prizes stay hidden until staff enter them.
test('J13 member takes part in a hackathon and sends a project', async ({ page, context, browser }) => {
  const staff = await browser.newContext({ baseURL: base });
  await staffContext(staff, base);
  const title = `E2E hackathon ${unique('h')}`;
  const ev = await api<{ id: string; slug: string }>(staff, base, 'POST', '/admin/events', {
    type: 'hackathon', title, language: 'English', audience: 'public', status: 'published', videoUrl: 'https://meet.example.com/j13',
    startsAt: at(-DAY), endsAt: at(3 * DAY), teamSizeMax: 3, rules: 'Teams of up to three.',
  });

  await page.goto('/events/hackathons');
  await expect(page.getByRole('link', { name: new RegExp(title) }).first()).toBeVisible();

  await newMember(context, base, { prefix: 'j13h' });
  await api(context, base, 'POST', `/events/${ev.id}/register`, {});
  await page.goto(`/events/${ev.slug}`);
  await expect(page.getByText('Prizes to be announced')).toBeVisible();
  await expect(page.getByText('Teams of up to 3')).toBeVisible();
  await page.getByLabel('Team name (optional)').fill('Team Rain');
  await page.getByLabel('Link to your project').fill('https://github.com/example/rain');
  await page.getByRole('button', { name: 'Send project' }).click();
  await expect(page.getByText('Project received.', { exact: false })).toBeVisible();

  const regs = await api<{ teamName: string; projectUrl: string }[]>(staff, base, 'GET', `/admin/events/${ev.id}/registrations`);
  expect(regs.some((r) => r.teamName === 'Team Rain' && r.projectUrl === 'https://github.com/example/rain')).toBe(true);
  await staff.close();
});

// J13: a member shares a story with consent; it shows publicly and in search only after staff publish it.
test('J13 member shares a story that goes live after review, and search finds it', async ({ page, context, browser }) => {
  const token = unique('quokka');
  await newMember(context, base, { prefix: 'j13s' });
  await page.goto('/me/stories');
  await page.getByLabel('Your name as it should appear').fill('Example Member');
  await page.getByLabel('Your story in one or two sentences').fill(`I found an internship through a listing here ${token}.`);
  await page.getByLabel('I agree', { exact: true }).check();
  await page.getByRole('button', { name: 'Send my story' }).click();
  await expect(page.getByText('Thank you. Our team will read your story', { exact: false })).toBeVisible();
  await expect(page.getByText('Being reviewed')).toBeVisible();

  const visitor = await browser.newContext({ baseURL: base });
  const v = await visitor.newPage();
  await v.goto(`/search?q=${token}`);
  await expect(v.getByText(`Nothing found for "${token}".`)).toBeVisible();

  const staff = await browser.newContext({ baseURL: base });
  await staffContext(staff, base);
  const list = await api<{ id: string; quote: string }[]>(staff, base, 'GET', '/admin/stories?status=submitted');
  const s = list.find((x) => x.quote.includes(token))!;
  const full = await api<Record<string, unknown>>(staff, base, 'GET', `/admin/stories/${s.id}`);
  await api(staff, base, 'PUT', `/admin/stories/${s.id}`, {
    name: full.name, role: full.role, outcome: full.outcome, quote: full.quote, body: full.body, pillarIds: full.pillarIds, featured: false, status: 'published',
  });
  await staff.close();

  await v.goto('/stories');
  await expect(v.getByText(token, { exact: false }).first()).toBeVisible();
  await v.goto('/search');
  await v.getByRole('searchbox', { name: 'Search' }).fill(token);
  await v.getByRole('button', { name: 'Search' }).click();
  await expect(v.getByText(`1 result for "${token}"`)).toBeVisible();
  await visitor.close();

  // Taking the story down removes it at once.
  await page.goto('/me/stories');
  page.once('dialog', (d) => d.accept());
  await page.getByRole('button', { name: 'Take it down' }).click();
  await expect(page.getByText('Taken down')).toBeVisible();
});

// J13: visitors see how mentorship works and are asked to sign in to see mentors.
test('J13 visitor opens mentorship and the new menu links', async ({ page }) => {
  await page.goto('/mentorship');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('a few steps ahead');
  await expect(page.getByText('Sign in to see mentors')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Apply to mentor' })).toBeVisible();
  await page.getByRole('link', { name: 'Open search' }).first().click();
  await expect(page).toHaveURL(/\/search$/);
});
