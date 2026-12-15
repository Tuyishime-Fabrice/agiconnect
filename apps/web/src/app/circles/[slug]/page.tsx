import Link from 'next/link';
import { t } from '@/i18n';
import { apiPage, getMe } from '@/lib/server-api';
import { Alert, Badge, Card, PageHeader } from '@/components/ui';
import { date, dateTime } from '@/lib/format';
import { CircleJoin } from './join';

interface CircleDetail {
  id: string;
  slug: string;
  title: string;
  topic: string;
  description: string;
  status: string;
  joinMode: string;
  startsOn: string | null;
  endsOn: string | null;
  schedule: string | null;
  seatsLeft: number;
  whatsappLink: string | null;
  lead: { name: string; headline: string | null } | null;
  sessions: { id: string; slug: string; title: string; startsAt: string }[];
  myStatus: string | null;
}

export default async function Circle({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [c, me] = await Promise.all([apiPage<CircleDetail>(`/circles/${slug}`), getMe()]);
  const s = t.pub.circles;
  const canJoin = !!me?.entitlements.includes('circles.join');
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <div>
        <PageHeader title={c.title} intro={c.topic} />
        <div className="whitespace-pre-line leading-relaxed">{c.description}</div>
        {c.lead && (
          <p className="mt-4">
            <span className="font-semibold">{c.lead.name}</span>
            {c.lead.headline ? `, ${c.lead.headline}` : ''}
          </p>
        )}
        {c.sessions.length > 0 && (
          <ul className="mt-6 divide-y divide-slate-100 rounded-xl border border-slate-100 bg-white">
            {c.sessions.map((x) => (
              <li key={x.id} className="p-3">
                <Link href={`/events/${x.slug}`} className="font-semibold">
                  {x.title}
                </Link>
                <p className="text-sm text-slate-500">{dateTime(x.startsAt)}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
      <aside>
        <Card>
          <dl className="space-y-2 text-sm">
            {c.schedule && (
              <div>
                <dt className="font-semibold">{s.schedule}</dt>
                <dd>{c.schedule}</dd>
              </div>
            )}
            <div>
              <dt className="font-semibold">{s.dates}</dt>
              <dd>
                {date(c.startsOn)} {c.endsOn ? `, ${date(c.endsOn)}` : ''}
              </dd>
            </div>
            <div>
              <dt className="sr-only">{s.places}</dt>
              <dd className="font-semibold">{s.seatsLeft(c.seatsLeft)}</dd>
            </div>
          </dl>
          {c.myStatus && (
            <p className="mt-3">
              <Badge tone="green">{t.labels.circleStatus[c.myStatus] ?? c.myStatus}</Badge>
            </p>
          )}
          {c.whatsappLink && (
            <a href={c.whatsappLink} className="mt-3 block font-semibold" rel="noopener noreferrer">
              WhatsApp
            </a>
          )}
          <div className="mt-4">
            {!me ? (
              <Link href={`/login?next=/circles/${c.slug}`}>{t.common.signIn}</Link>
            ) : !canJoin ? (
              <Alert tone="info">
                {s.membersOnly} <a href="/membership">{t.member.upgrade.cta}</a>
              </Alert>
            ) : (
              <CircleJoin id={c.id} status={c.myStatus} open={c.status === 'open'} application={c.joinMode !== 'open'} />
            )}
          </div>
        </Card>
      </aside>
    </div>
  );
}
