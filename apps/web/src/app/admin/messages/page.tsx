'use client';
import { useState } from 'react';
import { t } from '@/i18n';
import { call, useApi } from '@/lib/client-api';
import { ActionButton, AdminHeader, Loading, Table } from '@/components/admin/kit';
import { Badge } from '@/components/ui';
import { dateTime, rwf } from '@/lib/format';

const s = t.admin.messages;
type Msg = { id: string; channel: string; template: string; category: string; status: string; attempts: number; error: string | null; createdAt: string; sentAt: string | null; costRwf: number | null };

export default function Messages() {
  const [status, setStatus] = useState('failed');
  const { data, error, reload } = useApi<Msg[]>(`/admin/messages?status=${status}`);
  return (
    <>
      <AdminHeader title={s.title} />
      <div className="mb-3 flex flex-wrap gap-2">
        {['failed', 'queued', 'sent', 'skipped'].map((x) => (
          <button key={x} type="button" onClick={() => setStatus(x)} aria-pressed={status === x} className={`rounded-full border px-3 py-1 text-sm font-semibold ${status === x ? 'border-forest-500 bg-forest-500 text-white' : 'border-sage-200 bg-white'}`}>
            {t.labels.requestStatus[x]}
          </button>
        ))}
      </div>
      {!data ? (
        <Loading error={error} />
      ) : (
        <Table
          rows={data}
          rowKey={(r) => r.id}
          columns={[
            { label: t.admin.common.created, render: (r) => dateTime(r.createdAt), className: 'whitespace-nowrap' },
            { label: s.channel, render: (r) => t.labels.channel[r.channel] ?? r.channel },
            { label: t.admin.f.type, render: (r) => r.template },
            { label: t.admin.common.status, render: (r) => <Badge tone={r.status === 'failed' ? 'bad' : r.status === 'sent' ? 'green' : 'neutral'}>{t.labels.requestStatus[r.status] ?? r.status}</Badge> },
            { label: s.error, render: (r) => <span className="text-xs">{r.error}</span> },
            { label: t.admin.reports.cost, render: (r) => (r.costRwf ? rwf(r.costRwf) : '') },
            { label: t.admin.common.actions, render: (r) => r.status === 'failed' && <ActionButton label={s.retry} onClick={() => call('POST', `/admin/messages/${r.id}/retry`).then(reload)} /> },
          ]}
        />
      )}
    </>
  );
}
