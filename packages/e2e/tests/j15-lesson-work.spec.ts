import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { api, newMember, signInStaff, staffContext, unique } from './helpers';

const base = process.env.BASE_URL || 'http://localhost:3000';
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];
const PDF = Buffer.from('%PDF-1.4\n1 0 obj << >> endobj\ntrailer << >>\n%%EOF\n');

async function axe(page: Page) {
  await page.waitForLoadState('networkidle').catch(() => {});
  const r = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  expect(r.violations.map((v) => `${page.url()}: ${v.id} ${v.help}`)).toEqual([]);
}

// J15 (AGI Learn Phase 2): a member takes a timed quiz lesson (answers saved as they go) and sends an assignment with a
// file; staff ask for changes in admin; the member sees the feedback and sends a new version.
test('J15 quiz lesson, assignment, review and a new version', async ({ page, browser }) => {
  // Staff set the course up through the API (the admin forms are covered by J14).
  const staffCtx = await browser.newContext();
  await staffContext(staffCtx, base);
  const course = await api<{ id: string; slug: string }>(staffCtx, base, 'POST', '/admin/courses', { title: `E2E practice ${unique('c')}`, summary: 'Quiz and assignment.', level: 'beginner', accessLevel: 'explorer', estimatedMinutes: 20, status: 'draft' });
  const quiz = await api<{ id: string }>(staffCtx, base, 'POST', `/admin/courses/${course.id}/lessons`, { title: 'Check yourself', kind: 'quiz', order: 0, passMark: 50, maxAttempts: 2, timeLimitMinutes: 10, body: '<p>Two questions.</p>' });
  for (const [i, q] of [
    { prompt: 'Should a real job ask you to pay to apply?', options: ['Yes', 'No'], correctAnswer: 2, explanation: 'Real employers never charge to apply.' },
    { prompt: 'Who checks AGI listings?', options: ['AGI staff', 'Nobody'], correctAnswer: 1, explanation: 'Staff check every listing.' },
  ].entries())
    await api(staffCtx, base, 'POST', `/admin/courses/${course.id}/questions`, { ...q, order: i, lessonId: quiz.id });
  const task = await api<{ id: string }>(staffCtx, base, 'POST', `/admin/courses/${course.id}/lessons`, { title: 'Write your plan', kind: 'assignment', order: 1, submissionTypes: ['text', 'file'], body: '<p>Write a short plan.</p>' });
  await api(staffCtx, base, 'PUT', `/admin/courses/${course.id}`, { title: `E2E practice ${course.slug}`, summary: 'Quiz and assignment.', level: 'beginner', accessLevel: 'explorer', estimatedMinutes: 20, status: 'published' });
  await staffCtx.close();

  // Member: the quiz lesson.
  const member = await browser.newContext({ viewport: { width: 360, height: 780 } });
  const m = await member.newPage();
  await newMember(member, base, { prefix: 'learner' });
  await m.goto(`/learn/courses/${course.slug}/${quiz.id}`);
  await expect(m.getByText('10 minute time limit')).toBeVisible();
  await expect(m.getByText('Complete when you pass')).toBeVisible();
  await m.getByRole('button', { name: 'Start the quiz' }).click();
  await m.getByLabel('No', { exact: true }).check();
  await expect(m.getByText('Saved', { exact: true })).toBeVisible();
  await expect(m.getByRole('timer')).toHaveText(/^\d+:\d\d$/);
  await axe(m);
  // The saved answer survives a reload.
  await m.reload();
  await expect(m.getByLabel('No', { exact: true })).toBeChecked();
  await m.getByLabel('AGI staff').check();
  await m.getByRole('button', { name: 'Send my answers' }).click();
  await expect(m.getByRole('heading', { name: 'You passed' })).toBeVisible();
  await expect(m.getByText('Real employers never charge to apply.')).toBeVisible();
  // The bottom bar and the progress come from the server, so this checks the page refreshed after the result.
  await expect(m.getByRole('navigation', { name: 'Lesson navigation' }).getByText('Completed', { exact: true })).toBeVisible();
  await expect(m.getByRole('progressbar').first()).toHaveAttribute('aria-valuenow', '50');
  await axe(m);

  // Member: the assignment, with a written answer and a PDF.
  await m.goto(`/learn/courses/${course.slug}/${task.id}`);
  await m.getByLabel('Written answer').fill('My plan: save 10 percent of what I earn each month.');
  await m.locator('input[type=file]').setInputFiles({ name: 'plan.pdf', mimeType: 'application/pdf', buffer: PDF });
  await expect(m.getByText('plan.pdf is attached.')).toBeVisible();
  await expect(m.getByRole('link', { name: 'Open plan.pdf' })).toBeVisible();
  await axe(m);
  await m.getByRole('button', { name: 'Send for review' }).click();
  await expect(m.getByText('Sent. We will email you when it has been reviewed.')).toBeVisible();
  await expect(m.getByText('Sent, waiting for review').first()).toBeVisible();

  // Staff: review in admin and ask for changes.
  await signInStaff(page);
  await page.goto(`/admin/courses/${course.id}?tab=grades`);
  const review = page.getByRole('region', { name: 'Assignments to review' });
  await review.getByRole('button', { name: 'Review' }).click();
  await expect(page.getByText('My plan: save 10 percent of what I earn each month.')).toBeVisible();
  await page.getByLabel(/Feedback for the member/).fill('Say how you will track it each month.');
  await page.getByRole('button', { name: 'Ask for changes' }).click();
  await expect(page.getByText('Review saved. The member has been told.')).toBeVisible();

  // Member: the feedback, then a new version.
  await m.goto(`/learn/courses/${course.slug}/${task.id}`);
  await expect(m.getByText('Say how you will track it each month.')).toBeVisible();
  await m.getByLabel('Written answer').fill('My plan: save 10 percent of what I earn, and write it in a notebook each month.');
  await m.getByRole('button', { name: 'Send a new version' }).click();
  await expect(m.getByRole('heading', { name: 'Version 2' })).toBeVisible();
  await m.goto('/learn/my');
  await expect(m.getByText('Changes asked')).toBeVisible();
  await member.close();
});
