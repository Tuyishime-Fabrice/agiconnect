import { t } from '@/i18n';
import { api, getMe, getPillars } from '@/lib/server-api';
import { Empty, LinkButton, Pager } from '@/components/ui';
import { PageHero } from '@/components/page-hero';
import { Icon } from '@/components/icons';
import { Grid, OpportunityItem } from '@/components/cards';
import { FilterBar, FilterSelect } from '@/components/filters';
import type { OpportunityCard, Paged } from '@/lib/types';
import { OpportunityTabs } from '@/components/listings';

export const metadata = { title: 'Opportunities' };

export default async function Opportunities({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const qs = new URLSearchParams();
  for (const k of ['q', 'type', 'level', 'pillar', 'remote', 'closingDays', 'page']) if (sp[k]) qs.set(k, sp[k]!);
  const [data, pillars, me] = await Promise.all([api<Paged<OpportunityCard>>(`/opportunities?${qs}`), getPillars(), getMe()]);
  const o = t.pub.opps;
  const h = t.pub.heroes.opps;
  const base = `/opportunities?${new URLSearchParams([...qs.entries()].filter(([k]) => k !== 'page'))}`;
  return (
    <>
      <PageHero
        eyebrow={h.eyebrow}
        title={h.title}
        highlight={h.highlight}
        intro={o.intro}
        actions={
          me && (
            <LinkButton href="/opportunities/submit" variant="secondary">
              {o.submit}
            </LinkButton>
          )
        }
        asideOnPhones={false}
        aside={
          <ul className="grid gap-3" aria-label={h.checks}>
            {h.points.map((p, n) => (
              <li key={p} className="glass flex items-center gap-4 rounded-3xl p-4 text-white" style={{ marginLeft: `${n * 1.5}rem` }}>
                <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-green-500 text-white">
                  <Icon name="check" size={20} />
                </span>
                <span className="font-semibold">{p}</span>
              </li>
            ))}
          </ul>
        }
      />
      <OpportunityTabs current="/opportunities" />
      <FilterBar action="/opportunities" clearHref="/opportunities">
        <label className="block text-sm font-semibold sm:col-span-2">
          {o.searchLabel}
          <input type="search" name="q" defaultValue={sp.q} placeholder={o.searchPlaceholder} className="mt-1 block min-h-11 w-full rounded-full border border-forest-200 px-3 font-normal" />
        </label>
        <FilterSelect name="type" label={o.type} value={sp.type} options={Object.entries(t.labels.opportunityType).map(([value, label]) => ({ value, label }))} />
        <FilterSelect name="level" label={o.level} value={sp.level} options={Object.entries(t.labels.level).map(([value, label]) => ({ value, label }))} />
        <FilterSelect name="pillar" label={o.pillar} value={sp.pillar} options={pillars.map((p) => ({ value: p.id, label: p.name }))} />
        <div className="flex flex-col gap-1 text-sm">
          <label className="flex min-h-8 items-center gap-2">
            <input type="checkbox" name="remote" value="true" defaultChecked={sp.remote === 'true'} className="size-5 accent-forest-500" />
            {o.remoteOnly}
          </label>
          <label className="flex min-h-8 items-center gap-2">
            <input type="checkbox" name="closingDays" value="7" defaultChecked={sp.closingDays === '7'} className="size-5 accent-forest-500" />
            {o.closingSoon}
          </label>
        </div>
      </FilterBar>
      {data.items.length ? (
        <Grid>
          {data.items.map((x) => (
            <OpportunityItem key={x.id} o={x} pillars={pillars} />
          ))}
        </Grid>
      ) : (
        <Empty icon="search" title={o.empty} action={<LinkButton href="/opportunities" variant="secondary">{o.emptyAction}</LinkButton>} />
      )}
      <Pager page={data.page ?? 1} total={data.total ?? 0} pageSize={data.pageSize ?? 20} base={base} />
    </>
  );
}
