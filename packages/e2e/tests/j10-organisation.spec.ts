import { expect, test } from '@playwright/test';
import { signInStaff, unique } from './helpers';

// J10: the team records a new partner organisation and its contact (manual onboarding in the MVP).
test('J10 create an organisation and add a contact', async ({ page }) => {
  await signInStaff(page);
  const name = `E2E Partner ${unique('')}`;
  await page.goto('/admin/organisations');
  await page.getByRole('button', { name: 'New' }).click();
  await page.getByLabel('Name', { exact: true }).fill(name);
  await page.getByLabel('Employer').check();
  await page.getByRole('button', { name: 'Create' }).click();
  await expect(page.getByText('Saved.')).toBeVisible();
  await page.getByRole('row', { name: new RegExp(name) }).getByRole('button', { name: 'Edit' }).click();
  // The contact form loads after the edit form, so find it by its own button rather than its position.
  const contact = page.locator('form').filter({ has: page.getByRole('button', { name: 'Add contact' }) });
  await contact.getByLabel('Name', { exact: true }).fill('Diane Contact');
  await contact.getByLabel('Email', { exact: true }).fill('diane@partner.example');
  await contact.getByRole('button', { name: 'Add contact' }).click();
  await expect(page.getByRole('cell', { name: 'Diane Contact' })).toBeVisible();
});
