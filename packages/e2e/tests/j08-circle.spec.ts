import { expect, test } from '@playwright/test';
import { newMember } from './helpers';

// J8: a paid member joins an open Circle.
test('J8 join a Circle', async ({ page, context, baseURL }) => {
  await newMember(context, baseURL!, { prefix: 'j8', paid: true });
  await page.goto('/circles/demo-circle-python-for-finance');
  await page.getByRole('button', { name: /Join this Circle|join the waiting list/i }).click();
  await expect(page.getByText(/You are in|Member|waiting list/i).first()).toBeVisible();
  await page.goto('/me/circles');
  await expect(page.getByText('Python for finance')).toBeVisible();
});
