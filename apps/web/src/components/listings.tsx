import Link from 'next/link';
import { t } from '@/i18n';
import { api, getMe, getPillars } from '@/lib/server-api';
import { date } from '@/lib/format';
import { Badge, Card, Deadline, Empty, LinkButton, Pager, Tabs, btn, cx } from '@/components/ui';
import { Icon } from '@/components/icons';
import { PageHero } from '@/components/page-hero';
import { Grid } from '@/components/cards';
import { FilterBar, FilterSelect } from '@/components/filters';
import { NewsletterForm, type NewsletterTopic } from '@/components/newsletter-form';
import type { OpportunityCard, Paged, Pillar } from '@/lib/types';

export type ListingKind = 'remoteJobs' | 'internships' | 'scholarships';

const KIND: Record<ListingKind, { type: string; path: string; money: 'salary' | 'stipend' | 'funding'; topic: NewsletterTopic }> = {
  remoteJobs: { type: 'job', path: '/opportunities/remote-jobs', money: 'salary', topic: 'jobs' },
  internships: { type: 'internship', path: '/opportunities/internships', money: 'stipend', topic: 'jobs' },
  scholarships: { type: 'scholarship', path: '/opportunities/scholarships', money: 'funding', topic: 'jobs' },
};

/** Remote jobs, Internships, Scholarships, All: the sections of Opportunities. */
export function OpportunityTabs({ current }: { current: string }) {
  const s = t.listings.sections;
  return (
    <Tabs
      current={current}
      items={[
        { href: '/opportunities/remote-jobs', label: s.remoteJobs },
        { href: '/opportunities/internships', label: s.internships },
        { href: '/opportunities/scholarships', label: s.scholarships },
        { href: '/opportunities', label: s.all },
      ]}
    />
  );
}

/** Upcoming, Webinars, Past: the sections of Events. */
export function EventTabs({ current }: { current: string }) {
  const s = t.listings.eventSections;
  return (
    <Tabs
      current={current}
      items={[
        { href: '/events', label: s.upcoming },
        { href: '/events/webinars', label: s.webinars },
        { href: '/events/hackathons', label: s.hackathons },
        { href: '/events?when=past', label: s.past },
      ]}
    />
  );
}

function Countries({ list }: { list: string[] }) {
  const c = t.listings.card;
  if (!list.length) return <>{c.countriesUnknown}</>;
  const shown = list.slice(0, 3).join(', ');
  return <>{list.length > 3 ? `${shown} ${c.more(list.length - 3)}` : shown}</>;
}

/**
 * A listing card with everything needed to decide: employer, pay as stated, who can apply, deadline,
 * when our team checked it, and the official apply link. "Paid" appears only when staff confirmed it.
 */
export function ListingItem({ o, kind }: { o: OpportunityCard; kind: ListingKind }) {
  const c = t.listings.card;
  const money = KIND[kind].money;
  const moneyLabel = { salary: c.salary, stipend: c.stipend, funding: c.funding }[money];
  const moneyUnknown = money === 'stipend' ? c.stipendUnknown : c.salaryUnknown;
  const row = 'grid grid-cols-[7.5rem_1fr] gap-x-3 gap-y-0.5 py-1.5';
  return (
    <Card as="li" className="lift relative flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <span className="font-display inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-forest-500 text-sm font-extrabold text-terracotta-300" aria-hidden="true">
          {o.organisationName.slice(0, 1).toUpperCase()}
        </span>
        <p className="min-w-0 text-sm">
          <span className="sr-only">{c.employer}: </span>
          <span className="block truncate font-bold text-forest-500">{o.organisationName}</span>
          {o.locationText && <span className="block truncate text-sage-600">{o.locationText}</span>}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {o.remote && <Badge tone="green">{c.remote}</Badge>}
        {o.hybrid && <Badge tone="green">{c.hybrid}</Badge>}
        {o.pay === 'paid' && <Badge tone="terracotta" icon="check">{c.paid}</Badge>}
        {o.pay === 'unpaid' && <Badge>{c.unpaid}</Badge>}
        {o.saved && <Badge tone="green" icon="bookmark">{t.common.saved}</Badge>}
      </div>
      <h3 className="text-lg font-bold leading-snug">
        <Link href={`/opportunities/${o.slug}`} className="text-forest-500 after:absolute after:inset-0 after:rounded-3xl after:content-['']">
          {o.title}
        </Link>
      </h3>
      <dl className="divide-y divide-forest-100/70 border-t border-forest-100/70 text-sm">
        {kind !== 'scholarships' || o.salaryText ? (
          <div className={row}>
            <dt className="text-sage-600">{moneyLabel}</dt>
            <dd className={cx('font-semibold', o.salaryText ? 'text-forest-900' : 'text-sage-600')}>{o.salaryText || moneyUnknown}</dd>
          </div>
        ) : null}
        <div className={row}>
          <dt className="text-sage-600">{c.countries}</dt>
          <dd className="text-forest-900">
            <Countries list={o.eligibleCountries ?? (o.country ? [o.country] : [])} />
          </dd>
        </div>
        <div className={row}>
          <dt className="text-sage-600">{c.deadline}</dt>
          <dd>
            <Deadline deadline={o.deadline} rolling={o.rolling} />
          </dd>
        </div>
        <div className={row}>
          <dt className="text-sage-600">{c.checked}</dt>
          <dd className="flex items-center gap-1 font-semibold text-green-700">
            {o.verifiedAt ? (
              <>
                <Icon name="shield" size={16} className="shrink-0" />
                {c.checkedBy(date(o.verifiedAt))}
              </>
            ) : (
              <span className="text-sage-600">{c.notChecked}</span>
            )}
          </dd>
        </div>
      </dl>
      <div className="relative z-10 mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 pt-1">
        {o.officialUrl && (
          <a href={o.officialUrl} target="_blank" rel="noopener noreferrer nofollow" aria-label={c.applyLabel(o.title)} className={btn('primary', '!min-h-11')}>
            {c.apply}
            <Icon name="external" size={16} />
          </a>
        )}
        <Link href={`/opportunities/${o.slug}`} aria-label={c.detailsLabel(o.title)} className="inline-flex min-h-11 items-center text-sm font-bold">
          {c.details}
        </Link>
      </div>
    </Card>
  );
}

/** "Coming soon" with a way to hear first: the alert settings for members, the newsletter for visitors. */
export async function NotifyCard({ body, topic }: { body: string; topic: NewsletterTopic }) {
  const me = await getMe();
  const n = t.listings.notify;
  return (
    <section className="grid gap-6 rounded-[2rem] border border-dashed border-forest-200 bg-white p-6 sm:p-10 lg:grid-cols-[1fr_1.2fr]" aria-labelledby="notify-title">
      <div>
        <span className="mb-4 inline-flex size-14 items-center justify-center rounded-full bg-terracotta-500 text-forest-900">
          <Icon name="bell" size={26} />
        </span>
        <p className="eyebrow text-green-700">{t.benefits.membership.comingSoon}</p>
        <h2 id="notify-title" className="display mt-2 text-2xl">
          {n.title}
        </h2>
        <p className="mt-3 max-w-md text-sage-700">{body}</p>
      </div>
      {me ? (
        <div className="self-center">
          <p className="mb-4">{n.signedIn}</p>
          <LinkButton href="/me/settings#alerts">{n.settings}</LinkButton>
        </div>
      ) : (
        <NewsletterForm tone="light" source="listing" initialTopics={[topic]} />
      )}
    </section>
  );
}

/** One page for Remote jobs, Internships and Scholarships: filters, cards, and an honest empty state. */
export async function ListingPage({ kind, sp }: { kind: ListingKind; sp: Record<string, string | undefined> }) {
  const k = KIND[kind];
  const h = t.listings[kind];
  const f = t.listings.filters;
  const qs = new URLSearchParams({ type: k.type });
  const keys = kind === 'scholarships' ? ['country', 'pillar', 'level', 'page'] : ['country', 'pillar', 'level', 'mode', 'pay', 'page'];
  for (const key of keys) if (sp[key]) qs.set(key, sp[key]!);
  if (kind === 'remoteJobs' && !['remote', 'hybrid'].includes(sp.mode ?? '')) qs.set('mode', 'remote_or_hybrid');
  const [data, pillars, facets] = await Promise.all([
    api<Paged<OpportunityCard>>(`/opportunities?${qs}`),
    getPillars(),
    api<{ countries: string[] }>(`/opportunities/facets?type=${k.type}`).catch(() => ({ countries: [] as string[] })),
  ]);
  const filtered = keys.some((key) => key !== 'page' && sp[key]);
  const base = `${k.path}?${new URLSearchParams([...qs.entries()].filter(([key]) => key !== 'page' && key !== 'type'))}`;
  const modeOptions = kind === 'remoteJobs' ? ['remote', 'hybrid'] : ['remote_or_hybrid', 'remote', 'hybrid', 'onsite'];
  return (
    <>
      <PageHero eyebrow={h.eyebrow} title={h.title} highlight={h.highlight} intro={h.intro} size="sm" />
      <OpportunityTabs current={k.path} />
      {(data.items.length > 0 || filtered) && (
        <FilterBar action={k.path} clearHref={k.path}>
          {facets.countries.length > 0 && <FilterSelect name="country" label={f.country} value={sp.country} options={facets.countries.map((c) => ({ value: c, label: c }))} />}
          <FilterSelect name="pillar" label={f.field} value={sp.pillar} options={pillars.map((p: Pillar) => ({ value: p.id, label: p.name }))} />
          <FilterSelect name="level" label={f.level} value={sp.level} options={Object.entries(t.labels.level).map(([value, label]) => ({ value, label }))} />
          {kind !== 'scholarships' && (
            <>
              <FilterSelect name="mode" label={f.mode} value={sp.mode} allLabel={kind === 'remoteJobs' ? f.modes.remote_or_hybrid : undefined} options={modeOptions.map((m) => ({ value: m, label: f.modes[m]! }))} />
              <FilterSelect name="pay" label={f.pay} value={sp.pay} options={Object.entries(f.pays).map(([value, label]) => ({ value, label }))} />
            </>
          )}
        </FilterBar>
      )}
      {data.items.length ? (
        <Grid>
          {data.items.map((o) => (
            <ListingItem key={o.id} o={o} kind={kind} />
          ))}
        </Grid>
      ) : filtered ? (
        <Empty icon="search" title={h.empty} action={<LinkButton href={k.path} variant="secondary">{t.pub.opps.emptyAction}</LinkButton>} />
      ) : (
        <NotifyCard body={h.emptySoon} topic={k.topic} />
      )}
      <Pager page={data.page ?? 1} total={data.total ?? 0} pageSize={data.pageSize ?? 20} base={base} />
    </>
  );
}
