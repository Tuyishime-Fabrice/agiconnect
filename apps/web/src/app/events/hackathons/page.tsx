import type { Metadata } from 'next';
import { t } from '@/i18n';
import { og } from '@/lib/og';
import { api } from '@/lib/server-api';
import { PageHero } from '@/components/page-hero';
import { Grid } from '@/components/cards';
import { EventTabs, NotifyCard } from '@/components/listings';
import { HackathonItem } from '@/components/hackathons';
import type { EventCard, Paged } from '@/lib/types';

const h = t.community.hackathons;

export const metadata: Metadata = {
  title: h.metaTitle,
  description: h.metaDescription,
  openGraph: og(h.metaTitle, h.metaDescription, '/events/hackathons'),
};

export default async function Hackathons() {
  const [upcoming, past] = await Promise.all([api<Paged<EventCard>>('/events?type=hackathon&when=upcoming'), api<Paged<EventCard>>('/events?type=hackathon&when=past')]);
  return (
    <>
      <PageHero eyebrow={h.eyebrow} title={h.title} highlight={h.highlight} intro={h.intro} size="sm" />
      <EventTabs current="/events/hackathons" />
      <section aria-labelledby="hackathons-upcoming" className="mb-14">
        <h2 id="hackathons-upcoming" className="display mb-5 text-2xl">
          {h.upcoming}
        </h2>
        {upcoming.items.length ? (
          <Grid>
            {upcoming.items.map((e) => (
              <HackathonItem key={e.id} e={e} />
            ))}
          </Grid>
        ) : (
          <NotifyCard body={h.emptySoon} topic="hackathons" />
        )}
      </section>
      <section aria-labelledby="hackathons-how" className="mb-14">
        <h2 id="hackathons-how" className="display mb-5 text-2xl">
          {h.howItWorks}
        </h2>
        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {h.steps.map((s, i) => (
            <li key={s} className="flex items-start gap-3 rounded-3xl border border-forest-100/70 bg-white p-5">
              <span className="display inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-forest-500 text-white" aria-hidden="true">
                {i + 1}
              </span>
              <span className="pt-1.5 font-semibold text-forest-900">{s}</span>
            </li>
          ))}
        </ol>
      </section>
      {past.items.length > 0 && (
        <section aria-labelledby="hackathons-past">
          <h2 id="hackathons-past" className="display text-2xl">
            {h.past}
          </h2>
          <p className="mb-5 mt-2 max-w-2xl text-sage-700">{h.pastIntro}</p>
          <Grid>
            {past.items.map((e) => (
              <HackathonItem key={e.id} e={e} past />
            ))}
          </Grid>
        </section>
      )}
    </>
  );
}
