import type { Metadata } from 'next';
import { t } from '@/i18n';
import { og } from '@/lib/og';
import { api, getPillars } from '@/lib/server-api';
import { PageHero } from '@/components/page-hero';
import { Grid } from '@/components/cards';
import { Empty } from '@/components/ui';
import { FilterBar, FilterSelect } from '@/components/filters';
import { NotifyCard } from '@/components/listings';
import { CourseItem } from '@/components/courses';
import type { CourseCard } from '@/lib/types';

const l = t.learn.courses;

export const metadata: Metadata = {
  title: l.metaTitle,
  description: l.metaDescription,
  openGraph: og(l.metaTitle, l.metaDescription, '/courses'),
};

export default async function Courses({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const qs = new URLSearchParams();
  for (const k of ['pillar', 'level']) if (sp[k]) qs.set(k, sp[k]!);
  const [items, pillars] = await Promise.all([api<CourseCard[]>(`/courses?${qs}`), getPillars()]);
  const filtered = qs.size > 0;
  const mine = filtered ? [] : items.filter((c) => c.progress && !c.progress.passedAt);
  const rest = items.filter((c) => !mine.includes(c));
  return (
    <>
      <PageHero eyebrow={l.eyebrow} title={l.title} highlight={l.highlight} intro={l.intro} size="sm" />
      {(items.length > 0 || filtered) && (
        <FilterBar action="/courses" clearHref="/courses">
          <FilterSelect name="pillar" label={l.pillar} value={sp.pillar} options={pillars.map((p) => ({ value: p.id, label: p.name }))} />
          <FilterSelect name="level" label={l.level} value={sp.level} options={Object.entries(l.levels).map(([value, label]) => ({ value, label }))} />
        </FilterBar>
      )}
      {mine.length > 0 && (
        <section aria-labelledby="courses-mine" className="mb-12">
          <h2 id="courses-mine" className="display mb-5 text-2xl">
            {l.yours}
          </h2>
          <Grid>
            {mine.map((c) => (
              <CourseItem key={c.id} c={c} pillars={pillars} />
            ))}
          </Grid>
        </section>
      )}
      {items.length ? (
        rest.length > 0 && (
          <Grid>
            {rest.map((c) => (
              <CourseItem key={c.id} c={c} pillars={pillars} />
            ))}
          </Grid>
        )
      ) : filtered ? (
        <Empty icon="graduation" title={l.none} />
      ) : (
        <NotifyCard body={l.emptySoon} topic="courses" />
      )}
      <section aria-labelledby="courses-how" className="mt-14">
        <h2 id="courses-how" className="display mb-5 text-2xl">
          {l.howTitle}
        </h2>
        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {l.steps.map((s, i) => (
            <li key={s} className="flex items-start gap-3 rounded-3xl border border-forest-100/70 bg-white p-5">
              <span className="display inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-forest-500 text-white" aria-hidden="true">
                {i + 1}
              </span>
              <span className="pt-1.5 font-semibold text-forest-900">{s}</span>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
