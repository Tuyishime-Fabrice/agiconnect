'use client';
import { useState } from 'react';
import Link from 'next/link';
import { t } from '@/i18n';
import { call, useApi } from '@/lib/client-api';
import { ActionButton, AdminHeader, Loading, ReasonAction, SpecForm, Table } from '@/components/admin/kit';
import { Card, Section, Tabs } from '@/components/ui';
import { date } from '@/lib/format';

const s = t.admin.verifications;
type Row = { id: string; userId: string; kind: string; note: string | null; status: string; createdAt: string; fileUrl: string | null; user: { email: string; profile: { firstName: string; lastName: string; graduationYear: number | null; careerStage: string | null } | null } };
type Domain = { id: string; domain: string; institutionName: string };

export default function Verifications() {
  const [status, setStatus] = useState('pending');
  const { data, error, reload } = useApi<Row[]>(`/admin/verifications?status=${status}`);
  const domains = useApi<Domain[]>('/admin/institution-domains');
  return (
    <>
      <AdminHeader title={s.title} />
      <div className="mb-3 flex flex-wrap gap-2">
        {['pending', 'approved', 'rejected'].map((x) => (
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
            { label: t.admin.members.name, render: (r) => <Link href={`/admin/members/${r.userId}`} className="font-semibold">{r.user.profile ? `${r.user.profile.firstName} ${r.user.profile.lastName}` : r.user.email}</Link> },
            { label: t.admin.f.type, render: (r) => s.kind[r.kind] ?? r.kind },
            { label: t.admin.f.notes, render: (r) => <span className="text-sage-600">{[r.note, r.user.profile?.graduationYear && `${r.user.profile.graduationYear}`].filter(Boolean).join(' · ')}</span> },
            { label: t.admin.common.created, render: (r) => date(r.createdAt), className: 'whitespace-nowrap' },
            { label: s.file, render: (r) => r.fileUrl && <a href={r.fileUrl} target="_blank" rel="noopener noreferrer">{s.file}</a> },
            {
              label: t.admin.common.actions,
              render: (r) =>
                r.status === 'pending' ? (
                  <div className="flex flex-wrap gap-2">
                    <ActionButton label={s.approve} variant="primary" onClick={() => call('POST', `/admin/verifications/${r.id}/decide`, { approve: true }).then(reload)} />
                    <ReasonAction label={s.reject} onConfirm={(reason) => call('POST', `/admin/verifications/${r.id}/decide`, { approve: false, reason }).then(reload)} />
                  </div>
                ) : (
                  t.labels.requestStatus[r.status]
                ),
            },
          ]}
        />
      )}
      <Section title={s.domainsTitle} className="mt-8">
        <Card>
          <SpecForm
            submitLabel={s.addDomain}
            fields={[
              { name: 'domain', label: s.domain, required: true, hint: 'ur.ac.rw' },
              { name: 'institutionName', label: s.institution, required: true },
            ]}
            onSubmit={(b) => call('POST', '/admin/institution-domains', b).then(domains.reload)}
          />
        </Card>
        <div className="mt-3">
          {domains.data && <Table rows={domains.data} rowKey={(r) => r.id} columns={[{ label: s.domain, render: (r) => r.domain }, { label: s.institution, render: (r) => r.institutionName }]} />}
        </div>
      </Section>
    </>
  );
}
