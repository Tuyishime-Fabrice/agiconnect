'use client';
import { t } from '@/i18n';
import { call, useApi } from '@/lib/client-api';
import { ActionButton, AdminHeader, Loading, Table } from '@/components/admin/kit';
import { dateTime } from '@/lib/format';

const s = t.admin.system;
type Fail = { id: string; queue: string; jobName: string; error: string; createdAt: string; resolvedAt: string | null };

export default function System() {
  const { data, error, reload } = useApi<Fail[]>('/admin/job-failures');
  if (!data) return <Loading error={error} />;
  return (
    <>
      <AdminHeader title={s.title} />
      <Table
        rows={data}
        rowKey={(r) => r.id}
        columns={[
          { label: t.admin.common.created, render: (r) => dateTime(r.createdAt), className: 'whitespace-nowrap' },
          { label: s.job, render: (r) => `${r.queue}: ${r.jobName}` },
          { label: s.error, render: (r) => <span className="block max-w-md break-words text-xs">{r.error}</span> },
          { label: t.admin.common.actions, render: (r) => (r.resolvedAt ? dateTime(r.resolvedAt) : <ActionButton label={s.resolve} onClick={() => call('POST', `/admin/job-failures/${r.id}/resolve`).then(reload)} />) },
        ]}
      />
    </>
  );
}
