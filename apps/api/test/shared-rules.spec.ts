import { canTransition, detectNetwork, findRedFlags, formatRwf, isQuietHours, kigaliMidnightAfter, nextQuietHoursEnd, normaliseRwPhone } from '@agi/shared';
import { toCsv } from '../src/modules/reports/reports.module';

describe('shared business rules', () => {
  it('formats money as whole RWF', () => {
    expect(formatRwf(15000)).toBe('RWF 15,000');
    expect(formatRwf(9999.6)).toBe('RWF 10,000');
  });

  it('normalises Rwandan mobile numbers and detects the network', () => {
    expect(normaliseRwPhone('0788 123 456')).toBe('250788123456');
    expect(normaliseRwPhone('+250 72 312 3456')).toBe('250723123456');
    expect(normaliseRwPhone('0712345678')).toBeNull();
    expect(detectNetwork('0788123456')).toBe('mtn_momo');
    expect(detectNetwork('0733123456')).toBe('airtel_money');
  });

  it('only allows valid payment transitions', () => {
    expect(canTransition('pending', 'successful')).toBe(true);
    expect(canTransition('successful', 'pending')).toBe(false);
  });

  it('flags fees, shortened links, lookalike domains and personal MoMo payments', () => {
    const rules = (o: Parameters<typeof findRedFlags>[0]) => findRedFlags(o).map((h) => h.rule);
    expect(rules({ title: 'Data analyst', description: 'Pay the application fee first', officialUrl: 'https://example.org/job' })).toContain('keyword:application fee');
    expect(rules({ title: 'Grant', officialUrl: 'https://bit.ly/abc' })).toContain('domain:bit.ly');
    expect(rules({ title: 'Grant', officialUrl: 'https://undp-grants2026.com/apply' })).toContain('lookalike:undp');
    expect(rules({ title: 'Grant', description: 'Send 5000 to 0788 123 456 to apply', officialUrl: 'https://example.org' })).toContain('momo_payment');
    expect(findRedFlags({ title: 'UNDP internship', description: 'Apply on the official portal', officialUrl: 'https://www.undp.org/careers' })).toEqual([]);
  });

  it('respects quiet hours from 21:00 to 07:00 Kigali time', () => {
    expect(isQuietHours(new Date('2026-03-01T19:30:00Z'))).toBe(true); // 21:30 Kigali
    expect(isQuietHours(new Date('2026-03-01T04:59:00Z'))).toBe(true); // 06:59 Kigali
    expect(isQuietHours(new Date('2026-03-01T05:00:00Z'))).toBe(false); // 07:00 Kigali
    expect(nextQuietHoursEnd(new Date('2026-03-01T20:00:00Z')).toISOString()).toBe('2026-03-02T05:00:00.000Z');
    expect(nextQuietHoursEnd(new Date('2026-03-01T03:00:00Z')).toISOString()).toBe('2026-03-01T05:00:00.000Z');
    expect(kigaliMidnightAfter(new Date('2026-03-01T21:59:00Z')).toISOString()).toBe('2026-03-01T22:00:00.000Z');
  });

  it('guards CSV exports against formula injection', () => {
    const csv = toCsv([{ name: '=HYPERLINK("x")', note: 'a,b' }]);
    expect(csv).toContain(`"'=HYPERLINK(""x"")"`);
    expect(csv).toContain('"a,b"');
  });
});
