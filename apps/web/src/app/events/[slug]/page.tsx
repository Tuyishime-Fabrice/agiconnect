import { t } from '@/i18n';
import { apiPage, getMe, getPillars } from '@/lib/server-api';
import { Alert, Badge, Card, PageHeader, PillarChips } from '@/components/ui';
import { Icon } from '@/components/icons';
import { dateTime, hours, rwf, time } from '@/lib/format';
import { EventActions } from './actions';
import type { EventDetail } from '@/lib/types';


export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const e = await apiPage<EventDetail>(`/events/${slug}`);
  return { title: e.title, description: e.summary };
}

export default async function EventPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [e, pillars, me] = await Promise.all([apiPage<EventDetail>(`/events/${slug}`), getPillars(), getMe()]);
  const s = t.pub.events;
  const past = new Date(e.endsAt).getTime() < Date.now();
  const row = 'grid grid-cols-[20px_1fr] gap-x-2';
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <div>
        {e.coverUrl && <img src={e.coverUrl} alt="" className="mb-4 aspect-[2/1] w-full rounded-xl object-cover" loading="lazy" />}
        <div className="mb-2 flex flex-wrap gap-2">
          <Badge tone="teal">{t.labels.eventType[e.type]}</Badge>
          {e.audience === 'members' && <Badge tone="navy">{s.membersOnly}</Badge>}
          {e.cpdMinutes > 0 && <Badge tone="green">{s.cpd(hours(e.cpdMinutes))}</Badge>}
        </div>
        <PageHeader title={e.title} intro={e.summary} />
        {e.status === 'cancelled' && <Alert tone="error">{s.cancelled}</Alert>}
        <PillarChips ids={e.pillarIds} pillars={pillars} />
        <div className="mt-6 whitespace-pre-line text-base leading-relaxed">{e.description}</div>
        {e.speakers.length > 0 && (
          <section className="mt-8">
            <h2 className="mb-3 text-xl font-bold">{s.speakers}</h2>
            <ul className="grid gap-3 sm:grid-cols-2">
              {e.speakers.map((sp) => (
                <Card as="li" key={sp.name}>
                  <p className="font-bold">{sp.name}</p>
                  {sp.title && <p className="text-sm text-slate-600">{sp.title}</p>}
                  {sp.bio && <p className="mt-2 text-sm">{sp.bio}</p>}
                </Card>
              ))}
            </ul>
          </section>
        )}
      </div>
      <aside className="lg:sticky lg:top-20 lg:self-start">
        <Card>
          <dl className="space-y-3 text-sm">
            <div className={row}>
              <dt className="row-span-2">
                <Icon name="calendar" className="text-teal-600" />
                <span className="sr-only">{s.when}</span>
              </dt>
              <dd className="font-semibold">{s.range(dateTime(e.startsAt), time(e.endsAt))}</dd>
              <dd className="text-slate-500">{s.kigaliTime}</dd>
            </div>
            <div className={row}>
              <dt>
                <Icon name="pin" className="text-teal-600" />
                <span className="sr-only">{s.where}</span>
              </dt>
              <dd>{e.venue ?? s.online}</dd>
            </div>
            <div className={row}>
              <dt className="row-span-2">
                <Icon name="receipt" className="text-teal-600" />
                <span className="sr-only">{s.price}</span>
              </dt>
              <dd className="tabular font-semibold">{e.priceRwf ? rwf(e.priceRwf) : t.common.free}</dd>
              {e.seatsLeft != null && !past && <dd className="text-slate-500">{s.seatsLeft(e.seatsLeft)}</dd>}
            </div>
          </dl>
          <div className="mt-4">
            <EventActions e={e} signedIn={!!me} past={past} phone={me?.phone ?? null} />
          </div>
        </Card>
      </aside>
    </div>
  );
}
