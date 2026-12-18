import Link from 'next/link';
import type { Metadata } from 'next';
import { t } from '@/i18n';
import { og } from '@/lib/og';
import { apiPage, getLowData, getPillars } from '@/lib/server-api';
import { Icon } from '@/components/icons';
import { PillarChips } from '@/components/ui';
import { StoryArch, type StoryView } from '@/components/stories';
import { WhatsAppShare } from '@/components/share';

const st = t.community.stories;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const s = await apiPage<StoryView>(`/stories/${slug}`);
  const title = `${s.name}: ${st.outcomes[s.outcome] ?? s.outcome}`;
  return { title, description: s.quote, openGraph: og(title, s.quote, `/stories/${s.slug}`) };
}

export default async function StoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [s, pillars, lite] = await Promise.all([apiPage<StoryView>(`/stories/${slug}`), getPillars(), getLowData()]);
  return (
    <article className="mx-auto max-w-3xl pt-2">
      <Link href="/stories" className="mb-6 inline-flex items-center gap-1 text-sm font-bold no-underline">
        <Icon name="chevron" size={16} className="rotate-180" />
        {st.back}
      </Link>
      <header className="flex flex-col gap-6 sm:flex-row sm:items-end">
        <StoryArch s={s} lite={lite} className="h-44 w-32" />
        <div>
          <span className="mb-2 inline-flex rounded-full bg-green-50 px-3 py-1 text-xs font-bold text-green-700">{st.outcomes[s.outcome] ?? s.outcome}</span>
          <h1 className="display text-3xl sm:text-4xl">{s.name}</h1>
          {s.role && <p className="mt-1 text-lg text-sage-700">{s.role}</p>}
          <div className="mt-3">
            <PillarChips ids={s.pillarIds} pillars={pillars} />
          </div>
        </div>
      </header>
      <blockquote className="display mt-8 border-l-4 border-terracotta-500 pl-5 text-xl leading-snug text-forest-900 sm:text-2xl">{s.quote}</blockquote>
      {s.body && <div className="mt-8 whitespace-pre-line text-[1.0625rem] leading-relaxed">{s.body}</div>}
      <footer className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-forest-100/70 pt-4 text-sm text-sage-600">
        <span>{st.consentShort}</span>
        <WhatsAppShare path={`/stories/${s.slug}`} title={`${s.name}: ${s.quote}`} />
      </footer>
    </article>
  );
}
