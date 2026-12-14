import Link from 'next/link';
import { t } from '@/i18n';
import { api, requireMember } from '@/lib/server-api';
import { Badge, Card, Empty, LinkButton, PageHeader, Section } from '@/components/ui';
import { dateTime } from '@/lib/format';

export const metadata = { title: 'My events' };

interface Reg {
  id: string;
  status: string;
  event: { id: string; slug: string; title: string; startsAt: string; endsAt: string; type: string; venue: string | null };
}

export default async function MyEvents() {
  await requireMember('/me/events');
  const list = await api<Reg[]>('/me/events');
  const s = t.member.events;
  const now = Date.now();
  const upcoming = list.filter((r) => new Date(r.event.endsAt).getTime() >= now && r.status !== 'cancelled');
  const past = list.filter((r) => new Date(r.event.endsAt).getTime() < now);
  const item = (r: Reg) => (
    <Card as="li" key={r.id}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link href={`/events/${r.event.slug}`} className="font-bold">
          {r.event.title}
        </Link>
        <Badge tone={r.status === 'attended' || r.status === 'registered' ? 'green' : 'neutral'}>{t.labels.regStatus[r.status] ?? r.status}</Badge>
      </div>
      <p className="text-sm text-slate-600">
        {dateTime(r.event.startsAt)}
        {r.event.venue ? ` · ${r.event.venue}` : ''}
      </p>
    </Card>
  );
  if (!list.length)
    return (
      <div className="mx-auto max-w-2xl">
        <PageHeader title={s.title} />
        <Empty icon="calendar" title={s.empty} action={<LinkButton href="/events">{s.browse}</LinkButton>} />
      </div>
    );
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title={s.title} />
      <Section title={s.upcoming}>{upcoming.length ? <ul className="space-y-3">{upcoming.map(item)}</ul> : <p className="text-sm text-slate-500">{t.common.none}</p>}</Section>
      {past.length > 0 && (
        <Section title={s.past}>
          <ul className="space-y-3">{past.map(item)}</ul>
        </Section>
      )}
    </div>
  );
}
