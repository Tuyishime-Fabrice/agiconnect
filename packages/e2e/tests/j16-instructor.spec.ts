import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { api, newMember, signInStaff, staffContext, unique } from './helpers';

const base = process.env.BASE_URL || 'http://localhost:3000';
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

async function axe(page: Page) {
  await page.waitForLoadState('networkidle').catch(() => {});
  const r = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  expect(r.violations.map((v) => `${page.url()}: ${v.id} ${v.help}`)).toEqual([]);
}

// J16 (AGI Learn Phase 3): an instructor builds a course they were given, reorders it with the keyboard and sends it
// for review; staff publish it; a member finishes it; the instructor sees the learner (never their email) in the
// gradebook, and the member opens their certificate with its QR code and "Add to LinkedIn".
test('J16 instructor builds, staff publish, the learner gets a certificate', async ({ page, browser }) => {
  const title = `E2E taught ${unique('c')}`;

  // Staff: a course for the demo instructor (seeded with the instructor role).
  const staff = await browser.newContext();
  await staffContext(staff, base);
  const course = await api<{ id: string; slug: string }>(staff, base, 'POST', '/admin/courses', { title, summary: 'Built by an instructor.', level: 'beginner', accessLevel: 'explorer', estimatedMinutes: 10, cpdMinutes: 30, status: 'draft' });
  const people = await api<{ userId: string; email: string }[]>(staff, base, 'GET', '/admin/learn/instructor-candidates');
  const teacher = people.find((p) => p.email === 'instructor@demo.agi.example')!;
  await api(staff, base, 'POST', `/admin/courses/${course.id}/instructors`, { userId: teacher.userId, reason: 'Teaches this course' });

  // Instructor: only their courses, and no publish button.
  await signInStaff(page, 'instructor@demo.agi.example');
  await page.goto('/admin/courses');
  await expect(page.getByRole('heading', { name: 'Your courses' })).toBeVisible();
  await page.getByRole('link', { name: title }).click();
  await expect(page.getByRole('button', { name: 'Publish' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Instructors' })).toHaveCount(0);
  for (const name of ['First lesson', 'Second lesson']) {
    await page.getByRole('button', { name: 'Add a lesson' }).first().click();
    const add = page.locator('form', { has: page.getByLabel('Lesson title') });
    await add.getByLabel('Lesson title').fill(name);
    await add.getByRole('button', { name: 'Add a lesson' }).click();
    await page.getByRole('textbox', { name: 'Lesson text' }).click();
    await page.keyboard.type(`${name}: read this, then mark it as complete.`);
    await page.getByRole('button', { name: 'Save lesson' }).click();
    await expect(page.getByText('Lesson saved.')).toBeVisible();
    await page.getByRole('button', { name: 'Close' }).click();
  }
  // Keyboard reorder: the second lesson moves up, and the order is saved.
  await page.getByRole('button', { name: /^Move Second lesson/ }).focus();
  await page.keyboard.press('ArrowUp');
  await expect(page.getByText('Order saved')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Move Second lesson/ })).toBeFocused();
  await axe(page);
  await page.getByRole('button', { name: 'Send for review' }).click();
  await expect(page.getByText('Waiting for review', { exact: true }).first()).toBeVisible();

  // Staff are told and publish it.
  const notes = await api<{ items: { type: string; link: string }[] }>(staff, base, 'GET', '/me/notifications');
  expect(notes.items.some((n) => n.type === 'course_review' && n.link === `/admin/courses/${course.id}`)).toBe(true);
  const full = await api<Record<string, unknown> & { lessons: { id: string; title: string; order: number }[] }>(staff, base, 'GET', `/admin/courses/${course.id}`);
  expect([...full.lessons].sort((a, b) => a.order - b.order).map((l) => l.title)).toEqual(['Second lesson', 'First lesson']);
  await api(staff, base, 'PUT', `/admin/courses/${course.id}`, { title, summary: 'Built by an instructor.', level: 'beginner', accessLevel: 'explorer', estimatedMinutes: 10, cpdMinutes: 30, status: 'published' });
  await staff.close();

  // A member finishes both lessons and gets the certificate.
  const member = await browser.newContext({ baseURL: base });
  await newMember(member, base, { prefix: 'j16' });
  await api(member, base, 'POST', `/learn/courses/${course.id}/enrol`);
  for (const l of full.lessons) await api(member, base, 'PUT', `/learn/lessons/${l.id}/complete`);
  const dash = await api<{ certificates: { code: string; title: string }[] }>(member, base, 'GET', '/learn/me');
  const code = dash.certificates.find((c) => c.title === title)!.code;
  const m = await member.newPage();
  await m.goto('/learn/my');
  await m.getByRole('link', { name: new RegExp(`^View\\s*: ${title}$`) }).click();
  await expect(m.getByRole('heading', { name: 'Your certificate' })).toBeVisible();
  await expect(m.getByText(code)).toBeVisible();
  await expect(m.getByText('0.5 h')).toBeVisible();
  await expect(m.getByRole('img', { name: /Scan to check it/ })).toBeVisible();
  const li = new URL((await m.getByRole('link', { name: /Add to LinkedIn/ }).getAttribute('href'))!);
  expect(li.hostname).toBe('www.linkedin.com');
  expect(li.searchParams.get('certId')).toBe(code);
  const pdf = await m.request.get(`/api/certificates/${code}/pdf`);
  expect(pdf.headers()['content-type']).toContain('application/pdf');
  await axe(m);
  await member.close();

  // Instructor: the gradebook shows the learner by name, with no email, and the CSV has none either.
  await page.getByRole('button', { name: 'Learners and grades' }).click();
  const book = page.getByRole('region', { name: 'Gradebook' });
  await expect(book.getByText('Test Member')).toBeVisible();
  await expect(book.getByText('@')).toHaveCount(0);
  const csv = await page.request.get(`/api/admin/courses/${course.id}/gradebook.csv`);
  expect(await csv.text()).not.toContain('@');
  await page.getByRole('button', { name: 'Report' }).click();
  await expect(page.getByRole('heading', { name: 'Enrolments and completions by week' })).toBeVisible();
  await axe(page);
});
