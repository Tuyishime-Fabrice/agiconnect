import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { newMember, signInStaff, unique } from './helpers';

const base = process.env.BASE_URL || 'http://localhost:3000';
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

async function axe(page: Page) {
  await page.waitForLoadState('networkidle').catch(() => {});
  const r = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  expect(r.violations.map((v) => `${page.url()}: ${v.id} ${v.help}`)).toEqual([]);
}

// J14: staff build a short course in admin with no code; a member takes it in AGI Learn, passes the quiz and checks the
// certificate on Verify. Without LEARN_URL, AGI Learn is served at /learn and the old /courses addresses lead there.
test('J14 staff build a course, a member passes it and the certificate verifies', async ({ page, browser }) => {
  const title = `E2E course ${unique('c')}`;

  // Staff: create the course, add a lesson in the builder, attach notes, add a final quiz question, then publish.
  await signInStaff(page);
  await page.goto('/admin/courses');
  await page.getByRole('button', { name: 'New' }).click();
  await page.getByLabel('Title').fill(title);
  await page.getByLabel('Short summary (shown on the course card)').fill('A short test course.');
  await page.getByRole('button', { name: 'Create', exact: true }).click();
  await expect(page.getByText('Course created.', { exact: false })).toBeVisible();
  await expect(page.getByText('Draft', { exact: true }).first()).toBeVisible();
  await axe(page);

  // The outline starts with one group; add a reading lesson there. The editor opens on it.
  await page.getByRole('button', { name: 'Add a lesson' }).click();
  const add = page.locator('form', { has: page.getByLabel('Lesson title') });
  await add.getByLabel('Lesson title').fill('Check the sender');
  await add.getByRole('button', { name: 'Add a lesson' }).click();
  const text = page.getByRole('textbox', { name: 'Lesson text' });
  await text.click();
  await page.keyboard.type('Real employers never ask you to pay to apply.');
  await expect(page.getByText('Unsaved changes').first()).toBeVisible();
  await page.getByRole('button', { name: 'Save lesson' }).click();
  await expect(page.getByText('Lesson saved.')).toBeVisible();
  await axe(page);

  // Notes to download: staff attach a small PDF to the lesson.
  await page.getByLabel('Upload notes (PDF)').setInputFiles({ name: 'notes.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\n1 0 obj << >> endobj\ntrailer << >>\n%%EOF\n') });
  await expect(page.getByText('Notes attached: PDF, 1 KB.')).toBeVisible();
  await page.getByRole('button', { name: 'Close' }).click();

  // A one-question final quiz.
  const final = page.getByRole('region', { name: 'Final quiz' });
  await final.getByRole('button', { name: 'Add a question' }).click();
  await final.getByLabel('Question', { exact: true }).fill('Should you pay a fee to apply for a job?');
  await final.getByLabel('Answer 1', { exact: true }).fill('Yes, always');
  await final.getByLabel('Answer 2', { exact: true }).fill('No, never');
  await final.getByRole('radio', { name: 'Right answer: Answer 2' }).check();
  await final.getByLabel(/Why this is the answer/).fill('Real employers do not charge applicants.');
  await final.getByRole('button', { name: 'Save question' }).click();
  await expect(final.getByText('Should you pay a fee to apply for a job?')).toBeVisible();

  await page.getByRole('button', { name: 'Publish' }).click();
  await expect(page.getByText('Published', { exact: true }).first()).toBeVisible();

  // A visitor sees the course and is asked to sign in.
  const visitor = await browser.newContext({ baseURL: base });
  const v = await visitor.newPage();
  await v.goto('/courses');
  await expect(v).toHaveURL(/\/learn$/);
  await v.getByRole('link', { name: new RegExp(title) }).click();
  await expect(v.getByRole('link', { name: 'Sign in to enroll' })).toBeVisible();
  await axe(v);
  await visitor.close();

  // A member takes it: lesson, quiz with a wrong answer, then the right one.
  const member = await browser.newContext({ baseURL: base });
  await newMember(member, base, { prefix: 'j14' });
  const m = await member.newPage();
  await m.goto('/learn');
  await m.getByRole('link', { name: new RegExp(title) }).click();
  await m.getByRole('button', { name: 'Enroll for free' }).click();
  await expect(m.getByRole('heading', { name: 'Check the sender' })).toBeVisible();
  const notes = m.getByRole('link', { name: /Download the notes/ });
  await expect(m.getByText('1 KB. Save once and read offline.')).toBeVisible();
  const file = await m.request.get((await notes.getAttribute('href'))!);
  expect(file.status()).toBe(200);
  expect(file.headers()['content-type']).toContain('application/pdf');
  await axe(m);
  await m.getByRole('button', { name: 'Mark as complete' }).click();
  await expect(m.getByRole('button', { name: 'Completed' })).toBeVisible();
  await m.getByRole('link', { name: 'Go to the final quiz' }).first().click();
  await m.waitForURL(/\/learn\/courses\/.+\/quiz$/);
  await axe(m);

  await m.getByLabel('Yes, always').check();
  await m.getByRole('button', { name: 'Send my answers' }).click();
  await expect(m.getByText('Not this time')).toBeVisible();
  await expect(m.getByText('Your score: 0%')).toBeVisible();
  // The right answer is not shown after a fail.
  await expect(m.getByText('Right answer', { exact: true })).toHaveCount(0);
  await m.getByRole('button', { name: 'Try again' }).click();
  await m.getByLabel('No, never').check();
  await m.getByRole('button', { name: 'Send my answers' }).click();
  await expect(m.getByText('Well done, you passed')).toBeVisible();
  await expect(m.getByText('Real employers do not charge applicants.')).toBeVisible();
  await axe(m);

  await m.getByRole('link', { name: 'Check it on Verify' }).click();
  await expect(m.getByText(title).first()).toBeVisible();
  await expect(m.getByText('This certificate is valid')).toBeVisible();
  await member.close();

  // Staff see the learner in the gradebook, with a pass and the certificate.
  await page.getByRole('button', { name: 'Learners and grades' }).click();
  const book = page.getByRole('region', { name: 'Gradebook' });
  await expect(book.getByText('100%').first()).toBeVisible();
  await expect(book.getByRole('link', { name: /^AGI-/ })).toBeVisible();
  await axe(page);
});
