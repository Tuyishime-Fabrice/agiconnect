import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { api, getMe, getPillars } from '@/lib/server-api';
import { HeroStory } from '@/components/home/hero-story';
import { ClosingSection, EventsSection, Marquee, PartnersSection, PillarsSection, TrustSection, type OpenOpportunity, type PartnerItem, type UpcomingEvent } from '@/components/home/sections';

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
  const [data, pillars, partners] = await Promise.all([api<Landing>('/landing'), getPillars(), api<PartnerItem[]>('/partners')]);
  return (
    <div data-fullbleed className="bg-ink">
      <HeroStory
        lowData={lowData}
        facts={{ members: data.counts.members, opportunities: data.counts.opportunities, events: data.counts.events, pillars: pillars.length }}
      />
      <div className="dark-section glow pt-4" style={{ ['--glow-y' as string]: '30%' }}>
        <PillarsSection pillars={pillars} lowData={lowData} />
        <Marquee />
        <EventsSection events={data.upcoming} />
        <TrustSection open={data.open ?? []} />
        <PartnersSection partners={partners} />
        <ClosingSection lowData={lowData} />
      </div>
    </div>
  );
}
