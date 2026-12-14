import Link from 'next/link';
import { t } from '@/i18n';
import { api } from '@/lib/server-api';
import { Card, Empty, PageHeader } from '@/components/ui';
import { date } from '@/lib/format';

export const metadata = { title: 'Insights' };

export default async function News() {
  const list = await api<{ slug: string; title: string; summary: string | null; authorName: string | null; publishAt: string | null; createdAt: string }[]>('/news');
  const n = t.pub.news;
  return (
    <>
      <PageHeader title={n.title} intro={n.intro} />
      {list.length ? (
        <ul className="grid gap-3 md:grid-cols-2">
          {list.map((a) => (
            <Card as="li" key={a.slug}>
              <p className="text-sm text-slate-500">{date(a.publishAt ?? a.createdAt)}</p>
              <Link href={`/news/${a.slug}`} className="mt-1 block text-lg font-bold text-navy-500">
                {a.title}
              </Link>
              {a.summary && <p className="mt-1 text-slate-600">{a.summary}</p>}
            </Card>
          ))}
        </ul>
      ) : (
        <Empty title={n.empty} />
      )}
    </>
  );
}
