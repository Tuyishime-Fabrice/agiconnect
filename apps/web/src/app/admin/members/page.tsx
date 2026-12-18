'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { t } from '@/i18n';
import { useApi } from '@/lib/client-api';
import { AdminHeader, Loading, Table } from '@/components/admin/kit';
import { Badge, Button, Input, Select, btn } from '@/components/ui';
import { date } from '@/lib/format';

const s = t.admin.members;
type Row = { id: string; email: string; status: string; createdAt: string; lastLoginAt: string | null; roles: { role: string }[]; profile: { firstName: string; lastName: string; completeness: number; country: string | null; mentorStatus: string | null } | null };

function Members() {
  const sp = useSearchParams();
  const [q, setQ] = useState(sp.get('q') ?? '');
  const [status, setStatus] = useState(sp.get('status') ?? '');
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState({ q, status, mentor: sp.get('mentor') ?? '' });
  const qs = new URLSearchParams(Object.entries({ ...query, page: String(page) }).filter(([, v]) => v));
  const { data, error } = useApi<{ items: Row[]; total: number; pageSize: number }>(`/admin/members?${qs}`);
  return (
    <>
      <AdminHeader title={s.title} actions={<a className={btn('secondary')} href="/api/admin/reports/export/members">{t.admin.common.exportCsv}</a>} />
      <form
        className="mb-4 grid gap-x-3 sm:grid-cols-[1fr_12rem_auto] sm:items-end"
        onSubmit={(e) => {
          e.preventDefault();
          setPage(1);
          setQuery({ q, status, mentor: query.mentor });
        }}
      >
        <Input name="q" label={s.search} value={q} onChange={(e) => setQ(e.target.value)} />
        <Select name="status" label={t.admin.common.status} value={status} onChange={(e) => setStatus(e.target.value)} options={[{ value: '', label: t.admin.common.all }, ...['active', 'suspended', 'pending_deletion'].map((v) => ({ value: v, label: t.labels.accountStatus[v] ?? v }))]} />
        <div className="mb-4">
          <Button type="submit">{t.admin.common.search}</Button>
        </div>
      </form>
      {query.mentor && (
        <p className="mb-3">
          <Badge tone="terracotta">{s.mentorDecision}</Badge>
        </p>
      )}
      {!data ? (
        <Loading error={error} />
      ) : (
        <>
          <p className="mb-2 text-sm text-sage-600">{t.admin.common.total(data.total)}</p>
          <Table
            rows={data.items}
            rowKey={(r) => r.id}
            columns={[
              { label: s.name, render: (r) => <Link href={`/admin/members/${r.id}`} className="font-semibold">{r.profile ? `${r.profile.firstName} ${r.profile.lastName}` : r.email}</Link> },
              { label: s.email, render: (r) => <span className="break-all">{r.email}</span> },
              { label: t.admin.common.status, render: (r) => <Badge tone={r.status === 'active' ? 'green' : 'warn'}>{t.labels.accountStatus[r.status] ?? r.status}</Badge> },
              { label: s.roles, render: (r) => r.roles.map((x) => t.labels.role[x.role] ?? x.role).join(', ') },
              { label: s.completeness, render: (r) => `${r.profile?.completeness ?? 0}%` },
              { label: s.joined, render: (r) => date(r.createdAt), className: 'whitespace-nowrap' },
              { label: s.lastLogin, render: (r) => date(r.lastLoginAt), className: 'whitespace-nowrap' },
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

export default function Page() {
  return (
    <Suspense>
      <Members />
    </Suspense>
  );
}
