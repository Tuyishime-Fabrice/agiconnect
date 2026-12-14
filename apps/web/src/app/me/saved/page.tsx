import Link from 'next/link';
import { t } from '@/i18n';
import { api, requireMember } from '@/lib/server-api';
import { Badge, Card, Deadline, Empty, LinkButton, PageHeader } from '@/components/ui';
import type { OpportunityCard } from '@/lib/types';

export const metadata = { title: 'Saved' };

export default async function Saved() {
  await requireMember('/me/saved');
  const list = await api<(OpportunityCard & { status: string; myOutcome: string | null })[]>('/me/saved');
  const s = t.member.saved;
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title={s.title} />
      {list.length ? (
        <ul className="space-y-3">
          {list.map((o) => (
            <Card as="li" key={o.id}>
              <Link href={`/opportunities/${o.slug}`} className="font-bold text-navy-500">
                {o.title}
              </Link>
              <p className="text-sm text-slate-600">{o.organisationName}</p>
              <Deadline deadline={o.deadline} rolling={o.rolling} />
              {o.myOutcome ? (
                <p className="mt-1">
                  <Badge tone="green">{t.labels.outcome[o.myOutcome]}</Badge>
                </p>
              ) : (
                <Link href={`/opportunities/${o.slug}#outcome`} className="mt-1 block text-sm">
                  {s.outcome}
                </Link>
              )}
            </Card>
          ))}
        </ul>
      ) : (
        <Empty icon="bookmark" title={s.empty} action={<LinkButton href="/opportunities">{s.browse}</LinkButton>} />
      )}
    </div>
  );
}
