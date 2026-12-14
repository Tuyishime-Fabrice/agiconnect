'use client';
import Link from 'next/link';
import { t } from '@/i18n';
import { call, useApi } from '@/lib/client-api';
import { AdminHeader, Loading, SpecForm } from '@/components/admin/kit';
import { Badge, Card } from '@/components/ui';
import { date } from '@/lib/format';

const s = t.admin.privacy;
type Req = { id: string; userId: string; type: string; status: string; dueAt: string; outcome: string | null; notes: string | null; createdAt: string };

export default function Privacy() {
  const { data, error, reload } = useApi<Req[]>('/admin/privacy/requests');
  if (!data) return <Loading error={error} />;
  return (
    <>
      <AdminHeader title={s.title} intro={s.intro} />
      {!data.length && <p className="text-sm text-slate-600">{t.admin.common.empty}</p>}
      <ul className="grid gap-4">
        {data.map((r) => (
          <li key={r.id}>
            <Card>
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <strong>{s.types[r.type] ?? r.type}</strong>
                <Badge tone={new Date(r.dueAt) < new Date() ? 'bad' : 'neutral'}>{`${s.due} ${date(r.dueAt)}`}</Badge>
                <Link href={`/admin/members/${r.userId}`}>{t.admin.common.open}</Link>
              </div>
              <SpecForm
                initial={r}
                fields={[
                  { name: 'status', label: t.admin.common.status, type: 'select', options: s.statuses.map((x) => ({ value: x, label: t.labels.requestStatus[x] ?? x })) },
                  { name: 'outcome', label: s.outcome },
                  { name: 'notes', label: t.admin.f.notes, type: 'textarea' },
                ]}
                onSubmit={(b) => call('PUT', `/admin/privacy/requests/${r.id}`, b).then(reload)}
              />
            </Card>
          </li>
        ))}
      </ul>
    </>
  );
}
