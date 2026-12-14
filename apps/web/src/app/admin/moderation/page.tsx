'use client';
import Link from 'next/link';
import { t } from '@/i18n';
import { call, useApi } from '@/lib/client-api';
import { AdminHeader, Loading, ReasonAction, Table } from '@/components/admin/kit';
import { dateTime } from '@/lib/format';

const s = t.admin.moderation;
type Row = { id: string; targetType: string; targetId: string; reason: string; details: string | null; createdAt: string };

const targetLink = (r: Row) => (r.targetType === 'opportunity' ? `/admin/opportunities/${r.targetId}` : r.targetType === 'member' ? `/admin/members/${r.targetId}` : null);

export default function Moderation() {
  const { data, error, reload } = useApi<Row[]>('/admin/moderation');
  if (!data) return <Loading error={error} />;
  return (
    <>
      <AdminHeader title={s.title} />
      <Table
        rows={data}
        rowKey={(r) => r.id}
        columns={[
          { label: t.admin.audit.entity, render: (r) => { const href = targetLink(r); return href ? <Link href={href}>{r.targetType}</Link> : r.targetType; } },
          { label: t.admin.common.reason, render: (r) => <span><strong>{r.reason}</strong>{r.details && <span className="block text-slate-600">{r.details}</span>}</span> },
          { label: t.admin.audit.when, render: (r) => dateTime(r.createdAt), className: 'whitespace-nowrap' },
          {
            label: t.admin.common.actions,
            render: (r) => (
              <div className="flex flex-wrap gap-2">
                <ReasonAction label={s.dismiss} variant="ghost" onConfirm={(reason) => call('POST', `/admin/moderation/${r.id}/act`, { action: 'dismiss', reason }).then(reload)} />
                {r.targetType === 'member' ? (
                  <>
                    <ReasonAction label={s.warn} onConfirm={(reason) => call('POST', `/admin/moderation/${r.id}/act`, { action: 'warn', reason }).then(reload)} />
                    <ReasonAction label={s.suspend} variant="danger" onConfirm={(reason) => call('POST', `/admin/moderation/${r.id}/act`, { action: 'suspend', reason }).then(reload)} />
                  </>
                ) : (
                  <ReasonAction label={s.remove} variant="danger" onConfirm={(reason) => call('POST', `/admin/moderation/${r.id}/act`, { action: 'remove', reason }).then(reload)} />
                )}
              </div>
            ),
          },
        ]}
      />
    </>
  );
}
