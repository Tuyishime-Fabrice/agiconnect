import Link from 'next/link';
import { t } from '@/i18n';
import { api, requireMember } from '@/lib/server-api';
import { Badge, Card, LinkButton, PageHeader, Section } from '@/components/ui';
import { date, rwf } from '@/lib/format';

export const metadata = { title: 'Membership' };

interface MembershipData {
  tierKey: string;
  current: { tier: { key: string; name: string; benefits: string[]; isFree: boolean }; startAt: string; endAt: string | null; source: string; daysLeft: number | null } | null;
  renewalQueued: { startAt: string } | null;
  history: { id: string; tier: string; status: string; source: string; startAt: string; endAt: string | null }[];
  payments: { id: string; status: string; amountRwf: number; method: string; createdAt: string; receiptNumber?: string | null; purpose: string }[];
}

export default async function MembershipPage() {
  await requireMember('/me/membership');
  const d = await api<MembershipData>('/me/membership');
  const m = t.member.membership;
  const cur = d.current;
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title={m.title} />
      <Card>
        <p className="text-sm text-slate-500">{m.current}</p>
        <p className="text-2xl font-bold">{cur?.tier.name ?? '-'}</p>
        {cur?.endAt ? <p className="text-sm">{m.endsOn(date(cur.endAt), cur.daysLeft ?? 0)}</p> : <p className="text-sm text-slate-500">{m.noEnd}</p>}
        {d.renewalQueued && <p className="mt-1 text-sm font-semibold text-green-700">{m.renewalQueued(date(d.renewalQueued.startAt))}</p>}
        <ul className="mt-3 space-y-1 text-sm">
          {cur?.tier.benefits.map((b) => (
            <li key={b}>· {b}</li>
          ))}
        </ul>
        <div className="mt-4 flex flex-wrap gap-2">
          {cur && !cur.tier.isFree && <LinkButton href={`/checkout?tier=${cur.tier.key}`}>{m.renew}</LinkButton>}
          <LinkButton href="/membership" variant="secondary">
            {m.upgrade}
          </LinkButton>
        </div>
      </Card>
      <Section title={m.payments} className="mt-8">
        {d.payments.length ? (
          <ul className="divide-y divide-navy-100/70 rounded-3xl border border-navy-100/70 bg-white">
            {d.payments.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-2 p-3 text-sm">
                <span className="tabular font-semibold">{rwf(p.amountRwf)}</span>
                <span className="text-slate-500">
                  {date(p.createdAt)} · {t.labels.method[p.method] ?? p.method}
                </span>
                <span className="ml-auto">
                  <Badge tone={p.status === 'successful' ? 'green' : p.status === 'pending' ? 'blue' : 'warn'}>{t.labels.paymentStatus[p.status] ?? p.status}</Badge>
                </span>
                {p.status === 'pending' && <Link href={`/pay/${p.id}`}>{t.common.continue}</Link>}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-slate-500">{m.noPayments}</p>
        )}
      </Section>
      <Section title={m.history}>
        <ul className="divide-y divide-navy-100/70 rounded-3xl border border-navy-100/70 bg-white text-sm">
          {d.history.map((h) => (
            <li key={h.id} className="flex flex-wrap gap-2 p-3">
              <span className="font-semibold">{h.tier}</span>
              <span className="text-slate-500">
                {h.endAt ? t.pub.events.range(date(h.startAt), date(h.endAt)) : date(h.startAt)}
              </span>
              <span className="ml-auto text-slate-500">{t.labels.membershipStatus[h.status] ?? h.status}</span>
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
}
