'use client';
import { useState } from 'react';
import { t } from '@/i18n';
import { useApi } from '@/lib/client-api';
import { AdminHeader, Loading, Table } from '@/components/admin/kit';
import { Button, Input } from '@/components/ui';
import { dateTime } from '@/lib/format';

const s = t.admin.audit;
type Log = { id: string; actorId: string | null; action: string; entity: string; entityId: string | null; after: unknown; createdAt: string };

export default function Audit() {
  const [form, setForm] = useState({ action: '', entity: '' });
  const [query, setQuery] = useState(form);
  const [page, setPage] = useState(1);
  const qs = new URLSearchParams(Object.entries({ ...query, page: String(page) }).filter(([, v]) => v));
  const { data, error } = useApi<{ items: Log[]; total: number; pageSize: number }>(`/admin/audit?${qs}`);
  return (
    <>
      <AdminHeader title={s.title} />
      <form className="mb-4 grid gap-x-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end" onSubmit={(e) => { e.preventDefault(); setPage(1); setQuery(form); }}>
        <Input name="action" label={s.action} value={form.action} onChange={(e) => setForm({ ...form, action: e.target.value })} />
        <Input name="entity" label={s.entity} value={form.entity} onChange={(e) => setForm({ ...form, entity: e.target.value })} />
        <div className="mb-4">
          <Button type="submit">{t.admin.common.search}</Button>
        </div>
      </form>
      {!data ? (
        <Loading error={error} />
      ) : (
        <>
          <Table
            rows={data.items}
            rowKey={(r) => r.id}
            columns={[
              { label: s.when, render: (r) => dateTime(r.createdAt), className: 'whitespace-nowrap' },
              { label: s.actor, render: (r) => <code className="text-xs">{r.actorId?.slice(0, 8) ?? 'system'}</code> },
              { label: s.action, render: (r) => r.action },
              { label: s.entity, render: (r) => `${r.entity}${r.entityId ? ` ${r.entityId.slice(0, 8)}` : ''}` },
              { label: t.admin.common.reason, render: (r) => <span className="block max-w-xs truncate text-xs text-slate-600">{r.after ? JSON.stringify(r.after) : ''}</span> },
            ]}
          />
          <div className="mt-3 flex gap-2">
            <Button variant="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>{t.common.previous}</Button>
            <Button variant="secondary" disabled={page * data.pageSize >= data.total} onClick={() => setPage(page + 1)}>{t.common.next}</Button>
          </div>
        </>
      )}
    </>
  );
}
