import Link from 'next/link';
import { t } from '@/i18n';
import { ApiError, api, getPillars, requireMember } from '@/lib/server-api';
import { Badge, Card, Empty, Pager, PillarChips } from '@/components/ui';
import { PanelHero } from '@/components/page-hero';
import { FilterBar, FilterSelect } from '@/components/filters';
import { Locked } from '@/components/locked';
import type { Paged, Person } from '@/lib/types';
import { Avatar } from '@/components/avatar';

export const metadata = { title: 'People' };


export default async function People({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireMember('/people');
  const sp = await searchParams;
  const qs = new URLSearchParams();
  for (const k of ['q', 'pillar', 'openToIntros', 'page']) if (sp[k]) qs.set(k, sp[k]!);
  const p = t.member.people;
  let data: Paged<Person>;
  try {
    data = await api<Paged<Person>>(`/people?${qs}`);
  } catch (e) {
    if (e instanceof ApiError && e.status === 403)
      return (
        <>
          <PanelHero title={p.title} intro={p.intro} />
          <Locked title={p.locked} body={p.lockedBody} />
        </>
      );
    throw e;
  }
  const pillars = await getPillars();
  return (
    <>
      <PanelHero title={p.title} intro={p.intro} />
      <FilterBar action="/people" clearHref="/people">
        <label className="block text-sm font-semibold sm:col-span-2">
          {p.search}
          <input type="search" name="q" defaultValue={sp.q} className="mt-1 block min-h-11 w-full rounded-full border border-forest-200 px-3 font-normal" />
        </label>
        <FilterSelect name="pillar" label={t.pub.opps.pillar} value={sp.pillar} options={pillars.map((x) => ({ value: x.id, label: x.name }))} />
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input type="checkbox" name="openToIntros" value="true" defaultChecked={sp.openToIntros === 'true'} className="size-5 accent-forest-500" />
          {p.openOnly}
        </label>
      </FilterBar>
      {data.items.length ? (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-stagger>
          {data.items.map((x) => (
            <Card as="li" key={x.id} className="lift relative flex gap-4">
              <span className="h-fit shrink-0 rounded-full bg-terracotta-500 p-0.5">
                <Avatar name={x.name} url={x.photoUrl} />
              </span>
              <div className="min-w-0 flex-1">
                <Link href={`/people/${x.id}`} className="font-bold text-forest-500 after:absolute after:inset-0 after:content-['']">
                  {x.name}
                </Link>
                <p className="text-sm text-sage-600">{[x.headline ?? x.jobTitle, x.organisation].filter(Boolean).join(', ')}</p>
                <p className="text-xs text-sage-500">{[x.city, x.country].filter(Boolean).join(', ')}</p>
                <div className="mt-2 flex flex-wrap gap-1">
                  {x.mentor && <Badge tone="forest">{p.mentor}</Badge>}
                  {x.openToIntros && <Badge tone="green">{p.open}</Badge>}
                </div>
                <div className="mt-2">
                  <PillarChips ids={x.pillarIds} pillars={pillars} />
                </div>
              </div>
            </Card>
          ))}
        </ul>
      ) : (
        <Empty icon="users" title={p.empty} />
      )}
      <Pager page={data.page ?? 1} total={data.total ?? 0} pageSize={data.pageSize ?? 20} base={`/people?${new URLSearchParams([...qs.entries()].filter(([k]) => k !== 'page'))}`} />
    </>
  );
}
