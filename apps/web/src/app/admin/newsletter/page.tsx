'use client';
import { t } from '@/i18n';
import { useApi } from '@/lib/client-api';
import { AdminHeader, Loading, Table } from '@/components/admin/kit';
import { Badge, Stat } from '@/components/ui';
import { date } from '@/lib/format';

const s = t.admin.newsletter;
type Row = { id: string; email: string; topics: string[]; status: string; source: string; createdAt: string };
type Data = { counts: Record<string, number>; byTopic: Record<string, number>; rows: Row[] };

const topic = (x: string) => (t.site.newsletter.topics as Record<string, string>)[x] ?? x;

export default function Newsletter() {
  const { data, error } = useApi<Data>('/admin/newsletter');
  if (!data) return <Loading error={error} />;
  return (
    <>
      <AdminHeader title={s.title} intro={s.intro} />
      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        {Object.entries(s.status).map(([k, label]) => (
          <Stat key={k} label={label} value={data.counts[k] ?? 0} />
        ))}
      </div>
      <h2 className="mb-2 font-semibold">{s.byTopic}</h2>
      <ul className="mb-6 flex flex-wrap gap-2">
        {Object.entries(t.site.newsletter.topics).map(([k, label]) => (
          <li key={k}>
            <Badge tone="forest">{`${label}: ${data.byTopic[k] ?? 0}`}</Badge>
          </li>
        ))}
      </ul>
      <Table
        label={s.title}
        rows={data.rows}
        rowKey={(r) => r.id}
        columns={[
          { label: s.email, render: (r) => r.email },
          { label: s.topics, render: (r) => r.topics.map(topic).join(', ') },
          { label: t.admin.common.status, render: (r) => <Badge tone={r.status === 'confirmed' ? 'green' : r.status === 'pending' ? 'warn' : 'neutral'}>{s.status[r.status] ?? r.status}</Badge> },
          { label: s.source, render: (r) => r.source },
          { label: s.since, render: (r) => date(r.createdAt) },
        ]}
      />
      {data.rows.length >= 500 && <p className="mt-2 text-sm text-sage-500">{s.showing(data.rows.length)}</p>}
    </>
  );
}
