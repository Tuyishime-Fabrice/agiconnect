import Link from 'next/link';
import { t } from '@/i18n';
import { api, requireMember } from '@/lib/server-api';
import { Badge, Card, Empty, LinkButton, PageHeader } from '@/components/ui';
import { date } from '@/lib/format';

export const metadata = { title: 'My Circles' };

export default async function MyCircles() {
  await requireMember('/me/circles');
  const list = await api<{ id: string; status: string; circle: { id: string; slug: string; title: string; status: string; startsOn: string | null; endsOn: string | null } }[]>('/me/circles');
  const s = t.member.circles;
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title={s.title} />
      {list.length ? (
        <ul className="space-y-3">
          {list.map((m) => (
            <Card as="li" key={m.id}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Link href={`/circles/${m.circle.slug}`} className="font-bold">
                  {m.circle.title}
                </Link>
                <Badge tone={m.status === 'completed' || m.status === 'active' ? 'green' : 'neutral'}>{t.labels.circleStatus[m.status] ?? m.status}</Badge>
              </div>
              <p className="text-sm text-slate-600">{m.circle.startsOn && date(m.circle.startsOn)}</p>
            </Card>
          ))}
        </ul>
      ) : (
        <Empty icon="circle" title={s.empty} action={<LinkButton href="/circles">{s.browse}</LinkButton>} />
      )}
    </div>
  );
}
