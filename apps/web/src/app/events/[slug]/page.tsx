import { t } from '@/i18n';
import { og } from '@/lib/og';
import { apiPage, getMe, getPillars } from '@/lib/server-api';
import { Alert, Badge, Card, PageHeader, PillarChips } from '@/components/ui';
import { Icon } from '@/components/icons';
import { dateTime, dateTimeRange, dayBlock, hours, rwf, time } from '@/lib/format';
import Link from 'next/link';
import { EventActions } from './actions';
import { ProjectForm } from './hackathon';
import type { EventDetail } from '@/lib/types';
import { LocalTime } from '@/components/local-time';
import { SpeakerAvatar } from '@/components/webinars';
import { WhatsAppShare } from '@/components/share';
import { googleCalendarUrl } from '@/lib/calendar';
import { siteUrl } from '@/lib/site-url';


export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const e = await apiPage<EventDetail>(`/events/${slug}`);
  return { title: e.title, description: e.summary, openGraph: og(e.title, e.summary, `/events/${e.slug}`) };
}

export default async function EventPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [e, pillars, me] = await Promise.all([apiPage<EventDetail>(`/events/${slug}`), getPillars(), getMe()]);
  const s = t.pub.events;
  const past = new Date(e.endsAt).getTime() < Date.now();
  const row = 'grid grid-cols-[20px_1fr] gap-x-3';
  const d = dayBlock(e.startsAt);
  return (
    <div className="grid gap-8 pt-2 lg:grid-cols-[1fr_380px]">
      <div>
        <Link href={e.type === 'hackathon' ? '/events/hackathons' : '/events'} className="mb-5 inline-flex items-center gap-1 text-sm font-bold no-underline">
          <Icon name="chevron" size={16} className="rotate-180" />
          {t.pub.heroes.events.allLabel}
        </Link>
        {e.coverUrl && <img src={e.coverUrl} alt="" className="mb-6 aspect-[2/1] w-full rounded-[2rem] object-cover" loading="lazy" />}
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className="display mr-1 inline-flex items-baseline gap-1 rounded-2xl bg-terracotta-500 px-3 py-1.5 text-forest-900" aria-hidden="true">
            {d.day}
            <span className="text-xs font-bold uppercase">{d.month}</span>
          </span>
          <Badge tone="green">{t.labels.eventType[e.type]}</Badge>
          {e.audience === 'members' && <Badge tone="forest">{s.membersOnly}</Badge>}
          {e.cpdMinutes > 0 && <Badge tone="green">{s.cpd(hours(e.cpdMinutes))}</Badge>}
        </div>
        <PageHeader title={e.title} intro={e.summary} />
        {e.status === 'cancelled' && <Alert tone="error">{s.cancelled}</Alert>}
        <PillarChips ids={e.pillarIds} pillars={pillars} />
        <div className="mt-8 whitespace-pre-line rounded-[2rem] border border-forest-100/70 bg-white p-6 text-[1.0625rem] leading-relaxed sm:p-8">{e.description}</div>
        {e.hackathon && (
          <section className="mt-8 grid gap-4" aria-labelledby="hackathon-facts">
            <h2 id="hackathon-facts" className="sr-only">
              {t.labels.eventType.hackathon}
            </h2>
            <ul className="grid gap-3 sm:grid-cols-3">
              {e.hackathon.teamSizeMax != null && (
                <li className="flex items-center gap-3 rounded-3xl border border-forest-100/70 bg-white p-4 text-sm font-semibold">
                  <Icon name="users" className="shrink-0 text-green-600" />
                  {t.community.hackathons.teamSize(e.hackathon.teamSizeMax)}
                </li>
              )}
              <li className="flex items-center gap-3 rounded-3xl border border-forest-100/70 bg-white p-4 text-sm font-semibold">
                <Icon name="clock" className="shrink-0 text-green-600" />
                {t.community.hackathons.submissionsClose(dateTime(e.hackathon.submissionClosesAt))}
              </li>
              {!e.hackathon.prizes && (
                <li className="flex items-center gap-3 rounded-3xl border border-forest-100/70 bg-white p-4 text-sm font-semibold">
                  <Icon name="award" className="shrink-0 text-green-600" />
                  {t.community.hackathons.prizesLater}
                </li>
              )}
            </ul>
            {e.hackathon.prizes && (
              <div className="rounded-[2rem] border border-terracotta-200 bg-terracotta-50 p-6 sm:p-8">
                <h3 className="display mb-3 flex items-center gap-2 text-xl">
                  <Icon name="award" className="text-terracotta-600" />
                  {t.community.hackathons.prizes}
                </h3>
                <p className="whitespace-pre-line leading-relaxed">{e.hackathon.prizes}</p>
              </div>
            )}
            {e.hackathon.results && (
              <div className="rounded-[2rem] border border-green-100 bg-green-50 p-6 sm:p-8">
                <h3 className="display mb-3 text-xl">{t.community.hackathons.results}</h3>
                <p className="whitespace-pre-line leading-relaxed">{e.hackathon.results}</p>
              </div>
            )}
            {e.hackathon.rules && (
              <details className="group rounded-[2rem] border border-forest-100/70 bg-white p-6">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 font-bold [&::-webkit-details-marker]:hidden">
                  {t.community.hackathons.rules}
                  <Icon name="plus" size={18} className="transition-transform group-open:rotate-45" />
                </summary>
                <p className="mt-3 whitespace-pre-line text-sm leading-relaxed">{e.hackathon.rules}</p>
              </details>
            )}
            {me && !past && e.status === 'published' && (
              <ProjectForm eventId={e.id} startsAt={e.startsAt} h={e.hackathon} registered={!!e.myRegistration && ['registered', 'attended'].includes(e.myRegistration.status)} />
            )}
          </section>
        )}
        {e.speakers.length > 0 && (
          <section className="mt-8">
            <h2 className="display mb-4 text-xl">{s.speakers}</h2>
            <ul className="grid gap-4 sm:grid-cols-2">
              {e.speakers.map((sp) => (
                <Card as="li" key={sp.id}>
                  <div className="mb-3 flex items-center gap-3">
                    <SpeakerAvatar s={sp} size={56} />
                    <p className="min-w-0">
                      <span className="block font-bold">{sp.name}</span>
                      {t.listings.roles[sp.role] && <span className="block text-xs font-bold uppercase tracking-wide text-green-700">{t.listings.roles[sp.role]}</span>}
                    </p>
                  </div>
                  {sp.title && <p className="text-sm text-sage-600">{sp.title}</p>}
                  {sp.bio && <p className="mt-2 text-sm">{sp.bio}</p>}
                </Card>
              ))}
            </ul>
          </section>
        )}
        {e.recap && (
          <section className="mt-8">
            <h2 className="display mb-4 text-xl">{t.listings.event.recap}</h2>
            <div className="whitespace-pre-line rounded-[2rem] border border-green-100 bg-green-50 p-6 leading-relaxed sm:p-8">{e.recap}</div>
          </section>
        )}
      </div>
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <Card className="overflow-hidden !p-0">
          <dl className="dark-section space-y-4 p-6 text-sm text-white/85 [&_svg]:text-terracotta-300">
            <div className={row}>
              <dt className="row-span-2">
                <Icon name="calendar" className="text-green-600" />
                <span className="sr-only">{s.when}</span>
              </dt>
              <dd className="font-semibold">{dateTimeRange(e.startsAt, e.endsAt, s.range)}</dd>
              <dd className="text-white/70">
                {s.kigaliTime}
                <LocalTime at={e.startsAt} className="mt-1 block text-white/85" />
              </dd>
            </div>
            <div className={row}>
              <dt>
                <Icon name="globe" className="text-green-600" />
                <span className="sr-only">{t.listings.event.language}</span>
              </dt>
              <dd>{e.language}</dd>
            </div>
            <div className={row}>
              <dt>
                <Icon name="pin" className="text-green-600" />
                <span className="sr-only">{s.where}</span>
              </dt>
              <dd>{e.venue ?? s.online}</dd>
            </div>
            <div className={row}>
              <dt className="row-span-2">
                <Icon name="receipt" className="text-green-600" />
                <span className="sr-only">{s.price}</span>
              </dt>
              <dd className="tabular display text-lg text-white">{e.priceRwf ? rwf(e.priceRwf) : t.common.free}</dd>
              {e.seatsLeft != null && !past && <dd className="text-white/65">{s.seatsLeft(e.seatsLeft)}</dd>}
            </div>
          </dl>
          <div id="register" className="relative scroll-mt-28 border-t-2 border-dashed border-forest-200 p-6">
            <EventActions e={e} signedIn={!!me} past={past} phone={me?.phone ?? null} googleUrl={googleCalendarUrl(e, `${siteUrl()}/events/${e.slug}`)} />
          </div>
        </Card>
        <WhatsAppShare path={`/events/${e.slug}`} title={e.title} className="mt-3 px-2" />
      </aside>
    </div>
  );
}
