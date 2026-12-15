import Link from 'next/link';
import { t } from '@/i18n';
import { api, requireMember } from '@/lib/server-api';
import { Empty, PageHeader, cx } from '@/components/ui';
import { dateTime } from '@/lib/format';
import { MarkAllRead } from './mark';

export const metadata = { title: 'Notifications' };

export default async function Notifications() {
  await requireMember('/notifications');
  const d = await api<{ items: { id: string; title: string; body: string; link: string | null; readAt: string | null; createdAt: string; category: string }[]; unread: number }>('/me/notifications');
  const n = t.member.notifications;
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title={n.title} actions={d.unread > 0 && <MarkAllRead />} />
      {d.items.length ? (
        <ul className="divide-y divide-navy-100/70 overflow-hidden rounded-3xl border border-navy-100/70 bg-white">
          {d.items.map((x) => {
            const body = (
              <>
                <p className={cx('font-semibold', !x.readAt && 'text-navy-500')}>
                  {!x.readAt && <span className="mr-2 inline-block size-2 rounded-full bg-blue-500" aria-hidden="true" />}
                  {!x.readAt && <span className="sr-only">{t.common.newItem}: </span>}
                  {x.title}
                </p>
                <p className="text-sm text-slate-600">{x.body}</p>
                <p className="mt-1 text-xs text-slate-500">
                  {t.labels.category[x.category] ?? x.category} · {dateTime(x.createdAt)}
                </p>
              </>
            );
            return (
              <li key={x.id} className={cx(!x.readAt && 'bg-blue-50/50')}>
                {x.link ? (
                  <Link href={x.link} className="block p-4 text-navy-500 no-underline hover:bg-paper hover:no-underline">
                    {body}
                  </Link>
                ) : (
                  <div className="p-4">{body}</div>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <Empty icon="bell" title={n.empty} />
      )}
    </div>
  );
}
