import { t } from '@/i18n';
import { api, getPillars } from '@/lib/server-api';
import Link from 'next/link';
import { Empty, LinkButton, Pager, Tabs } from '@/components/ui';
import { PageHero } from '@/components/page-hero';
import { Icon } from '@/components/icons';
import { dateTime, dayBlock, rwf } from '@/lib/format';
import { EventItem, Grid } from '@/components/cards';
import { FilterBar, FilterSelect } from '@/components/filters';
import type { EventCard, Paged } from '@/lib/types';

export const metadata = { title: 'Events' };

export default async function Events({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const when = sp.when === 'past' ? 'past' : 'upcoming';
  const qs = new URLSearchParams();
  for (const k of ['pillar', 'type', 'page']) if (sp[k]) qs.set(k, sp[k]!);
  qs.set('when', when);
  const [data, pillars] = await Promise.all([api<Paged<EventCard>>(`/events?${qs}`), getPillars()]);
  const e = t.pub.events;
  const h = t.pub.heroes.events;
  const next = when === 'upcoming' && !sp.page ? data.items[0] : undefined;
  const base = `/events?${new URLSearchParams(Object.entries({ when, pillar: sp.pillar ?? '', type: sp.type ?? '' }).filter(([, v]) => v))}`;
  return (
    <>
      <PageHero eyebrow={h.eyebrow} title={h.title} highlight={h.highlight} intro={e.intro} aside={next && <NextUp ev={next} />} />
      <Tabs current={when === 'past' ? '/events?when=past' : '/events'} items={[{ href: '/events', label: e.upcoming }, { href: '/events?when=past', label: e.past }]} />
      <FilterBar action="/events" clearHref={when === 'past' ? '/events?when=past' : '/events'}>
        {when === 'past' && <input type="hidden" name="when" value="past" />}
        <FilterSelect name="pillar" label={e.filterPillar} value={sp.pillar} options={pillars.map((p) => ({ value: p.id, label: p.name }))} />
        <FilterSelect name="type" label={e.filterType} value={sp.type} options={Object.entries(t.labels.eventType).map(([value, label]) => ({ value, label }))} />
      </FilterBar>
      {data.items.length ? (
        <Grid>
          {data.items.map((ev) => (
            <EventItem key={ev.id} e={ev} pillars={pillars} />
          ))}
        </Grid>
      ) : (
        <Empty icon="calendar" title={e.empty} action={<LinkButton href="/events" variant="secondary">{e.emptyAction}</LinkButton>} />
      )}
      <Pager page={data.page ?? 1} total={data.total ?? 0} pageSize={data.pageSize ?? 20} base={base} />
    </>
  );
}

/** The next event, as a large ticket beside the page title. */
function NextUp({ ev }: { ev: EventCard }) {
  const d = dayBlock(ev.startsAt);
  return (
    <Link href={`/events/${ev.slug}`} className="lift relative block overflow-hidden rounded-[2rem] bg-white p-6 text-forest-900 no-underline hover:text-forest-900 hover:no-underline sm:p-8">
      <span className="eyebrow text-green-700">{t.pub.heroes.events.nextUp}</span>
      <span className="mt-4 flex items-center gap-4">
        <span className="flex w-20 shrink-0 flex-col items-center rounded-3xl bg-terracotta-500 py-3">
          <span className="display text-3xl leading-none">{d.day}</span>
          <span className="mt-1 text-sm font-bold uppercase">{d.month}</span>
        </span>
        <span className="display block text-lg leading-snug sm:text-xl">{ev.title}</span>
      </span>
      <span className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-dashed border-forest-200 pt-4 text-sm text-sage-700">
        <span className="inline-flex items-center gap-1">
          <Icon name="calendar" size={16} />
          {dateTime(ev.startsAt)}
        </span>
        <span className="tabular font-bold">{ev.priceRwf > 0 ? rwf(ev.priceRwf) : t.common.free}</span>
        <Icon name="chevron" size={20} className="ml-auto text-forest-500" />
      </span>
    </Link>
  );
}
