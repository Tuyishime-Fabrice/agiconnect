import Link from 'next/link';
import { t } from '@/i18n';
import { Icon } from '@/components/icons';
import { PillarChip } from '@/components/ui';
import type { Pillar } from '@/lib/types';

export interface StoryView {
  id: string;
  slug: string;
  name: string;
  role: string | null;
  outcome: string;
  quote: string;
  body: string;
  pillarIds: string[];
  publishedAt: string | null;
  photoUrl: string | null;
}

/** The member's photo in the arch shape used across the site, or a quiet icon when there is none. */
/** In low-data mode no photo is loaded. */
export function StoryArch({ s, className = 'h-28 w-20', lite }: { s: StoryView; className?: string; lite?: boolean }) {
  return (
    <div className={`arch relative flex shrink-0 items-end justify-center overflow-hidden bg-terracotta-500 ${className}`}>
      {s.photoUrl && !lite ? (
        <img src={s.photoUrl} alt="" width={160} height={224} loading="lazy" decoding="async" className="h-full w-full object-cover object-top" />
      ) : (
        <Icon name="user" size={40} className="mb-4 text-forest-900/80" />
      )}
    </div>
  );
}

/** A story card: photo, name, role, field, what happened and the member's own words. Links to the full story. */
export function StoryCard({ s, pillars, lite }: { s: StoryView; pillars: Pillar[]; lite?: boolean }) {
  const st = t.community.stories;
  const pillar = pillars.find((p) => s.pillarIds.includes(p.id));
  return (
    <li className="relative flex h-full flex-col rounded-[1.5rem] bg-white p-5 text-forest-900 shadow-[0_12px_32px_-26px_rgba(15,46,37,0.4)]">
      <div className="flex items-end gap-4">
        <StoryArch s={s} lite={lite} />
        <div className="min-w-0 pb-1">
          <span className="mb-2 inline-flex rounded-full bg-green-50 px-2 py-0.5 text-[11px] font-bold text-green-700">{st.outcomes[s.outcome] ?? s.outcome}</span>
          <p className="font-display font-bold leading-snug">{s.name}</p>
          {s.role && <p className="text-sm text-sage-600">{s.role}</p>}
        </div>
      </div>
      {pillar && (
        <span className="mt-4">
          <PillarChip pillar={pillar} />
        </span>
      )}
      <blockquote className="mt-3 text-sm leading-relaxed text-sage-700">{s.quote}</blockquote>
      {s.body && (
        <Link href={`/stories/${s.slug}`} aria-label={st.readLabel(s.name)} className="mt-auto inline-flex min-h-11 items-center gap-1 pt-2 text-sm font-bold after:absolute after:inset-0 after:rounded-[1.5rem] after:content-['']">
          {st.read}
          <Icon name="chevron" size={16} />
        </Link>
      )}
    </li>
  );
}
