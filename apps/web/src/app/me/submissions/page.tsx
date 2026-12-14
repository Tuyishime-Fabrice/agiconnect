import Link from 'next/link';
import { t } from '@/i18n';
import { api, requireMember } from '@/lib/server-api';
import { Badge, Card, Empty, LinkButton, PageHeader } from '@/components/ui';
import { date } from '@/lib/format';

export const metadata = { title: 'Opportunities I shared' };

export default async function Submissions() {
  await requireMember('/me/submissions');
  const list = await api<{ id: string; slug: string; title: string; status: string; createdAt: string; rejectionReason?: string | null }[]>('/me/submissions');
  const s = t.member.submissions;
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title={s.title} actions={<LinkButton href="/opportunities/submit">{t.pub.opps.submit}</LinkButton>} />
      {list.length ? (
        <ul className="space-y-3">
          {list.map((o) => (
            <Card as="li" key={o.id}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                {o.status === 'published' ? (
                  <Link href={`/opportunities/${o.slug}`} className="font-bold">
                    {o.title}
                  </Link>
                ) : (
                  <span className="font-bold">{o.title}</span>
                )}
                <Badge tone={o.status === 'published' ? 'green' : o.status === 'rejected' ? 'warn' : 'blue'}>{s.status[o.status] ?? o.status}</Badge>
              </div>
              <p className="text-sm text-slate-500">{date(o.createdAt)}</p>
              {o.rejectionReason && <p className="mt-1 text-sm">{o.rejectionReason}</p>}
            </Card>
          ))}
        </ul>
      ) : (
        <Empty icon="briefcase" title={s.empty} action={<LinkButton href="/opportunities/submit">{t.pub.opps.submit}</LinkButton>} />
      )}
    </div>
  );
}
