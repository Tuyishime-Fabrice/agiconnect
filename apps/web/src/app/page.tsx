import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { api, getMe, getPillars } from '@/lib/server-api';
import { HeroStory } from '@/components/home/hero-story';
import { HomeFaq, NewsletterSection, NumbersSection, type FaqEntry, type Numbers } from '@/components/site-content';
import { ClosingSection, CommunitySection, EventsSection, Marquee, PartnersSection, PillarsSection, PlansSection, TrustSection, type OpenOpportunity, type PartnerItem, type PlanTier, type UpcomingEvent } from '@/components/home/sections';

interface Landing {
  counts: { members: number; opportunities: number; events: number; circles: number };
  upcoming: UpcomingEvent[];
  open: OpenOpportunity[];
}

export default async function Landing() {
  const me = await getMe();
  if (me?.onboarded) redirect('/home');
  const jar = await cookies();
  const pref = jar.get('agi_lowdata')?.value;
  const lowData = pref ? pref === '1' : !!me?.lowDataMode;
  const [data, pillars, partners, tiers, faq, numbers] = await Promise.all([
    api<Landing>('/landing'),
    getPillars(),
    api<PartnerItem[]>('/partners'),
    api<PlanTier[]>('/tiers'),
    // Admin-managed extras: if they fail, the page still renders without them.
    api<FaqEntry[]>('/faq?placement=home').catch(() => []),
    api<Numbers>('/numbers').catch(() => ({ visible: false })),
  ]);
  // The public demo (DEMO_MODE) may show clearly marked placeholder content; production never does.
  const demo = process.env.DEMO_MODE === 'true';
  return (
    <div data-fullbleed className="bg-ink">
      <HeroStory
        lowData={lowData}
        facts={{ members: data.counts.members, opportunities: data.counts.opportunities, events: data.counts.events, pillars: pillars.length }}
      />
      <div className="dark-section glow pt-4" style={{ ['--glow-y' as string]: '30%' }}>
        <PillarsSection pillars={pillars} lowData={lowData} />
        <Marquee />
        <CommunitySection pillars={pillars} demo={demo} />
        <EventsSection events={data.upcoming} />
        <TrustSection open={data.open ?? []} />
        <NumbersSection numbers={numbers} />
        <PartnersSection partners={partners} />
        <NewsletterSection />
        <HomeFaq items={faq} />
        <PlansSection tiers={tiers} />
        <ClosingSection lowData={lowData} />
      </div>
    </div>
  );
}
