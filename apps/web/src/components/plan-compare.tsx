import { t } from '@/i18n';
import { rwf } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DisplayHeading } from '@/components/brand';
import { split } from '@/components/site-content';
import { LinkButton, cx } from '@/components/ui';

export interface PlanTier {
  key: string;
  name: string;
  priceRwf: number;
  isFree: boolean;
  selfCheckout: boolean;
  /** False while online payments are not open yet (A-27): the button then asks to be told when they open. */
  checkoutOpen?: boolean;
  entitlements: string[];
  sessionsPerMonth?: number;
}

/** A paid plan members could buy online, if payments were open. */
const closedPaid = (tier: PlanTier) => !tier.isFree && tier.selfCheckout && tier.checkoutOpen === false;

/** Where each plan's button goes. Every plan has a working button (sign-up, checkout, contact, or get told when paid plans open). */
export function planHref(tier: PlanTier, signedIn: boolean) {
  if (tier.isFree) return signedIn ? '/home' : '/join';
  if (!tier.selfCheckout) return '/contact?topic=organisation';
  if (closedPaid(tier)) return '#stay-informed';
  return signedIn
    ? `/checkout?tier=${tier.key}`
    : `/join?next=${encodeURIComponent(`/checkout?tier=${tier.key}`)}`;
}

/** The button text for a plan. */
export function planLabel(tier: PlanTier) {
  if (tier.isFree) return t.common.joinFree;
  if (!tier.selfCheckout) return t.pub.membership.contactUs;
  return closedPaid(tier) ? t.pub.membership.opensSoon : t.pub.membership.choose(tier.name);
}

/** The six headline benefits. Anything not live yet says "Coming soon"; nothing promises a job. */
export function BenefitsSection({ coursesLive = false }: { coursesLive?: boolean }) {
  const b = t.benefits.membership;
  return (
    <section className="mt-20" aria-labelledby="benefits-title">
      <p className="eyebrow text-green-700">{b.eyebrow}</p>
      <DisplayHeading
        id="benefits-title"
        {...split(b.title, b.highlight)}
        className="mt-2 max-w-3xl text-3xl sm:text-4xl"
      />
      <p className="mt-4 max-w-2xl text-lg text-sage-700">{b.intro}</p>
      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-stagger>
        {b.items.map((x) => {
          // The learning item turns live once a course is published in admin.
          const i = x.key === 'learning' ? { ...x, soon: !coursesLive } : x;
          return (
            <li
              key={i.key}
              className={cx(
                'flex flex-col rounded-[2rem] p-6',
                i.soon
                  ? 'border border-dashed border-forest-200 bg-white/60'
                  : 'border border-forest-100/70 bg-white',
              )}
            >
              <div className="mb-4 flex items-center justify-between gap-3">
                <span
                  className={cx(
                    'inline-flex size-12 items-center justify-center rounded-full',
                    i.soon ? 'bg-paper text-forest-500' : 'bg-terracotta-500 text-forest-900',
                  )}
                >
                  <Icon name={i.icon} size={22} />
                </span>
                <span
                  className={cx(
                    'rounded-full px-3 py-1 text-xs font-bold',
                    i.soon ? 'bg-forest-500 text-white' : 'bg-green-50 text-green-700',
                  )}
                >
                  {i.soon ? b.comingSoon : b.live}
                </span>
              </div>
              <h3 className="display text-lg leading-snug">{i.title}</h3>
              <p className="mt-2 text-sm text-sage-700">{i.body}</p>
            </li>
          );
        })}
      </ul>
      <p className="mt-6 flex max-w-3xl items-start gap-2 rounded-3xl bg-green-50 p-4 text-sm font-semibold text-green-800">
        <Icon name="info" size={18} className="mt-0.5 shrink-0" />
        {b.freeNote}
      </p>
    </section>
  );
}

type Cell = 'yes' | 'no' | 'soon' | string;

/**
 * Every plan side by side, read from the plans in admin (entitlements and sessions a month), so a change
 * to a plan shows here without code. Scrolls sideways on a phone with the feature names kept in view.
 */
export function PlanComparison({
  tiers,
  signedIn,
  currentKey,
  coursesLive = false,
}: {
  tiers: PlanTier[];
  signedIn: boolean;
  currentKey?: string;
  coursesLive?: boolean;
}) {
  const c = t.benefits.compare;
  const has = (tier: PlanTier, e: string): Cell => (tier.entitlements.includes(e) ? 'yes' : 'no');
  const rows: { label: string; cell: (tier: PlanTier) => Cell }[] = [
    {
      label: c.rows.price,
      cell: (x) => (x.isFree ? t.common.free : x.selfCheckout ? rwf(x.priceRwf) : t.pub.membership.contactUs),
    },
    { label: c.rows.listings, cell: () => c.free },
    { label: c.rows.publicEvents, cell: () => 'yes' },
    { label: c.rows.alerts, cell: (x) => (x.entitlements.includes('alerts.early') ? c.early : c.weekly) },
    {
      label: c.rows.sessions,
      cell: (x) =>
        x.sessionsPerMonth && x.entitlements.includes('sessions.book') ? c.upTo(x.sessionsPerMonth) : 'no',
    },
    { label: c.rows.library, cell: (x) => has(x, 'library.full') },
    { label: c.rows.memberEvents, cell: (x) => has(x, 'events.member') },
    { label: c.rows.intros, cell: (x) => has(x, 'introductions.send') },
    { label: c.rows.certificates, cell: (x) => has(x, 'certificates') },
    { label: c.rows.priority, cell: (x) => has(x, 'circles.priority') },
    { label: c.rows.mentor, cell: (x) => has(x, 'mentor.apply') },
    { label: c.rows.mentorship, cell: (x) => has(x, 'introductions.send') },
    // Hackathons follow each event's audience: members-only hackathons need member events.
    {
      label: c.rows.hackathons,
      cell: (x) => (x.entitlements.includes('events.member') ? c.allHackathons : c.openHackathons),
    },
    // Explorer courses are open to every plan; member courses need a paid plan (library.full).
    {
      label: c.rows.learning,
      cell: (x) =>
        !coursesLive ? 'soon' : x.entitlements.includes('library.full') ? c.allCourses : c.freeCourses,
    },
  ];
  const render = (v: Cell) => {
    if (v === 'yes')
      return (
        <span className="inline-flex size-7 items-center justify-center rounded-full bg-green-50 text-green-700">
          <Icon name="check" size={16} />
          <span className="sr-only">{c.yes}</span>
        </span>
      );
    if (v === 'no')
      return (
        <span className="text-sage-500">
          <Icon name="x" size={16} className="inline" />
          <span className="sr-only">{c.no}</span>
        </span>
      );
    if (v === 'soon')
      return (
        <span className="rounded-full bg-paper px-2.5 py-1 text-xs font-bold text-forest-500">{c.soon}</span>
      );
    return <span className="font-semibold text-forest-900">{v}</span>;
  };
  const sticky = 'sticky left-0 z-[1] bg-white';
  return (
    <section className="mt-20" aria-labelledby="compare-title">
      <h2 id="compare-title" className="display text-3xl sm:text-4xl">
        {c.title}
      </h2>
      <div
        className="relative mt-6 overflow-x-auto rounded-[2rem] border border-forest-100/70 bg-white"
        tabIndex={0}
        role="region"
        aria-labelledby="compare-title"
      >
        <table className="w-full min-w-[44rem] border-collapse text-left text-sm">
          <caption className="sr-only">{c.caption}</caption>
          <thead>
            <tr className="border-b border-forest-100">
              <th scope="col" className={cx(sticky, 'w-56 p-4 font-semibold text-sage-600')}>
                {c.feature}
              </th>
              {tiers.map((x) => (
                <th
                  key={x.key}
                  scope="col"
                  className={cx('p-4 align-bottom', x.key === 'member' && 'bg-forest-50')}
                >
                  <span className="display block text-base text-forest-900">{x.name}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.label} className="border-b border-forest-100/70 last:border-0">
                <th scope="row" className={cx(sticky, 'p-4 font-semibold text-forest-900')}>
                  {r.label}
                </th>
                {tiers.map((x) => (
                  <td key={x.key} className={cx('p-4', x.key === 'member' && 'bg-forest-50/60')}>
                    {render(r.cell(x))}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t border-forest-100">
              <td className={cx(sticky, 'p-4')} />
              {tiers.map((x) => (
                <td key={x.key} className={cx('p-4', x.key === 'member' && 'bg-forest-50/60')}>
                  {currentKey === x.key ? (
                    <span className="text-sm font-bold text-green-700">{t.pub.membership.current}</span>
                  ) : (
                    <LinkButton
                      href={planHref(x, signedIn)}
                      variant={x.key === 'member' ? 'primary' : 'secondary'}
                      className="!min-h-11 whitespace-nowrap"
                    >
                      {planLabel(x)}
                    </LinkButton>
                  )}
                </td>
              ))}
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
}
