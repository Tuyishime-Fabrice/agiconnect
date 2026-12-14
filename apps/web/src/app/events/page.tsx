import { t } from '@/i18n';
import { api, getPillars } from '@/lib/server-api';
import { Empty, LinkButton, PageHeader, Pager, Tabs } from '@/components/ui';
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
  const base = `/events?${new URLSearchParams(Object.entries({ when, pillar: sp.pillar ?? '', type: sp.type ?? '' }).filter(([, v]) => v))}`;
  return (
    <>
      <PageHeader title={e.title} intro={e.intro} />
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
