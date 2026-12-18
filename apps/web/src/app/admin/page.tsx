'use client';
import Link from 'next/link';
import { t } from '@/i18n';
import { useApi } from '@/lib/client-api';
import { AdminHeader, Loading } from '@/components/admin/kit';
import { Badge, Card } from '@/components/ui';
import { dateTime } from '@/lib/format';

const s = t.admin.today;
type Today = { tasks: { key: string; count: number; overdue?: number; link: string }[]; events: { id: string; title: string; startsAt: string; capacity: number | null; _count: { registrations: number } }[] };

export default function AdminToday() {
  const { data, error } = useApi<Today>('/admin/today');
  if (!data) return <Loading error={error} />;
  const open = data.tasks.filter((x) => x.count > 0);
  return (
    <>
      <AdminHeader title={s.title} intro={s.intro} />
      {!open.length && <p className="mb-4 rounded-xl bg-green-50 p-4 font-semibold text-green-800">{s.clear}</p>}
      <ul className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {data.tasks.map((task) => (
          <li key={task.key}>
            <Link href={task.link} className="block rounded-3xl border border-forest-100/70 bg-white p-4 no-underline shadow-sm hover:border-green-200 hover:no-underline">
              <span className="block text-3xl font-bold text-forest-500">{task.count}</span>
              <span className="block text-sm font-semibold text-sage-700">{s.tasks[task.key] ?? task.key}</span>
              {!!task.overdue && (
                <span className="mt-2 inline-block">
                  <Badge tone="bad">{s.overdue(task.overdue)}</Badge>
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>
      {data.events.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 display text-lg">{s.eventsTitle}</h2>
          <ul className="grid gap-2">
            {data.events.map((e) => {
              const low = e.capacity ? e._count.registrations / e.capacity < 0.3 : false;
              return (
                <li key={e.id}>
                  <Card className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <Link href={`/admin/events/${e.id}`} className="font-semibold">
                        {e.title}
                      </Link>
                      <p className="text-sm text-sage-600">{dateTime(e.startsAt)}</p>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      {e._count.registrations}
                      {e.capacity ? ` / ${e.capacity}` : ''}
                      {low && <Badge tone="warn">{s.lowRegs}</Badge>}
                    </div>
                  </Card>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </>
  );
}
