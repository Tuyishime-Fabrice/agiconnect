import type { Metadata } from 'next';
import Link from 'next/link';
import { api, getMe, getPillars } from '@/lib/server-api';
import { Icon } from '@/components/icons';
import { LearnCourseCard, LearnPage, lbtn } from '@/components/learn/learn-ui';
import { lp, mainUrl } from '@/lib/learn-urls';
import type { LearnCard } from '@/lib/types';
import { lms } from '@/i18n/en/lms';

const C = lms.catalogue;
const KEYS = ['q', 'pillar', 'level', 'price', 'length'] as const;

export const metadata: Metadata = { title: C.title, description: lms.metaDescription };

function Choice({ name, label, value, options }: { name: string; label: string; value?: string; options: { value: string; label: string }[] }) {
  return (
    <label className="block text-sm font-semibold text-forest-500">
      {label}
      <select name={name} defaultValue={value ?? ''} className="mt-1 block min-h-11 w-full rounded-xl border border-forest-200 bg-white px-3 font-normal">
        <option value="">{C.any}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

/** Course catalogue: search and filters in a plain GET form (works without JavaScript, shareable addresses). */
export default async function Catalogue({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const qs = new URLSearchParams();
  for (const k of KEYS) if (sp[k]?.trim()) qs.set(k, sp[k]!.trim());
  const [items, pillars, me] = await Promise.all([api<LearnCard[]>(`/learn/courses?${qs}`).catch(() => [] as LearnCard[]), getPillars(), getMe()]);
  const filtered = qs.size > 0;
  const activeFilters = ['pillar', 'level', 'price', 'length'].filter((k) => qs.has(k)).length;
  return (
    <LearnPage>
      <header className="max-w-3xl">
        <h1 className="font-display text-[1.75rem] font-extrabold leading-tight tracking-tight sm:text-4xl">{C.title}</h1>
        <p className="mt-2 text-[1.0625rem] text-sage-700">{C.intro}</p>
      </header>

      <form action={lp('/')} method="get" role="search" className="mt-6 rounded-2xl border border-forest-100 bg-white p-3 sm:p-4">
        <div className="flex gap-2">
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">{C.search}</span>
            <Icon name="search" size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sage-600" />
            <input type="search" name="q" defaultValue={sp.q ?? ''} placeholder={C.searchPlaceholder} className="block min-h-11 w-full rounded-xl border border-forest-200 bg-white pl-10 pr-3" />
          </label>
          <button type="submit" className={lbtn('primary', 'shrink-0')}>
            <span className="sm:hidden">
              <Icon name="search" size={18} />
              <span className="sr-only">{C.show}</span>
            </span>
            <span className="hidden sm:inline">{C.show}</span>
          </button>
        </div>
        <details className="group mt-2 sm:mt-3" open={activeFilters > 0 || undefined}>
          <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-1.5 rounded-lg px-1 text-sm font-bold text-green-700 [&::-webkit-details-marker]:hidden">
            <Icon name="list" size={16} />
            {C.filters}
            {activeFilters > 0 && <span className="rounded-full bg-green-500 px-1.5 text-xs text-white">{activeFilters}</span>}
            <Icon name="chevron" size={14} className="rotate-90 transition-transform group-open:-rotate-90" />
          </summary>
          <div className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Choice name="pillar" label={C.pillar} value={sp.pillar} options={pillars.map((p) => ({ value: p.id, label: p.name }))} />
            <Choice name="level" label={C.level} value={sp.level} options={Object.entries(lms.levels).map(([value, label]) => ({ value, label }))} />
            <Choice name="price" label={C.price} value={sp.price} options={C.priceOpts} />
            <Choice name="length" label={C.length} value={sp.length} options={C.lengthOpts} />
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="submit" className={lbtn('primary')}>
              {C.show}
            </button>
            {filtered && (
              <Link href={lp('/')} className={lbtn('quiet')}>
                {C.clear}
              </Link>
            )}
          </div>
        </details>
      </form>

      <section aria-labelledby="results" className="mt-8">
        <h2 id="results" className="text-sm font-semibold text-sage-700" aria-live="polite">
          {C.count(items.length)}
        </h2>
        {items.length > 0 ? (
          <ul className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((c) => (
              <LearnCourseCard key={c.id} c={c} />
            ))}
          </ul>
        ) : filtered ? (
          <div className="mt-3 rounded-2xl border border-dashed border-forest-200 bg-white px-5 py-10 text-center">
            <Icon name="search" size={28} className="mx-auto text-sage-500" />
            <p className="mt-3 font-bold">{C.noneTitle}</p>
            <p className="mt-1 text-sm text-sage-700">{C.noneBody}</p>
            <Link href={lp('/')} className={lbtn('secondary', 'mt-4')}>
              {C.clear}
            </Link>
          </div>
        ) : (
          <div className="mt-3 rounded-2xl border border-dashed border-forest-200 bg-white px-5 py-10 text-center">
            <Icon name="book" size={28} className="mx-auto text-green-600" />
            <p className="mt-3 font-bold">{C.emptyTitle}</p>
            <p className="mx-auto mt-1 max-w-md text-sm text-sage-700">{C.emptyBody}</p>
            {!me && (
              <a href={mainUrl('/join?next=/learn')} className={lbtn('primary', 'mt-4')}>
                {lms.nav.join}
              </a>
            )}
          </div>
        )}
      </section>
    </LearnPage>
  );
}
