import { t } from '@/i18n';
import { api, getMe } from '@/lib/server-api';
import { Badge, LinkButton, cx } from '@/components/ui';
import { PageHero } from '@/components/page-hero';
import { Star } from '@/components/brand';
import { Icon } from '@/components/icons';
import { rwf } from '@/lib/format';
import { FaqSection, type FaqEntry } from '@/components/site-content';
import { BenefitsSection, PlanComparison, planHref, planLabel } from '@/components/plan-compare';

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
  checkoutOpen: boolean;
  isFree: boolean;
  entitlements: string[];
  sessionsPerMonth: number;
}

export default async function Membership() {
  const [tiers, me, faq, courses] = await Promise.all([api<Tier[]>('/tiers'), getMe(), api<FaqEntry[]>('/faq?placement=membership').catch(() => []), api<unknown[]>('/courses').catch(() => [])]);
  const coursesLive = courses.length > 0;
  const paidClosed = tiers.some((x) => x.selfCheckout && !x.isFree && !x.checkoutOpen);
  const m = t.pub.membership;
  const h = t.pub.heroes.membership;
  return (
    <>
      <PageHero tone="light" eyebrow={h.eyebrow} title={h.title} highlight={h.highlight} intro={paidClosed ? m.introClosed : m.intro} />
      <ul className="-mt-2 grid items-stretch gap-5 md:grid-cols-2 lg:grid-cols-4" data-stagger>
        {tiers.map((tier) => {
          const current = me?.tierKey === tier.key;
          const featured = tier.key === 'member';
          const href = planHref(tier, !!me);
          return (
            <li
              key={tier.key}
              className={cx(
                'lift relative flex flex-col rounded-[2rem] p-6',
                featured ? 'dark-section glow text-white/85 shadow-[0_30px_60px_-30px_rgba(15,46,37,0.8)] lg:-my-4 lg:pb-10 lg:pt-14' : 'border border-forest-100/70 bg-white',
              )}
            >
              {featured && (
                <span className="absolute -top-3 left-6 inline-flex items-center gap-1 rounded-full bg-terracotta-500 px-3 py-1 text-xs font-bold text-forest-900 lg:top-5">
                  <Star className="size-3.5" />
                  {h.recommended}
                </span>
              )}
              <div className="flex items-center justify-between gap-2">
                <h2 className={cx('display text-xl', featured && 'text-white')}>{tier.name}</h2>
                {current && <Badge tone="green">{m.current}</Badge>}
              </div>
              <p className={cx('mt-2 text-sm', featured ? 'text-white/75' : 'text-sage-600')}>{tier.description}</p>
              <p className={cx('tabular display mt-6 text-3xl', featured ? 'text-terracotta-300' : 'text-forest-900')}>{tier.isFree ? t.common.free : tier.selfCheckout ? rwf(tier.priceRwf) : m.contactUs}</p>
              {!tier.isFree && tier.selfCheckout && <p className={cx('text-sm', featured ? 'text-white/70' : 'text-sage-500')}>{m.perYear}</p>}
              {tier.eligibility && (
                <p className={cx('mt-4 rounded-2xl p-3 text-sm', featured ? 'bg-white/10' : 'bg-paper')}>
                  <span className="font-semibold">{m.eligibility}: </span>
                  {tier.eligibility}
                </p>
              )}
              {tier.requiresVerification && <p className={cx('mt-2 text-xs', featured ? 'text-white/70' : 'text-sage-500')}>{m.verificationNote}</p>}
              {!tier.selfCheckout && !tier.isFree && <p className={cx('mt-2 text-xs', featured ? 'text-white/70' : 'text-sage-500')}>{m.orgNote}</p>}
              <ul className="mb-6 mt-5 flex-1 space-y-2.5 text-sm">
                {tier.benefits.map((b) => (
                  <li key={b} className="flex gap-2">
                    <span className={cx('mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full', featured ? 'bg-terracotta-500 text-forest-900' : 'bg-green-50 text-green-700')}>
                      <Icon name="check" size={13} />
                    </span>
                    {b}
                  </li>
                ))}
              </ul>
              {!current && (
                <LinkButton href={href} variant={featured ? 'accent' : 'secondary'} className="w-full">
                  {planLabel(tier)}
                </LinkButton>
              )}
            </li>
          );
        })}
      </ul>
      <BenefitsSection coursesLive={coursesLive} />
      <PlanComparison tiers={tiers} signedIn={!!me} currentKey={me?.tierKey} coursesLive={coursesLive} />
      <FaqSection items={faq} className="mt-16" />
    </>
  );
}
