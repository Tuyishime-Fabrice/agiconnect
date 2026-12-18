import Link from 'next/link';
import { t } from '@/i18n';
import { api, getPillars } from '@/lib/server-api';
import { Badge, Card, Empty, Pager, PillarChips } from '@/components/ui';
import { PageHero } from '@/components/page-hero';
import { Icon } from '@/components/icons';
import { FilterBar, FilterSelect } from '@/components/filters';
import type { Paged, ResourceCard } from '@/lib/types';

export const metadata = { title: 'Library' };


export default async function Library({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const qs = new URLSearchParams();
  for (const k of ['q', 'type', 'pillar', 'page']) if (sp[k]) qs.set(k, sp[k]!);
  const [data, pillars] = await Promise.all([api<Paged<ResourceCard>>(`/resources?${qs}`), getPillars()]);
  const l = t.pub.library;
  const h = t.pub.heroes.library;
  return (
    <>
      <PageHero
        eyebrow={h.eyebrow}
        title={h.title}
        highlight={h.highlight}
        intro={l.intro}
        asideOnPhones={false}
        aside={
          <div className="flex h-56 items-end justify-center gap-3" aria-hidden="true">
            {['bg-terracotta-500 h-full', 'bg-white h-[82%]', 'bg-green-500 h-[92%]', 'bg-green-500 h-[70%]', 'bg-green-500 h-[86%]', 'bg-terracotta-300 h-[64%]'].map((c) => (
              <span key={c} className={`w-10 rounded-t-2xl ${c}`} />
            ))}
          </div>
        }
      />
      <FilterBar action="/library" clearHref="/library">
        <label className="block text-sm font-semibold">
          {t.common.search}
          <input type="search" name="q" defaultValue={sp.q} className="mt-1 block min-h-11 w-full rounded-full border border-forest-200 px-4 font-normal" />
        </label>
        <FilterSelect name="type" label={t.pub.opps.type} value={sp.type} options={Object.entries(t.labels.resourceType).map(([value, label]) => ({ value, label }))} />
        <FilterSelect name="pillar" label={t.pub.opps.pillar} value={sp.pillar} options={pillars.map((p) => ({ value: p.id, label: p.name }))} />
      </FilterBar>
      {data.items.length ? (
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" data-stagger>
          {data.items.map((r) => (
            <Card as="li" key={r.id} className="lift relative flex flex-col gap-3 border-l-[6px] border-l-terracotta-500">
              <div className="flex flex-wrap items-center gap-2">
                <Icon name="book" size={20} className="text-green-600" />
                <Badge tone="green">{t.labels.resourceType[r.type] ?? r.type}</Badge>
                {r.access !== 'ok' && <Badge tone="forest" icon="lock">{l.locked}</Badge>}
              </div>
              <Link href={`/library/${r.slug}`} className="text-lg font-bold leading-snug text-forest-500 after:absolute after:inset-0 after:content-['']">
                {r.title}
              </Link>
              <p className="text-sm text-sage-600">{r.summary}</p>
              <PillarChips ids={r.pillarIds} pillars={pillars} />
            </Card>
          ))}
        </ul>
      ) : (
        <Empty icon="book" title={l.empty} />
      )}
      <Pager page={data.page ?? 1} total={data.total ?? 0} pageSize={data.pageSize ?? 20} base={`/library?${new URLSearchParams([...qs.entries()].filter(([k]) => k !== 'page'))}`} />
    </>
  );
}
