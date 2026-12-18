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
    <div className="grid gap-8 pt-2 lg:grid-cols-[1fr_360px]">
      <div>
        <Link href="/circles" className="mb-5 inline-flex items-center gap-1 text-sm font-bold no-underline">
          {t.pub.heroes.circles.eyebrow}
        </Link>
        <PageHeader title={c.title} intro={c.topic} />
        <div className="whitespace-pre-line rounded-[2rem] border border-forest-100/70 bg-white p-6 text-[1.0625rem] leading-relaxed sm:p-8">{c.description}</div>
        {c.lead && (
          <p className="mt-4">
            <span className="font-semibold">{c.lead.name}</span>
            {c.lead.headline ? `, ${c.lead.headline}` : ''}
          </p>
        )}
        {c.sessions.length > 0 && (
          <ol className="mt-8 space-y-3">
            {c.sessions.map((x, n) => (
              <li key={x.id} className="flex items-center gap-4 rounded-3xl border border-forest-100/70 bg-white p-4">
                <span className="display inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-terracotta-500 text-forest-900" aria-hidden="true">
                  {n + 1}
                </span>
                <div>
                <Link href={`/events/${x.slug}`} className="font-semibold">
                  {x.title}
                </Link>
                <p className="text-sm text-sage-500">{dateTime(x.startsAt)}</p>
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <Card className="border-t-[6px] border-t-terracotta-500">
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
