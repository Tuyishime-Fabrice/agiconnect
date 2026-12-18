'use client';
import { useState } from 'react';
import Link from 'next/link';
import { t } from '@/i18n';
import { call, useApi } from '@/lib/client-api';
import { ActionButton, AdminHeader, Loading, SpecForm, Table } from '@/components/admin/kit';
import { Badge, Card, Section, btn } from '@/components/ui';
import { dateTime } from '@/lib/format';

const s = t.admin.opps;
type Row = { id: string; title: string; organisationName: string; type: string; status: string; sourceTrustLevel: number; dueAt: string; overdue: boolean; redFlags: unknown[]; reportCount: number; submittedVia: string };
type Rule = { id: string; kind: string; pattern: string; description: string };

export default function OppQueue() {
  const [status, setStatus] = useState('');
  const { data, error } = useApi<Row[]>(`/admin/opportunities${status ? `?status=${status}` : ''}`);
  const rules = useApi<Rule[]>('/admin/red-flag-rules');
  return (
    <>
      <AdminHeader title={s.title} intro={s.intro} actions={<a className={btn('secondary')} href="/api/admin/reports/export/opportunities">{t.admin.common.exportCsv}</a>} />
      <div className="mb-3 flex flex-wrap gap-2">
        {['', 'published', 'rejected', 'archived'].map((x) => (
          <button key={x} type="button" onClick={() => setStatus(x)} aria-pressed={status === x} className={`rounded-full border px-3 py-1 text-sm font-semibold ${status === x ? 'border-forest-500 bg-forest-500 text-white' : 'border-sage-200 bg-white'}`}>
            {x ? s.statusFilter[x] : s.statusFilter.submitted}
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
            { label: t.admin.f.title, render: (r) => <Link href={`/admin/opportunities/${r.id}`} className="font-semibold">{r.title}</Link> },
            { label: t.admin.f.organisation, render: (r) => r.organisationName },
            { label: t.admin.f.type, render: (r) => t.labels.opportunityType[r.type] ?? r.type },
            { label: s.trust, render: (r) => s.level(r.sourceTrustLevel) },
            { label: t.admin.common.status, render: (r) => t.labels.oppStatus[r.status] ?? r.status },
            {
              label: s.due,
              render: (r) => (
                <span className="flex flex-col gap-1 whitespace-nowrap">
                  {dateTime(r.dueAt)}
                  {r.overdue && ['submitted', 'in_review', 'under_review'].includes(r.status) && <Badge tone="bad">{s.overdue}</Badge>}
                </span>
              ),
            },
            {
              label: s.redFlags,
              render: (r) => (
                <span className="flex flex-wrap gap-1">
                  {r.redFlags.length > 0 && <Badge tone="bad">{r.redFlags.length}</Badge>}
                  {r.reportCount > 0 && <Badge tone="warn">{s.reports(r.reportCount)}</Badge>}
                </span>
              ),
            },
          ]}
        />
      )}
      <Section title={s.rulesTitle} className="mt-8">
        <Card>
          <SpecForm
            submitLabel={s.addRule}
            fields={[
              { name: 'kind', label: s.ruleKind, type: 'select', options: [{ value: 'keyword', label: t.admin.misc.keyword }, { value: 'domain', label: t.admin.misc.domain }] },
              { name: 'pattern', label: s.pattern, required: true },
              { name: 'description', label: s.description, required: true },
            ]}
            initial={{ kind: 'keyword' }}
            onSubmit={(b) => call('POST', '/admin/red-flag-rules', b).then(rules.reload)}
          />
        </Card>
        <div className="mt-3">
          {rules.data && (
            <Table
              rows={rules.data}
              rowKey={(r) => r.id}
              columns={[
                { label: s.ruleKind, render: (r) => r.kind },
                { label: s.pattern, render: (r) => <code>{r.pattern}</code> },
                { label: s.description, render: (r) => r.description },
                { label: t.admin.common.actions, render: (r) => <ActionButton label={t.common.remove} variant="ghost" onClick={() => call('DELETE', `/admin/red-flag-rules/${r.id}`).then(rules.reload)} /> },
              ]}
            />
          )}
        </div>
      </Section>
    </>
  );
}
