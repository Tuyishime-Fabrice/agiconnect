import Link from 'next/link';
import type { Metadata } from 'next';
import { t } from '@/i18n';
import { og } from '@/lib/og';
import { apiOrNull, getMe, getPillars } from '@/lib/server-api';
import { PageHero } from '@/components/page-hero';
import { Avatar } from '@/components/avatar';
import { Badge, Card, LinkButton, btn } from '@/components/ui';
import { FilterBar, FilterSelect } from '@/components/filters';
import { Icon } from '@/components/icons';
import type { Person } from '@/lib/types';

const m = t.community.mentorship;

export const metadata: Metadata = {
  title: m.metaTitle,
  description: m.metaDescription,
  openGraph: og(m.metaTitle, m.metaDescription, '/mentorship'),
};

type Mentor = Person & { mentorTopics: string[]; spacesLeft: number; requested: boolean };

export default async function Mentorship({ searchParams }: { searchParams: Promise<{ q?: string; pillar?: string }> }) {
  const sp = await searchParams;
  const [me, pillars] = await Promise.all([getMe(), getPillars()]);
  const qs = new URLSearchParams(Object.entries(sp).filter(([, v]) => !!v) as [string, string][]).toString();
  const data = me ? await apiOrNull<{ items: Mentor[]; canRequest: boolean }>(`/mentors${qs ? `?${qs}` : ''}`) : null;
  const filtered = !!(sp.q || sp.pillar);
  return (
    <>
      <PageHero eyebrow={m.eyebrow} title={m.title} highlight={m.highlight} intro={m.intro} size="sm" />

      <section aria-labelledby="mentorship-how" className="mb-14">
        <h2 id="mentorship-how" className="display mb-5 text-2xl">
          {m.howTitle}
        </h2>
        <ol className="grid gap-4 md:grid-cols-3">
          {m.steps.map((s, i) => (
            <li key={s.title} className="rounded-[2rem] border border-forest-100/70 bg-white p-6">
              <span className="display mb-3 inline-flex size-10 items-center justify-center rounded-full bg-terracotta-500 text-forest-900" aria-hidden="true">
                {i + 1}
              </span>
              <h3 className="text-lg font-bold">{s.title}</h3>
              <p className="mt-1 text-sm text-sage-700">{s.body}</p>
            </li>
          ))}
        </ol>
        <p className="mt-4 flex items-start gap-2 text-sm text-sage-700">
          <Icon name="info" size={18} className="mt-0.5 shrink-0 text-green-600" />
          {m.noPromise}
        </p>
      </section>

      {!me ? (
        <Card className="mb-14 flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="display text-xl">{m.signInTitle}</h2>
            <p className="mt-1 text-sage-700">{m.signInBody}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <LinkButton href="/login?next=/mentorship" variant="secondary">
              {m.signIn}
            </LinkButton>
            <LinkButton href="/join">{m.join}</LinkButton>
          </div>
        </Card>
      ) : (
        data &&
        (data.items.length > 0 || filtered) && (
          <section aria-labelledby="mentorship-list" className="mb-14">
            <h2 id="mentorship-list" className="display mb-5 text-2xl">
              {m.mentorsTitle}
            </h2>
            <FilterBar action="/mentorship" clearHref="/mentorship">
              <label className="block text-sm font-semibold">
                {m.filterTopic}
                <input type="search" name="q" defaultValue={sp.q ?? ''} maxLength={80} className="mt-1 block min-h-11 w-full rounded-full border border-forest-200 px-3 font-normal" />
              </label>
              <FilterSelect name="pillar" label={t.pub.opps.pillar} value={sp.pillar} options={pillars.map((p) => ({ value: p.id, label: p.name }))} />
            </FilterBar>
            {!data.canRequest && (
              <p className="mb-5 flex flex-wrap items-center gap-3 rounded-3xl bg-terracotta-50 p-4 text-sm font-semibold text-forest-900">
                {m.upgrade}
                <Link href="/membership" className="font-bold">
                  {m.seePlans}
                </Link>
              </p>
            )}
            {data.items.length ? (
              <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {data.items.map((x) => (
                  <Card as="li" key={x.id} className="flex flex-col gap-3">
                    <div className="flex items-center gap-3">
                      <Avatar name={x.name} url={x.photoUrl} size={56} />
                      <div className="min-w-0">
                        <h3 className="font-bold leading-snug">{x.name}</h3>
                        <p className="text-sm text-sage-600">{[x.headline ?? x.jobTitle, x.organisation].filter(Boolean).join(', ')}</p>
                      </div>
                    </div>
                    {x.mentorTopics.length > 0 && (
                      <div>
                        <p className="mb-1 text-xs font-bold uppercase tracking-wide text-sage-600">{m.topics}</p>
                        <p className="flex flex-wrap gap-1">
                          {x.mentorTopics.slice(0, 6).map((tp) => (
                            <Badge key={tp}>{tp}</Badge>
                          ))}
                        </p>
                      </div>
                    )}
                    <p className="text-sm font-semibold text-green-700">{m.spacesLeft(x.spacesLeft)}</p>
                    <div className="mt-auto border-t border-forest-100/70 pt-3">
                      {x.requested ? (
                        <Badge tone="green" icon="check">
                          {m.asked}
                        </Badge>
                      ) : data.canRequest && x.spacesLeft > 0 ? (
                        <Link href={`/people/${x.id}?ask=mentoring#request`} aria-label={m.askLabel(x.name)} className={btn('primary', '!min-h-11')}>
                          {m.ask}
                        </Link>
                      ) : null}
                    </div>
                  </Card>
                ))}
              </ul>
            ) : (
              <p className="rounded-3xl border border-dashed border-forest-200 bg-white p-8 text-center text-sm text-sage-600">{m.none}</p>
            )}
          </section>
        )
      )}

      <section aria-labelledby="mentorship-become" className="dark-section mb-6 grid gap-4 rounded-[2rem] p-6 text-white sm:p-10 md:grid-cols-[1fr_auto] md:items-center">
        <div>
          <h2 id="mentorship-become" className="display text-2xl text-white">
            {m.becomeTitle}
          </h2>
          <p className="mt-2 max-w-2xl text-white/85">{m.becomeBody}</p>
        </div>
        <LinkButton href="/me/profile#mentor" variant="accent">
          {m.becomeCta}
        </LinkButton>
      </section>
    </>
  );
}
