'use client';
import { useState } from 'react';
import { t } from '@/i18n';
import { useApi } from '@/lib/client-api';
import { AdminHeader, Loading, Table } from '@/components/admin/kit';
import { Input, Section, Stat, btn } from '@/components/ui';
import Link from 'next/link';
import { date, rwf } from '@/lib/format';

const s = t.admin.reports;
type Metrics = { metrics: { key: string; value: number | null; target: number | null; onTrack: boolean | null }[] };
type Finance = { byMonth: { month: string; purpose: string; method: string; n: number; total: number; refunded: number }[]; messageCosts: { channel: string; costRwf: number; count: number }[]; renewalCohorts: { cohort: string; due: number; renewed: number; ratePct: number | null }[] };
type PillarRow = { pillar: { id: string; name: string }; members: number; events: number; attended: number; circlesRunning: number; opportunitiesPublished: number };
type AtRisk = { userId: string; email: string; name: string; endAt: string };

export default function Reports() {
  const [range, setRange] = useState({ from: '', to: '' });
  const qs = new URLSearchParams(Object.entries(range).filter(([, v]) => v)).toString();
  const m = useApi<Metrics>(`/admin/reports/metrics?${qs}`);
  const fin = useApi<Finance>(`/admin/reports/finance?${qs}`);
  const pil = useApi<PillarRow[]>(`/admin/reports/pillars?${qs}`);
  const risk = useApi<AtRisk[]>('/admin/reports/at-risk');
  return (
    <>
      <AdminHeader title={s.title} />
      <div className="mb-4 grid max-w-md grid-cols-2 gap-3">
        <Input name="from" type="date" label={s.from} value={range.from} onChange={(e) => setRange({ ...range, from: e.target.value })} />
        <Input name="to" type="date" label={s.to} value={range.to} onChange={(e) => setRange({ ...range, to: e.target.value })} />
      </div>
      <Section title={s.metrics}>
        {!m.data ? (
          <Loading error={m.error} />
        ) : (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
            {m.data.metrics.map((x) => (
              <Stat key={x.key} label={s.metricLabels[x.key] ?? x.key} value={x.value ?? s.noData} hint={x.target != null ? s.target(x.target) : undefined} tone={x.onTrack == null ? undefined : x.onTrack ? 'good' : 'bad'} />
            ))}
          </div>
        )}
      </Section>
      <Section title={s.pillars} className="mt-8">
        {pil.data ? (
          <Table rows={pil.data} rowKey={(r) => r.pillar.id} columns={[{ label: t.admin.f.pillar, render: (r) => r.pillar.name }, { label: t.nav.admin.members, render: (r) => r.members }, { label: t.nav.admin.events, render: (r) => r.events }, { label: t.labels.regStatus.attended, render: (r) => r.attended }, { label: t.nav.admin.circles, render: (r) => r.circlesRunning }, { label: t.nav.admin.opportunities, render: (r) => r.opportunitiesPublished }]} />
        ) : (
          <Loading error={pil.error} />
        )}
      </Section>
      <Section title={s.finance} className="mt-8">
        {fin.data ? (
          <div className="grid gap-4">
            <Table rows={fin.data.byMonth} rowKey={(r) => `${r.month}${r.purpose}${r.method}`} columns={[{ label: s.month, render: (r) => r.month }, { label: s.purpose, render: (r) => r.purpose }, { label: t.admin.payments.method, render: (r) => t.labels.method[r.method] ?? r.method }, { label: t.nav.admin.payments, render: (r) => r.n }, { label: s.revenue, render: (r) => rwf(r.total) }, { label: s.refunds, render: (r) => rwf(r.refunded) }]} />
            <Table rows={fin.data.messageCosts} rowKey={(r) => r.channel} columns={[{ label: t.admin.messages.channel, render: (r) => t.labels.channel[r.channel] ?? r.channel }, { label: s.messages, render: (r) => r.count }, { label: s.cost, render: (r) => rwf(r.costRwf) }]} />
            <Table rows={fin.data.renewalCohorts} rowKey={(r) => r.cohort} columns={[{ label: s.cohort, render: (r) => r.cohort }, { label: s.due, render: (r) => r.due }, { label: s.renewed, render: (r) => r.renewed }, { label: '%', render: (r) => r.ratePct ?? '' }]} />
          </div>
        ) : (
          <Loading error={fin.error} />
        )}
      </Section>
      <Section title={s.atRisk} className="mt-8">
        {risk.data ? <Table rows={risk.data} rowKey={(r) => r.userId} columns={[{ label: t.admin.members.name, render: (r) => <Link href={`/admin/members/${r.userId}`}>{r.name}</Link> }, { label: t.admin.members.email, render: (r) => r.email }, { label: t.admin.f.endsOn, render: (r) => date(r.endAt) }]} /> : <Loading error={risk.error} />}
      </Section>
      <Section title={s.exports} className="mt-8">
        <div className="flex flex-wrap gap-2">
          {['members', 'payments', 'registrations', 'opportunities'].map((k) => (
            <a key={k} className={btn('secondary')} href={`/api/admin/reports/export/${k}`}>
              {`${t.admin.common.exportCsv}: ${s.exportKinds[k]}`}
            </a>
          ))}
        </div>
      </Section>
    </>
  );
}
