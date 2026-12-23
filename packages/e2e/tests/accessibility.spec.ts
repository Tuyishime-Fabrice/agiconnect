import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { newMember, resetLimits, signIn, signInStaff } from './helpers';

// Automated WCAG 2.1 A and AA scan (NFR-09, HRD-S03) of every screen at 360 px, as a visitor, a member and an
// administrator. It catches what a machine can (names, contrast, structure); keyboard and screen reader checks
// by a person are still needed before launch (GO-LIVE-CHECKLIST).

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

async function violations(page: Page, path: string): Promise<string[]> {
  await page.goto(path);
  await page.waitForLoadState('networkidle').catch(() => {});
  const r = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  return r.violations.map((v) => `${path}: ${v.id} (${v.impact}) ${v.help} at ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`);
}

/** Detail pages are found from their list page, so the scan follows whatever the seed holds. */
async function firstDetail(page: Page, list: string, prefix: string, skip: string[]): Promise<string | undefined> {
  await page.goto(list);
  await page.waitForLoadState('networkidle').catch(() => {});
  const hrefs = await page.locator(`a[href^="${prefix}"]`).evaluateAll((as) => as.map((a) => a.getAttribute('href') ?? ''));
  return hrefs.find((h) => h.length > prefix.length && !h.includes('?') && !h.slice(prefix.length).includes('/') && !skip.includes(h));
}

async function scanAll(page: Page, paths: string[], details: [string, string][] = []) {
  const missing: string[] = [];
  for (const [list, prefix] of details) {
    const d = await firstDetail(page, list, prefix, paths);
    if (d) paths = [...paths, d];
    else missing.push(list);
  }
  // Every list must lead to a detail page, or the seed changed and the scan would quietly shrink.
  expect(missing, `no detail page found from ${missing.join(', ')}`).toEqual([]);
  const found: string[] = [];
  for (const p of paths) found.push(...(await violations(page, p)));
  expect(found, found.join('\n')).toEqual([]);
}

test.describe('accessibility (WCAG 2.1 AA, automated)', () => {
  test.setTimeout(300_000);

  test('public pages', async ({ page, baseURL }) => {
    await resetLimits(page.context(), baseURL!);
    await scanAll(
      page,
      ['/', '/about', '/membership', '/join', '/login', '/forgot-password', '/check-email', '/contact', '/events', '/events/webinars', '/events/hackathons', '/mentorship', '/stories', '/search', '/search?q=data', '/opportunities', '/opportunities/remote-jobs', '/opportunities/internships', '/opportunities/scholarships', '/circles', '/learn', '/library', '/news', '/partners', '/pillars', '/legal/privacy', '/legal/terms', '/verify', '/offline', '/newsletter/confirm?token=x', '/newsletter/unsubscribe?token=x'],
      [['/events', '/events/'], ['/events/hackathons', '/events/'], ['/stories', '/stories/'], ['/opportunities', '/opportunities/'], ['/circles', '/circles/'], ['/library', '/library/'], ['/news', '/news/'], ['/pillars', '/pillars/']],
    );
  });

  test('member pages', async ({ page, baseURL }) => {
    await resetLimits(page.context(), baseURL!);
    await signIn(page, 'pro@demo.agi.example');
    await scanAll(
      page,
      ['/home', '/me', '/me/certificates', '/me/circles', '/me/events', '/me/introductions', '/me/membership', '/me/points', '/me/privacy', '/me/profile', '/me/receipts', '/me/saved', '/me/settings', '/me/settings/security', '/me/stories', '/mentorship', '/me/submissions', '/me/verification', '/me/verify-student', '/notifications', '/people', '/opportunities/submit', '/checkout'],
      [['/people', '/people/']],
    );
  });

  test('admin pages', async ({ page, browser, baseURL }) => {
    // The seed has no payments, so make one: the payment detail page is part of the scan.
    const member = await browser.newContext({ baseURL });
    await newMember(member, baseURL!, { paid: true, prefix: 'a11y' });
    await member.close();
    await signInStaff(page);
    await scanAll(
      page,
      ['/admin', '/admin/announcements', '/admin/audit', '/admin/circles', '/admin/content', '/admin/courses', '/admin/grading', '/admin/design', '/admin/events', '/admin/imports', '/admin/inbox', '/admin/library', '/admin/members', '/admin/messages', '/admin/moderation', '/admin/opportunities', '/admin/organisations', '/admin/payments', '/admin/payments/reconciliation', '/admin/pillars', '/admin/privacy', '/admin/reports', '/admin/settings', '/admin/sessions', '/admin/stories', '/admin/system', '/admin/tiers', '/admin/verifications'],
      [['/admin/courses', '/admin/courses/'], ['/admin/members', '/admin/members/'], ['/admin/events', '/admin/events/'], ['/admin/opportunities', '/admin/opportunities/'], ['/admin/payments', '/admin/payments/']],
    );
  });
});
