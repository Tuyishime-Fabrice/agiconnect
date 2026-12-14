'use client';
import Link from 'next/link';
import { t } from '@/i18n';
import { call, useApi } from '@/lib/client-api';
import { ActionButton, AdminHeader, Loading, Table } from '@/components/admin/kit';
import { Badge } from '@/components/ui';
import { date, dateTime } from '@/lib/format';

const s = t.admin.payments;
type Run = { id: string; forDate: string; provider: string; status: string; matched: number; mismatches: unknown[]; createdAt: string };

export default function Reconciliation() {
  const { data, error, reload } = useApi<Run[]>('/admin/reconciliation');
  return (
    <>
      <p className="mb-2 text-sm">
        <Link href="/admin/payments">{s.title}</Link>
      </p>
      <AdminHeader title={s.reconciliation} actions={<ActionButton label={s.runReconciliation} variant="primary" onClick={() => call('POST', '/admin/reconciliation/run').then(reload)} />} />
      {!data ? (
        <Loading error={error} />
      ) : (
        <Table
          rows={data}
          rowKey={(r) => r.id}
          columns={[
            { label: t.admin.f.startsOn, render: (r) => date(r.forDate) },
            { label: s.provider, render: (r) => r.provider },
            { label: t.admin.common.status, render: (r) => <Badge tone={r.status === 'mismatches' ? 'bad' : 'green'}>{t.labels.requestStatus[r.status] ?? r.status}</Badge> },
            { label: s.matched, render: (r) => r.matched },
            { label: t.labels.requestStatus.mismatches, render: (r) => (r.mismatches.length ? <pre className="max-w-md overflow-x-auto whitespace-pre-wrap text-xs">{JSON.stringify(r.mismatches, null, 1)}</pre> : '0') },
            { label: t.admin.common.created, render: (r) => dateTime(r.createdAt) },
          ]}
        />
      )}
    </>
  );
}
