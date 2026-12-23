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

/** Adds a lesson of a kind from the outline and leaves its editor open. */
async function addLesson(page: Page, title: string, kind: string) {
  await page.getByRole('button', { name: 'Add a lesson' }).first().click();
  const add = page.locator('form', { has: page.getByLabel('Lesson title') });
  await add.getByLabel('Lesson title').fill(title);
  await add.getByText(kind, { exact: true }).click();
  await add.getByRole('button', { name: 'Add a lesson' }).click();
  await expect(page.getByRole('heading', { name: title })).toBeVisible();
}

// J17 (AGI Learn): an instructor builds a quiz with true or false and short answer questions and an assignment with a
// rubric; a member answers in words and sends the assignment; the instructor marks the written answer and grades the
// rubric from the grading queue (a grade below the pass mark cannot approve it); the member sees the results.
test('J17 short answers, instructor marking and rubric grading', async ({ page, browser }) => {
  const title = `E2E marking ${unique('c')}`;
  const info = { title, summary: 'Marking test.', level: 'beginner', accessLevel: 'explorer', estimatedMinutes: 10, cpdMinutes: 0, status: 'draft' };
  const staff = await browser.newContext();
  await staffContext(staff, base);
  const course = await api<{ id: string; slug: string }>(staff, base, 'POST', '/admin/courses', info);
  const people = await api<{ userId: string; email: string }[]>(staff, base, 'GET', '/admin/learn/instructor-candidates');
  await api(staff, base, 'POST', `/admin/courses/${course.id}/instructors`, { userId: people.find((p) => p.email === 'instructor@demo.agi.example')!.userId, reason: 'Teaches this course' });

  // Instructor builds the quiz: a true or false question and a short answer they will mark.
  await signInStaff(page, 'instructor@demo.agi.example');
  await page.goto(`/admin/courses/${course.id}`);
  await addLesson(page, 'Check your understanding', 'Quiz');
  const qs = page.getByRole('region', { name: 'Questions' });
  await qs.getByRole('button', { name: 'Add a question' }).click();
  await qs.getByText('True or false', { exact: true }).click();
  await qs.getByLabel('Question', { exact: true }).fill('A real job never asks you to pay to apply.');
  await qs.getByRole('radio', { name: 'True', exact: true }).check();
  await qs.getByRole('button', { name: 'Save question' }).click();
  await expect(page.getByText('Question saved.')).toBeAttached();
  await qs.getByRole('button', { name: 'Add a question' }).click();
  await qs.getByText('Short answer', { exact: true }).click();
  await qs.getByLabel('Question', { exact: true }).fill('In your own words, name one warning sign of a fake offer.');
  await expect(qs.getByLabel('Accepted answers (optional)')).toBeVisible();
  await qs.getByRole('button', { name: 'Save question' }).click();
  await expect(qs.getByText('Marked by an instructor')).toBeVisible();
  await axe(page);
  await page.getByRole('button', { name: 'Close' }).click();

  // And the assignment, marked with a two part rubric (6 + 4 = 10 points, 7 to pass at the course's 70%).
  await addLesson(page, 'Your first budget', 'Assignment');
  await page.getByRole('button', { name: 'Add a criterion' }).click();
  await page.getByRole('button', { name: 'Add a criterion' }).click();
  await page.getByLabel('What is assessed').nth(0).fill('Budget adds up');
  await page.getByLabel('Points', { exact: true }).nth(0).fill('6');
  await page.getByLabel('What is assessed').nth(1).fill('Savings plan');
  await page.getByLabel('Points', { exact: true }).nth(1).fill('4');
  await expect(page.getByText('Total: 10 points')).toBeVisible();
  await expect(page.getByLabel('Maximum points')).toBeDisabled();
  await page.getByRole('button', { name: 'Save lesson' }).click();
  await expect(page.getByText('Lesson saved.')).toBeVisible();
  await axe(page);
  await api(staff, base, 'PUT', `/admin/courses/${course.id}`, { ...info, status: 'published' });
  await staff.close();
  const built = await api<{ lessons: { id: string; title: string; kind: string }[] }>(page.context(), base, 'GET', `/admin/courses/${course.id}`);
  const quiz = built.lessons.find((l) => l.kind === 'quiz')!;
  const task = built.lessons.find((l) => l.kind === 'assignment')!;

  // Member: answers in words, and the attempt waits for marking.
  const member = await browser.newContext({ baseURL: base });
  await newMember(member, base, { prefix: 'j17' });
  const m = await member.newPage();
  await m.goto(`/learn/courses/${course.slug}/${quiz.id}`);
  await m.getByRole('button', { name: 'Start the quiz' }).click();
  await m.getByRole('radio', { name: 'True' }).check();
  await m.getByLabel('Your answer').fill('They ask you to pay a fee before you can apply.');
  await expect(m.getByText('2 of 2 answered')).toBeVisible();
  await expect(m.getByText('Saved', { exact: true })).toBeVisible();
  await m.getByRole('button', { name: 'Send my answers' }).click();
  await expect(m.getByRole('heading', { name: 'Waiting for marking' })).toBeVisible();
  await expect(m.getByText('Your answer, waiting for marking')).toBeVisible();
  await expect(m.getByRole('button', { name: 'Try again' })).toHaveCount(0);
  await axe(m);
  // The assignment shows how it is marked, then is sent.
  await m.goto(`/learn/courses/${course.slug}/${task.id}`);
  await expect(m.getByText('Marked out of 10 points, 7 to pass')).toBeVisible();
  await expect(m.getByRole('heading', { name: 'How it is marked' })).toBeVisible();
  await api(member, base, 'PUT', `/learn/lessons/${task.id}/assignment/draft`, { text: 'Income 200,000. Rent 80,000. Food 60,000.' });
  await api(member, base, 'POST', `/learn/lessons/${task.id}/assignment/submit`);

  // Instructor: the grading queue, narrowed to this course.
  await page.goto('/admin/grading');
  await page.getByLabel('Course', { exact: true }).selectOption({ label: title });
  const marking = page.locator('section', { has: page.getByRole('heading', { name: 'Quiz answers to mark' }) });
  await expect(marking.getByText('They ask you to pay a fee before you can apply.')).toBeVisible();
  await expect(marking.getByText('@')).toHaveCount(0);
  await marking.getByRole('radio', { name: 'Right', exact: true }).check();
  await marking.getByLabel('Feedback for the learner (optional)').fill('Yes, that is the clearest sign.');
  await axe(page);
  await marking.getByRole('button', { name: 'Save marks' }).click();
  await expect(page.getByText('Marks saved. The learner has been told.')).toBeVisible();

  const review = page.getByRole('region', { name: 'Assignments to review' });
  await review.getByRole('button', { name: 'Review' }).click();
  await expect(page.getByText('Approving needs at least 7 of 10 points.', { exact: false })).toBeVisible();
  await page.getByLabel('Budget adds up (out of 6)').fill('3');
  await page.getByLabel('Savings plan (out of 4)').fill('2');
  await expect(page.getByText('Total: 5 of 10')).toBeVisible();
  await page.getByRole('button', { name: 'Approve' }).click();
  await expect(page.getByText(/below the pass mark \(7 of 10 points\)/)).toBeVisible();
  await page.getByLabel('Budget adds up (out of 6)').fill('6');
  await page.getByLabel('Savings plan (out of 4)').fill('3');
  await page.getByLabel(/Feedback for the member/).fill('Clear budget. Add how much you will save.');
  await page.getByRole('button', { name: 'Approve' }).click();
  await expect(page.getByText('Review saved. The member has been told.')).toBeVisible();

  // Member: passed, with the instructor's feedback, and the grade by rubric.
  await m.goto(`/learn/courses/${course.slug}/${quiz.id}`);
  await expect(m.getByRole('heading', { name: 'You passed' })).toBeVisible();
  await expect(m.getByText('Yes, that is the clearest sign.')).toBeVisible();
  await m.goto(`/learn/courses/${course.slug}/${task.id}`);
  await expect(m.getByText('Grade: 9 out of 10', { exact: false })).toBeVisible();
  await expect(m.getByText('6 of 6')).toBeVisible();
  await expect(m.getByText('3 of 4')).toBeVisible();
  await axe(m);
  await member.close();
});
