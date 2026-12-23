import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatRwf, detectNetwork, normaliseRwPhone, findRedFlags, canTransition, profileCompleteness, kigaliMidnightAfter, kigaliMonthKey, isQuietHours } from './utils';
import { permissionsFor } from './constants';

test('formatRwf uses whole numbers with grouping', () => {
  assert.equal(formatRwf(15000), 'RWF 15,000');
  assert.equal(formatRwf(1500.6), 'RWF 1,501');
});

test('phone normalisation and network detection', () => {
  assert.equal(normaliseRwPhone('0788 123 456'), '250788123456');
  assert.equal(normaliseRwPhone('+250 722 123 456'), '250722123456');
  assert.equal(normaliseRwPhone('0612345678'), null);
  assert.equal(detectNetwork('0788123456'), 'mtn_momo');
  assert.equal(detectNetwork('0791234567'), 'mtn_momo');
  assert.equal(detectNetwork('0731234567'), 'airtel_money');
});

test('red flags block typical scams', () => {
  const scam = findRedFlags({
    title: 'Canada scholarship, visa guaranteed',
    description: 'Pay the processing fee of 50,000 via MoMo. Send money to 0788123456 today.',
    officialUrl: 'https://bit.ly/abc',
  });
  const rules = scam.map((h) => h.rule);
  assert.ok(rules.includes('keyword:processing fee'));
  assert.ok(rules.includes('keyword:visa guaranteed'));
  assert.ok(rules.includes('domain:bit.ly'));
  assert.ok(rules.includes('momo_payment'));
  const clean = findRedFlags({
    title: 'Data analyst internship',
    description: 'Apply on our careers page before the deadline. No fees are charged.',
    officialUrl: 'https://careers.bk.rw/jobs/123',
  });
  assert.deepEqual(clean, []);
  const lookalike = findRedFlags({ title: 'x', description: 'y', officialUrl: 'https://worldbank-grants.net/apply' });
  assert.ok(lookalike.some((h) => h.rule === 'lookalike:worldbank'));
});

test('payment state machine', () => {
  assert.ok(canTransition('pending', 'successful'));
  assert.ok(!canTransition('failed', 'successful'));
  assert.ok(!canTransition('successful', 'pending'));
  assert.ok(canTransition('successful', 'refunded'));
});

test('profile completeness', () => {
  assert.equal(profileCompleteness({}).score, 0);
  assert.ok(profileCompleteness({ firstName: 'A', lastName: 'B' }).score > 0);
});

test('kigali midnight after deadline', () => {
  // 2027-01-10 15:00 UTC = 17:00 Kigali, so archive at 2027-01-10 22:00 UTC (00:00 Kigali 11 Jan)
  assert.equal(kigaliMidnightAfter(new Date('2027-01-10T15:00:00Z')).toISOString(), '2027-01-10T22:00:00.000Z');
  assert.ok(isQuietHours(new Date('2027-01-10T20:00:00Z')));
  assert.ok(!isQuietHours(new Date('2027-01-10T08:00:00Z')));
});

test('permission matrix: only super admin manages roles', () => {
  assert.ok(permissionsFor(['super_admin']).has('roles.manage'));
  assert.ok(!permissionsFor(['administrator']).has('roles.manage'));
  assert.ok(!permissionsFor(['administrator']).has('settings.payments'));
  assert.ok(!permissionsFor(['moderator']).has('members.manage'));
  assert.equal(permissionsFor([]).size, 0);
});

test('kigali month key rolls over at Kigali midnight', () => {
  // 2027-01-31 22:30 UTC is 00:30 on 1 February in Kigali
  assert.equal(kigaliMonthKey(new Date('2027-01-31T22:30:00Z')), '2027-02');
  assert.equal(kigaliMonthKey(new Date('2027-01-31T21:59:00Z')), '2027-01');
});

test('youtubeId keeps only the 11 character ID from the usual YouTube links', async () => {
  const { youtubeId } = await import('./schemas');
  for (const link of [
    'https://www.youtube.com/watch?v=M7lc1UVf-VE',
    'https://youtube.com/watch?v=M7lc1UVf-VE&t=30s',
    'https://youtu.be/M7lc1UVf-VE?si=abc',
    'https://www.youtube.com/embed/M7lc1UVf-VE',
    'https://www.youtube-nocookie.com/embed/M7lc1UVf-VE',
    'https://www.youtube.com/shorts/M7lc1UVf-VE',
    'https://m.youtube.com/watch?v=M7lc1UVf-VE',
    'M7lc1UVf-VE',
  ]) assert.equal(youtubeId(link), 'M7lc1UVf-VE', link);
  for (const bad of ['', 'https://vimeo.com/123', 'https://evil.example/watch?v=M7lc1UVf-VE', 'https://www.youtube.com/watch?v=short', 'javascript:alert(1)']) assert.equal(youtubeId(bad), null, bad);
});
