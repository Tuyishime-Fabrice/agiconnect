import Link from 'next/link';
import { t } from '@/i18n';
import { api, getPillars } from '@/lib/server-api';
import { Badge, Card, Empty, PageHeader, Pager, PillarChips } from '@/components/ui';
import { FilterBar, FilterSelect } from '@/components/filters';
import type { Paged, ResourceCard } from '@/lib/types';

export const metadata = { title: 'Library' };


export default async function Library({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const qs = new URLSearchParams();
  for (const k of ['q', 'type', 'pillar', 'page']) if (sp[k]) qs.set(k, sp[k]!);
  const [data, pillars] = await Promise.all([api<Paged<ResourceCard>>(`/resources?${qs}`), getPillars()]);
  const l = t.pub.library;
  return (
    <>
      <PageHeader title={l.title} intro={l.intro} />
      <FilterBar action="/library" clearHref="/library">
        <label className="block text-sm font-semibold">
          {t.common.search}
          <input type="search" name="q" defaultValue={sp.q} className="mt-1 block min-h-11 w-full rounded-lg border border-slate-300 px-3 font-normal" />
        </label>
        <FilterSelect name="type" label={t.pub.opps.type} value={sp.type} options={Object.entries(t.labels.resourceType).map(([value, label]) => ({ value, label }))} />
        <FilterSelect name="pillar" label={t.pub.opps.pillar} value={sp.pillar} options={pillars.map((p) => ({ value: p.id, label: p.name }))} />
      </FilterBar>
      {data.items.length ? (
        <ul className="grid gap-3 sm:grid-cols-2">
          {data.items.map((r) => (
            <Card as="li" key={r.id} className="flex flex-col gap-2">
              <div className="flex flex-wrap gap-2">
                <Badge tone="teal">{t.labels.resourceType[r.type] ?? r.type}</Badge>
                {r.access !== 'ok' && <Badge tone="navy" icon="lock">{l.locked}</Badge>}
              </div>
              <Link href={`/library/${r.slug}`} className="text-lg font-bold text-navy-500">
                {r.title}
              </Link>
              <p className="text-sm text-slate-600">{r.summary}</p>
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
