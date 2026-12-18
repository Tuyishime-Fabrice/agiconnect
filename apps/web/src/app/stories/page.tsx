import type { Metadata } from 'next';
import { t } from '@/i18n';
import { og } from '@/lib/og';
import { api, getMe, getPillars, getLowData } from '@/lib/server-api';
import { PageHero } from '@/components/page-hero';
import { LinkButton, Tabs } from '@/components/ui';
import { StoryCard, type StoryView } from '@/components/stories';

const st = t.community.stories;

export const metadata: Metadata = {
  title: st.metaTitle,
  description: st.metaDescription,
  openGraph: og(st.metaTitle, st.metaDescription, '/stories'),
};

export default async function Stories({ searchParams }: { searchParams: Promise<{ outcome?: string }> }) {
  const { outcome } = await searchParams;
  const valid = outcome && outcome in st.outcomes ? outcome : undefined;
  const [stories, pillars, me, lite] = await Promise.all([api<StoryView[]>(`/stories${valid ? `?outcome=${valid}` : ''}`), getPillars(), getMe(), getLowData()]);
  const anyAtAll = valid ? true : stories.length > 0;
  return (
    <>
      <PageHero eyebrow={st.eyebrow} title={st.title} highlight={st.highlight} intro={st.intro} size="sm" />
      {anyAtAll && (
        <Tabs
          current={valid ? `/stories?outcome=${valid}` : '/stories'}
          items={[{ href: '/stories', label: st.all }, ...Object.entries(st.outcomes).map(([k, label]) => ({ href: `/stories?outcome=${k}`, label }))]}
        />
      )}
      {stories.length ? (
        <ul className="mb-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {stories.map((s) => (
            <StoryCard key={s.id} s={s} pillars={pillars} lite={lite} />
          ))}
        </ul>
      ) : (
        <div className="mb-14 rounded-[2rem] border border-dashed border-forest-200 bg-white p-8 text-center">
          <h2 className="display text-xl">{st.emptyTitle}</h2>
          <p className="mx-auto mt-2 max-w-xl text-sage-700">{st.emptyBody}</p>
        </div>
      )}
      <section aria-labelledby="stories-share" className="dark-section mb-6 grid gap-4 rounded-[2rem] p-6 text-white sm:p-10 md:grid-cols-[1fr_auto] md:items-center">
        <div>
          <h2 id="stories-share" className="display text-2xl text-white">
            {st.shareTitle}
          </h2>
          <p className="mt-2 max-w-2xl text-white/85">{st.shareBody}</p>
        </div>
        <LinkButton href={me ? '/me/stories' : '/join'} variant="accent">
          {me ? st.shareCta : st.joinCta}
        </LinkButton>
      </section>
    </>
  );
}
