import { expect, test } from '@playwright/test';
import { api, newMember, signInStaff, staffContext, unique } from './helpers';

// J2: register for an event, get checked in, receive CPD and a certificate.
test('J2 register, check in, finalise and receive a certificate', async ({ browser, baseURL }) => {
  const staff = await browser.newContext();
  await staffContext(staff, baseURL!);
  const start = new Date(Date.now() + 2 * 3600_000);
  const iso = (d: Date) => d.toISOString().replace('Z', '+00:00');
  const title = `E2E event ${unique('')}`;
  const ev = await api<{ id: string; slug: string }>(staff, baseURL!, 'POST', '/admin/events', {
    title,
    type: 'physical',
    startsAt: iso(start),
    endsAt: iso(new Date(start.getTime() + 2 * 3600_000)),
    venue: 'Kigali',
    capacity: 30,
    audience: 'public',
    priceRwf: 0,
    cpdMinutes: 120,
    status: 'published',
  });

  const member = await browser.newContext();
  const memberPage = await member.newPage();
  await newMember(member, baseURL!, { prefix: 'j2' });
  await memberPage.goto(`/events/${ev.slug}`);
  await memberPage.getByRole('button', { name: /Register/ }).click();
  await expect(memberPage.getByText(/You are registered|Registered/).first()).toBeVisible();

  const admin = await staff.newPage();
  await signInStaff(admin);
  await admin.goto(`/admin/events/${ev.id}`);
  await admin.getByRole('row', { name: /Test Member/ }).getByRole('button', { name: 'Check-in' }).click();
  await expect(admin.getByRole('row', { name: /Test Member/ })).toContainText('Attended');
  await admin.getByRole('button', { name: 'Finalise attendance and issue certificates' }).click();
  await expect(admin.getByText('Completed').first()).toBeVisible();

  await memberPage.goto('/me/certificates');
  await expect(memberPage.getByText(title).first()).toBeVisible();
});
