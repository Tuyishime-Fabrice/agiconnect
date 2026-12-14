import Link from 'next/link';
import { t } from '@/i18n';
import { api, requireMember } from '@/lib/server-api';
import { Badge, Card, Empty, PageHeader, Section } from '@/components/ui';
import { date } from '@/lib/format';
import { Decide } from './decide';

export const metadata = { title: 'Introductions' };

interface Intro {
  id: string;
  status: string;
  reason: string;
  note: string;
  createdAt: string;
  name: string;
  headline?: string | null;
  personId: string;
}

export default async function Intros() {
  await requireMember('/me/introductions');
  const d = await api<{ sent: Intro[]; received: Intro[] }>('/me/introductions');
  const s = t.member.intros;
  const status = (x: string) => <Badge tone={x === 'accepted' ? 'green' : x === 'pending' ? 'blue' : 'neutral'}>{(s as Record<string, unknown>)[x] as string ?? x}</Badge>;
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title={s.title} />
      <Section title={s.received}>
        {d.received.length ? (
          <ul className="space-y-3">
            {d.received.map((r) => (
              <Card as="li" key={r.id}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Link href={`/people/${r.personId}`} className="font-bold">
                    {r.name}
                  </Link>
                  {status(r.status)}
                </div>
                {r.headline && <p className="text-sm text-slate-600">{r.headline}</p>}
                <p className="mt-2 text-sm">
                  <span className="font-semibold">{t.labels.introReason[r.reason] ?? r.reason}: </span>
                  {r.note}
                </p>
                <p className="text-xs text-slate-500">{date(r.createdAt)}</p>
                {r.status === 'pending' && <Decide id={r.id} />}
              </Card>
            ))}
          </ul>
        ) : (
          <Empty icon="users" title={s.empty} />
        )}
      </Section>
      <Section title={s.sent}>
        {d.sent.length ? (
          <ul className="space-y-3">
            {d.sent.map((r) => (
              <Card as="li" key={r.id}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Link href={`/people/${r.personId}`} className="font-bold">
                    {r.name}
                  </Link>
                  {status(r.status)}
                </div>
                <p className="mt-1 text-sm text-slate-600">{t.labels.introReason[r.reason] ?? r.reason}</p>
                <p className="text-xs text-slate-500">{date(r.createdAt)}</p>
              </Card>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-slate-500">{t.common.none}</p>
        )}
      </Section>
    </div>
  );
}
