import type { Metadata } from 'next';
import { t } from '@/i18n';
import { og } from '@/lib/og';
import { api } from '@/lib/server-api';
import { PageHero } from '@/components/page-hero';
import { Grid } from '@/components/cards';
import { EventTabs, NotifyCard } from '@/components/listings';
import { PastWebinarItem, WebinarItem } from '@/components/webinars';
import type { EventCard, Paged } from '@/lib/types';

const w = t.listings.webinars;

export const metadata: Metadata = {
  title: w.metaTitle,
  description: w.metaDescription,
  openGraph: og(w.metaTitle, w.metaDescription, '/events/webinars'),
};

export default async function Webinars() {
  const [upcoming, past] = await Promise.all([api<Paged<EventCard>>('/events?type=webinar&when=upcoming'), api<Paged<EventCard>>('/events?type=webinar&when=past')]);
  return (
    <>
      <PageHero eyebrow={w.eyebrow} title={w.title} highlight={w.highlight} intro={w.intro} size="sm" />
      <EventTabs current="/events/webinars" />
      <section aria-labelledby="webinars-upcoming" className="mb-14">
        <h2 id="webinars-upcoming" className="display mb-5 text-2xl">
          {w.upcoming}
        </h2>
        {upcoming.items.length ? (
          <Grid>
            {upcoming.items.map((e) => (
              <WebinarItem key={e.id} e={e} />
            ))}
          </Grid>
        ) : (
          <NotifyCard body={w.emptySoon} topic="webinars" />
        )}
      </section>
      {past.items.length > 0 && (
        <section aria-labelledby="webinars-past">
          <h2 id="webinars-past" className="display text-2xl">
            {w.past}
          </h2>
          <p className="mb-5 mt-2 max-w-2xl text-sage-700">{w.pastIntro}</p>
          <Grid>
            {past.items.map((e) => (
              <PastWebinarItem key={e.id} e={e} />
            ))}
          </Grid>
        </section>
      )}
    </>
  );
}
