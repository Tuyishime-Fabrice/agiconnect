import Link from 'next/link';
import type { Metadata } from 'next';
import { t } from '@/i18n';
import { og } from '@/lib/og';
import { apiOrNull } from '@/lib/server-api';
import { date } from '@/lib/format';
import { PageHero } from '@/components/page-hero';
import { Icon } from '@/components/icons';
import { Tabs, btn } from '@/components/ui';

const s = t.community.search;
const KINDS = ['opportunities', 'events', 'library', 'articles', 'stories'] as const;
type Kind = (typeof KINDS)[number];
const ICON: Record<Kind, string> = { opportunities: 'briefcase', events: 'calendar', library: 'book', articles: 'flag', stories: 'heart' };
const BROWSE: Record<Kind, string> = { opportunities: '/opportunities', events: '/events', library: '/library', articles: '/news', stories: '/stories' };

interface Hit {
  kind: Kind;
  title: string;
  summary: string | null;
  href: string;
  meta: string | null;
  date: string | null;
}
interface Result {
  q: string;
  kind: Kind | null;
  total: number;
  counts: Record<Kind, number>;
  groups: Record<Kind, Hit[]>;
}

export const metadata: Metadata = {
  title: s.metaTitle,
  description: s.metaDescription,
  openGraph: og(s.metaTitle, s.metaDescription, '/search'),
  robots: { index: false, follow: true },
};

/** The short fact on a result line, in the visitor's words. */
function meta(h: Hit) {
  if (h.kind === 'opportunities') return [h.meta, h.date ? s.deadline(date(h.date)) : null].filter(Boolean).join(' · ');
  if (h.kind === 'events') return [t.labels.eventType[h.meta ?? ''] ?? null, h.date ? date(h.date) : null].filter(Boolean).join(' · ');
  if (h.kind === 'library') return t.labels.resourceType[h.meta ?? ''] ?? h.meta;
  if (h.kind === 'stories') return t.community.stories.outcomes[h.meta ?? ''] ?? null;
  return [h.meta, h.date ? date(h.date) : null].filter(Boolean).join(' · ');
}

function HitList({ hits }: { hits: Hit[] }) {
  return (
    <ul className="divide-y divide-forest-100/70 overflow-hidden rounded-3xl border border-forest-100/70 bg-white">
      {hits.map((h) => (
        <li key={h.href} className="relative p-5 hover:bg-paper">
          <Link href={h.href} className="font-bold text-forest-500 after:absolute after:inset-0 after:content-['']">
            {h.title}
          </Link>
          {meta(h) && <p className="mt-0.5 text-sm font-semibold text-sage-600">{meta(h)}</p>}
          {h.summary && <p className="mt-1 line-clamp-2 text-sm text-sage-700">{h.summary}</p>}
        </li>
      ))}
    </ul>
  );
}

export default async function Search({ searchParams }: { searchParams: Promise<{ q?: string; kind?: string }> }) {
  const sp = await searchParams;
  const q = (sp.q ?? '').trim().slice(0, 80);
  const kind = KINDS.includes(sp.kind as Kind) ? (sp.kind as Kind) : null;
  const tooShort = q.length > 0 && q.length < 2;
  const r = q.length >= 2 ? await apiOrNull<Result>(`/search?${new URLSearchParams({ q, ...(kind ? { kind } : {}) })}`) : null;
  const href = (k: Kind | null) => `/search?${new URLSearchParams({ q, ...(k ? { kind: k } : {}) })}`;
  return (
    <>
      <PageHero eyebrow={s.eyebrow} title={s.title} highlight={s.highlight} intro={s.intro} size="sm" />
      <form action="/search" method="get" role="search" className="mb-8 flex flex-col gap-3 rounded-3xl border border-forest-100/70 bg-white p-4 sm:flex-row sm:items-end">
        <label className="block flex-1 text-sm font-semibold">
          {s.label}
          <input type="search" name="q" defaultValue={q} placeholder={s.placeholder} minLength={2} maxLength={80} required autoFocus={!q} className="mt-1 block min-h-12 w-full rounded-full border border-forest-200 px-4 text-base font-normal" />
        </label>
        {kind && <input type="hidden" name="kind" value={kind} />}
        <button type="submit" className={btn('primary', '!min-h-12')}>
          <Icon name="search" size={18} />
          {s.submit}
        </button>
      </form>

      {tooShort && <p className="mb-8 font-semibold text-sage-700">{s.tooShort}</p>}

      {r && (
        <>
          <p className="mb-4 font-semibold text-forest-900" role="status">
            {r.total ? s.resultsFor(r.q, r.total) : s.none(r.q)}
          </p>
          {r.total > 0 && (
            <Tabs
              current={href(kind)}
              items={[{ href: href(null), label: s.all }, ...KINDS.filter((k) => r.counts[k] > 0 || k === kind).map((k) => ({ href: href(k), label: `${s.kinds[k]} (${r.counts[k]})` }))]}
            />
          )}
          <div className="grid gap-10">
            {KINDS.filter((k) => r.groups[k].length > 0).map((k) => (
              <section key={k} aria-labelledby={`search-${k}`}>
                <h2 id={`search-${k}`} className="display mb-3 flex items-center gap-2 text-xl">
                  <Icon name={ICON[k]} size={20} className="text-green-600" />
                  {s.kinds[k]}
                  <span className="text-sm font-semibold text-sage-600">{s.count(r.counts[k])}</span>
                </h2>
                <HitList hits={r.groups[k]} />
                {!kind && r.counts[k] > r.groups[k].length && (
                  <Link href={href(k)} className="mt-3 inline-flex min-h-11 items-center gap-1 text-sm font-bold">
                    {s.seeAll(r.counts[k], s.kinds[k])}
                    <Icon name="chevron" size={16} />
                  </Link>
                )}
              </section>
            ))}
          </div>
          {r.total === 0 && <p className="mb-6 text-sage-700">{s.noneHint}</p>}
        </>
      )}

      {(!r || r.total === 0) && (
        <nav aria-label={s.browse} className="mt-4">
          <ul className="flex flex-wrap gap-2">
            {KINDS.map((k) => (
              <li key={k}>
                <Link href={BROWSE[k]} className={btn('secondary', '!min-h-11')}>
                  <Icon name={ICON[k]} size={16} />
                  {s.kinds[k]}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
      <p className="mt-10 flex items-start gap-2 text-sm text-sage-600">
        <Icon name="info" size={16} className="mt-0.5 shrink-0" />
        {s.courses}
      </p>
    </>
  );
}
