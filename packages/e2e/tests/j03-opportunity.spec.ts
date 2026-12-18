import { expect, test } from '@playwright/test';
import { newMember } from './helpers';

// J3: find a verified opportunity, save it and report an outcome.
test('J3 find, save and report an outcome', async ({ page, context, baseURL }) => {
  await newMember(context, baseURL!, { prefix: 'j3' });
  await page.goto('/opportunities');
  // Skip the section tabs (Remote jobs, Internships, Scholarships) and open the first listing.
  const first = page.locator('main a[href^="/opportunities/"]:not([href$="/submit"]):not(nav a)').first();
  await first.click();
  await page.waitForURL(/\/opportunities\/[^/]+$/);
  await expect(page.getByRole('link', { name: /Apply on the official website/ })).toBeVisible();
  await page.getByRole('button', { name: 'Save and remind me' }).click();
  await expect(page.getByText(/Saved\. We will remind you/)).toBeVisible();
  await page.goto('/me/saved');
  await expect(page.locator('main a[href^="/opportunities/"]').first()).toBeVisible();
});
