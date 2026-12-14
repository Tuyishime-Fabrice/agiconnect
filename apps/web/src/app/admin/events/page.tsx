'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { t } from '@/i18n';
import { call, useApi } from '@/lib/client-api';
import { AdminHeader, Loading, SpecForm, Table } from '@/components/admin/kit';
import { eventFields } from '@/components/admin/specs';
import { Badge, Button, Card, btn } from '@/components/ui';
import { dateTime, rwf } from '@/lib/format';
import type { Pillar } from '@/lib/types';

const s = t.admin.events;
type Row = { id: string; title: string; type: string; status: string; startsAt: string; capacity: number | null; priceRwf: number; _count: { registrations: number } };

export default function AdminEvents() {
  const router = useRouter();
  const { data, error } = useApi<Row[]>('/admin/events');
  const pillars = useApi<Pillar[]>('/pillars').data ?? [];
  const [creating, setCreating] = useState(false);
  return (
    <>
      <AdminHeader
        title={s.title}
        intro={s.reminders}
        actions={
          <>
            <a className={btn('secondary')} href="/api/admin/reports/export/registrations">{t.admin.common.exportCsv}</a>
            {!creating && <Button onClick={() => setCreating(true)}>{t.admin.common.new}</Button>}
          </>
        }
      />
      {creating && (
        <Card className="mb-6">
          <SpecForm
            fields={eventFields(pillars)}
            initial={{ type: 'webinar', audience: 'public', status: 'draft', priceRwf: 0, cpdMinutes: 60 }}
            submitLabel={t.admin.common.create}
            onCancel={() => setCreating(false)}
            onSubmit={async (b) => {
              const e = await call<{ id: string }>('POST', '/admin/events', b);
              router.push(`/admin/events/${e.id}`);
            }}
          />
        </Card>
      )}
      {!data ? (
        <Loading error={error} />
      ) : (
        <Table
          rows={data}
          rowKey={(r) => r.id}
          columns={[
            { label: t.admin.f.title, render: (r) => <Link href={`/admin/events/${r.id}`} className="font-semibold">{r.title}</Link> },
            { label: t.admin.f.type, render: (r) => t.labels.eventType[r.type] ?? r.type },
            { label: t.admin.f.startsAt, render: (r) => dateTime(r.startsAt), className: 'whitespace-nowrap' },
            { label: t.admin.common.status, render: (r) => <Badge tone={r.status === 'published' ? 'green' : r.status === 'cancelled' ? 'warn' : 'neutral'}>{t.labels.contentStatus[r.status] ?? r.status}</Badge> },
            { label: s.registrations, render: (r) => `${r._count.registrations}${r.capacity ? ` / ${r.capacity}` : ''}` },
            { label: t.admin.f.price, render: (r) => (r.priceRwf ? rwf(r.priceRwf) : t.common.free) },
          ]}
        />
      )}
    </>
  );
}
