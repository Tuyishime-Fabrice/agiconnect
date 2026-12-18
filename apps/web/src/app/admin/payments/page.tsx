'use client';
import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { t } from '@/i18n';
import { call, useApi } from '@/lib/client-api';
import { AdminHeader, Loading, SpecForm, Table } from '@/components/admin/kit';
import { Alert, Badge, Button, Card, Input, LinkButton, Section, Select, btn } from '@/components/ui';
import { dateTime, rwf } from '@/lib/format';

const s = t.admin.payments;
type Row = { id: string; amountRwf: number; status: string; method: string; purpose: string; providerRef: string | null; createdAt: string; user: { email: string } | null; receipt: { number: string } | null };

const tone = (st: string) => (st === 'successful' ? 'green' : st === 'failed' || st === 'expired' ? 'warn' : st.includes('refund') ? 'terracotta' : 'neutral');

function Payments() {
  const sp = useSearchParams();
  const [form, setForm] = useState({ q: '', status: sp.get('status') ?? '', method: '' });
  const [query, setQuery] = useState(form);
  const [page, setPage] = useState(1);
  const [offline, setOffline] = useState(false);
  const [saved, setSaved] = useState(false);
  const qs = new URLSearchParams(Object.entries({ ...query, page: String(page) }).filter(([, v]) => v));
  const { data, error, reload } = useApi<{ items: Row[]; total: number; pageSize: number }>(`/admin/payments?${qs}`);
  return (
    <>
      <AdminHeader
        title={s.title}
        actions={
          <>
            <LinkButton href="/admin/payments/reconciliation" variant="secondary">{s.reconciliation}</LinkButton>
            <a className={btn('secondary')} href="/api/admin/reports/export/payments">{t.admin.common.exportCsv}</a>
            <Button onClick={() => setOffline(!offline)}>{s.offline}</Button>
          </>
        }
      />
      {saved && <Alert tone="success">{t.admin.common.saved}</Alert>}
      {offline && (
        <Card className="mb-6">
          <SpecForm
            fields={[
              { name: 'userId', label: s.userId, nullable: true },
              { name: 'organisationId', label: t.admin.f.organisation, nullable: true },
              { name: 'tierKey', label: t.admin.members.tier, nullable: true },
              { name: 'amountRwf', label: s.amount, type: 'number', required: true },
              { name: 'reference', label: s.reference, required: true },
              { name: 'note', label: s.note },
            ]}
            submitLabel={s.offline}
            onCancel={() => setOffline(false)}
            onSubmit={async (b) => {
              await call('POST', '/admin/payments/offline', b);
              setOffline(false);
              setSaved(true);
              await reload();
            }}
          />
        </Card>
      )}
      <form
        className="mb-4 grid gap-x-3 sm:grid-cols-[1fr_11rem_11rem_auto] sm:items-end"
        onSubmit={(e) => {
          e.preventDefault();
          setPage(1);
          setQuery(form);
        }}
      >
        <Input name="q" label={t.admin.common.search} hint={s.provider} value={form.q} onChange={(e) => setForm({ ...form, q: e.target.value })} />
        <Select name="status" label={s.statusFilter} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} options={[{ value: '', label: t.admin.common.all }, ...Object.entries(t.labels.paymentStatus).map(([value, label]) => ({ value, label }))]} />
        <Select name="method" label={s.method} value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })} options={[{ value: '', label: t.admin.common.all }, ...Object.entries(t.labels.method).map(([value, label]) => ({ value, label }))]} />
        <div className="mb-4">
          <Button type="submit">{t.admin.common.search}</Button>
        </div>
      </form>
      {!data ? (
        <Loading error={error} />
      ) : (
        <>
          <p className="mb-2 text-sm text-sage-600">{t.admin.common.total(data.total)}</p>
          <Table
            rows={data.items}
            rowKey={(r) => r.id}
            columns={[
              { label: t.admin.common.created, render: (r) => <Link href={`/admin/payments/${r.id}`} className="whitespace-nowrap font-semibold">{dateTime(r.createdAt)}</Link> },
              { label: s.member, render: (r) => <span className="break-all">{r.user?.email}</span> },
              { label: s.amount, render: (r) => rwf(r.amountRwf), className: 'whitespace-nowrap' },
              { label: s.method, render: (r) => t.labels.method[r.method] ?? r.method },
              { label: t.admin.common.status, render: (r) => <Badge tone={tone(r.status)}>{t.labels.paymentStatus[r.status] ?? r.status}</Badge> },
              { label: s.receipt, render: (r) => r.receipt?.number },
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
      <Payments />
    </Suspense>
  );
}
