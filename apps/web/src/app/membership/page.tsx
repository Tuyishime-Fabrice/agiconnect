import { t } from '@/i18n';
import { api, getMe } from '@/lib/server-api';
import { Badge, LinkButton, cx } from '@/components/ui';
import { PageHero } from '@/components/page-hero';
import { Star } from '@/components/brand';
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
  const h = t.pub.heroes.membership;
  return (
    <>
      <PageHero tone="gold" eyebrow={h.eyebrow} title={h.title} highlight={h.highlight} intro={m.intro} center />
      <ul className="-mt-2 grid items-stretch gap-5 md:grid-cols-2 lg:grid-cols-4" data-stagger>
        {tiers.map((tier) => {
          const current = me?.tierKey === tier.key;
          const featured = tier.key === 'member';
          const href = tier.isFree ? (me ? '/home' : '/join') : !tier.selfCheckout ? '/contact?topic=organisation' : me ? `/checkout?tier=${tier.key}` : `/join?next=${encodeURIComponent(`/checkout?tier=${tier.key}`)}`;
          return (
            <li
              key={tier.key}
              className={cx(
                'lift relative flex flex-col rounded-[2rem] p-6',
                featured ? 'dark-section glow text-white/85 shadow-[0_30px_60px_-30px_rgba(11,17,31,0.8)] lg:-my-4 lg:pb-10 lg:pt-14' : 'border border-navy-100/70 bg-white',
              )}
            >
              {featured && (
                <span className="absolute -top-3 left-6 inline-flex items-center gap-1 rounded-full bg-gold-500 px-3 py-1 text-xs font-bold text-navy-900 lg:top-5">
                  <Star className="size-3.5" />
                  {h.recommended}
                </span>
              )}
              <div className="flex items-center justify-between gap-2">
                <h2 className={cx('display text-xl', featured && 'text-white')}>{tier.name}</h2>
                {current && <Badge tone="green">{m.current}</Badge>}
              </div>
              <p className={cx('mt-2 text-sm', featured ? 'text-white/75' : 'text-slate-600')}>{tier.description}</p>
              <p className={cx('tabular display mt-6 text-3xl', featured ? 'text-gold-300' : 'text-navy-900')}>{tier.isFree ? t.common.free : tier.selfCheckout ? rwf(tier.priceRwf) : m.contactUs}</p>
              {!tier.isFree && tier.selfCheckout && <p className={cx('text-sm', featured ? 'text-white/70' : 'text-slate-500')}>{m.perYear}</p>}
              {tier.eligibility && (
                <p className={cx('mt-4 rounded-2xl p-3 text-sm', featured ? 'bg-white/10' : 'bg-paper')}>
                  <span className="font-semibold">{m.eligibility}: </span>
                  {tier.eligibility}
                </p>
              )}
              {tier.requiresVerification && <p className={cx('mt-2 text-xs', featured ? 'text-white/70' : 'text-slate-500')}>{m.verificationNote}</p>}
              {!tier.selfCheckout && !tier.isFree && <p className={cx('mt-2 text-xs', featured ? 'text-white/70' : 'text-slate-500')}>{m.orgNote}</p>}
              <ul className="mb-6 mt-5 flex-1 space-y-2.5 text-sm">
                {tier.benefits.map((b) => (
                  <li key={b} className="flex gap-2">
                    <span className={cx('mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full', featured ? 'bg-gold-500 text-navy-900' : 'bg-green-50 text-green-700')}>
                      <Icon name="check" size={13} />
                    </span>
                    {b}
                  </li>
                ))}
              </ul>
              {!current && (
                <LinkButton href={href} variant={featured ? 'primary' : 'secondary'} className="w-full">
                  {tier.isFree ? t.common.joinFree : tier.selfCheckout ? m.choose(tier.name) : m.contactUs}
                </LinkButton>
              )}
            </li>
          );
        })}
      </ul>
      <section className="mt-16 grid gap-8 lg:grid-cols-[1fr_1.6fr]" aria-labelledby="faq-title">
        <div>
          <p className="eyebrow text-teal-700">{h.faqEyebrow}</p>
          <h2 id="faq-title" className="display mt-2 text-3xl" data-reveal="lines">
            {m.faqTitle}
          </h2>
        </div>
        <div className="space-y-3">
          {m.faq.map((f) => (
            <details key={f.q} className="group rounded-3xl border border-navy-100/70 bg-white p-5 open:shadow-[0_12px_32px_-24px_rgba(11,17,31,0.4)]">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-bold">
                {f.q}
                <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-gold-500 text-navy-900 transition-transform group-open:rotate-45" aria-hidden="true">
                  <Icon name="plus" size={18} />
                </span>
              </summary>
              <p className="mt-3 text-slate-600">{f.a}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
