import { Prose } from '@/components/prose';
import { api, apiPage } from '@/lib/server-api';
import Link from 'next/link';
import { DisplayHeading } from '@/components/brand';
import { Icon } from '@/components/icons';
import { TeamSection, split, type TeamEntry } from '@/components/site-content';
import type { PartnerItem } from '@/components/home/sections';
import { PageHero } from '@/components/page-hero';
import { Asterisk } from '@/components/brand';
import { t } from '@/i18n';

export const metadata = { title: 'About' };

export default async function About() {
  const [page, team, partners] = await Promise.all([
    apiPage<{ title: string; body: string }>('/pages/about'),
    api<TeamEntry[]>('/team').catch(() => []),
    api<PartnerItem[]>('/partners').catch(() => []),
  ]);
  // Only organisations that agreed to show their logo, and only those with a logo uploaded.
  const logos = partners.filter((p) => p.logoUrl);
  const ps = t.site.partners;
  const words = t.pub.home.marquee;
  return (
    <>
      <PageHero
        eyebrow={t.pub.heroes.about.eyebrow}
        title={page.title}
        highlight="AGI Community"
        intro={t.common.tagline}
        asideOnPhones={false}
        aside={
          <ul className="space-y-3">
            {words.map((w, n) => (
              <li key={w} className={`display flex items-center gap-4 rounded-full px-6 py-5 text-lg ${n === 1 ? 'bg-terracotta-500 text-forest-900 lg:ml-10' : 'glass text-white'} ${n === 2 ? 'lg:ml-20' : ''}`}>
                <Asterisk className={`size-6 shrink-0 ${n === 1 ? 'text-forest-900' : 'text-terracotta-500'}`} />
                {w}
              </li>
            ))}
          </ul>
        }
      />
      <div className="max-w-3xl rounded-[2rem] border border-forest-100/70 bg-white p-6 sm:p-12">
        <Prose html={page.body} />
      </div>
      <TeamSection members={team} />
      <section className="mt-16" aria-labelledby="about-partners-title">
        <p className="eyebrow text-green-700">{ps.eyebrow}</p>
        <DisplayHeading id="about-partners-title" {...split(ps.title, ps.highlight)} className="mt-2 text-3xl sm:text-4xl" />
        {logos.length ? (
          <ul className="mt-8 flex flex-wrap items-center gap-3" data-stagger>
            {logos.map((p) => (
              <li key={p.slug} className="flex min-h-20 items-center rounded-3xl border border-forest-100/70 bg-white px-6 py-4">
                {p.website ? (
                  <a href={p.website} rel="noopener" className="block">
                    <img src={p.logoUrl!} alt={p.name} className="keep h-10 w-auto max-w-[10rem] object-contain" loading="lazy" decoding="async" />
                  </a>
                ) : (
                  <img src={p.logoUrl!} alt={p.name} className="keep h-10 w-auto max-w-[10rem] object-contain" loading="lazy" decoding="async" />
                )}
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-6 flex max-w-2xl flex-col gap-4 rounded-[2rem] border border-dashed border-forest-200 bg-white p-6 sm:flex-row sm:items-center">
            <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-full bg-terracotta-100 text-terracotta-700" aria-hidden="true">
              <Icon name="users" size={24} />
            </span>
            <div className="flex-1">
              <p className="font-bold text-forest-500">{ps.soonTitle}</p>
              <p className="mt-1 text-sm text-sage-600">{ps.soonBody}</p>
            </div>
            <Link href="/contact?topic=partnership" className="btn-pill btn-outline-forest shrink-0 text-sm">
              {ps.soonAction}
            </Link>
          </div>
        )}
      </section>
    </>
  );
}
