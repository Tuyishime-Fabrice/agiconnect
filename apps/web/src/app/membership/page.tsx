import { t } from '@/i18n';
import { api, getMe } from '@/lib/server-api';
import { Badge, Card, LinkButton, PageHeader, Section, cx } from '@/components/ui';
import { Icon } from '@/components/icons';
import { rwf } from '@/lib/format';

export const metadata = { title: 'Membership' };

interface Tier {
  key: string;
  name: string;
  description: string;
  eligibility: string;
  priceRwf: number;
  durationMonths: number;
  requiresVerification: boolean;
  benefits: string[];
  selfCheckout: boolean;
  isFree: boolean;
}

export default async function Membership() {
  const [tiers, me] = await Promise.all([api<Tier[]>('/tiers'), getMe()]);
  const m = t.pub.membership;
  return (
    <>
      <PageHeader title={m.title} intro={m.intro} />
      <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {tiers.map((tier) => {
          const current = me?.tierKey === tier.key;
          const featured = tier.key === 'member';
          const href = tier.isFree ? (me ? '/home' : '/join') : !tier.selfCheckout ? '/contact?topic=organisation' : me ? `/checkout?tier=${tier.key}` : `/join?next=${encodeURIComponent(`/checkout?tier=${tier.key}`)}`;
          return (
            <Card as="li" key={tier.key} className={cx('flex flex-col', featured && 'border-2 border-blue-500')}>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xl font-bold">{tier.name}</h2>
                {current && <Badge tone="green">{m.current}</Badge>}
              </div>
              <p className="mt-1 text-sm text-slate-600">{tier.description}</p>
              <p className="tabular mt-4 text-3xl font-bold">{tier.isFree ? t.common.free : tier.selfCheckout ? rwf(tier.priceRwf) : m.contactUs}</p>
              {!tier.isFree && tier.selfCheckout && <p className="text-sm text-slate-500">{m.perYear}</p>}
              {tier.eligibility && (
                <p className="mt-3 text-sm">
                  <span className="font-semibold">{m.eligibility}: </span>
                  {tier.eligibility}
                </p>
              )}
              {tier.requiresVerification && <p className="mt-1 text-xs text-slate-500">{m.verificationNote}</p>}
              {!tier.selfCheckout && !tier.isFree && <p className="mt-1 text-xs text-slate-500">{m.orgNote}</p>}
              <ul className="mb-4 mt-4 flex-1 space-y-2 text-sm">
                {tier.benefits.map((b) => (
                  <li key={b} className="flex gap-2">
                    <Icon name="check" size={18} className="shrink-0 text-green-600" />
                    {b}
                  </li>
                ))}
              </ul>
              {!current && (
                <LinkButton href={href} variant={featured ? 'primary' : 'secondary'}>
                  {tier.isFree ? t.common.joinFree : tier.selfCheckout ? m.choose(tier.name) : m.contactUs}
                </LinkButton>
              )}
            </Card>
          );
        })}
      </ul>
      <Section title={m.faqTitle} className="mt-10">
        <div className="space-y-2">
          {m.faq.map((f) => (
            <details key={f.q} className="rounded-lg border border-slate-100 bg-white p-4">
              <summary className="cursor-pointer font-semibold">{f.q}</summary>
              <p className="mt-2 text-slate-600">{f.a}</p>
            </details>
          ))}
        </div>
      </Section>
    </>
  );
}
