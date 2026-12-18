'use client';
import { use, useState } from 'react';
import Link from 'next/link';
import { t } from '@/i18n';
import { call, useApi } from '@/lib/client-api';
import { ActionButton, AdminHeader, Loading, ReasonAction, SpecForm, Table } from '@/components/admin/kit';
import { Alert, Badge, Card, Section } from '@/components/ui';
import { date, dateTime, rwf } from '@/lib/format';

const s = t.admin.members;
type Detail = {
  id: string;
  email: string;
  phone: string | null;
  status: string;
  createdAt: string;
  lastLoginAt: string | null;
  emailVerifiedAt: string | null;
  totpEnabledAt: string | null;
  profile: { firstName: string; lastName: string; headline: string | null; country: string | null; careerStage: string | null; completeness: number; mentorStatus: string; mentorTopics?: string[]; studentVerifiedUntil: string | null } | null;
  roles: { id: string; role: string; scopeId: string | null }[];
  memberships: { id: string; tierId: string; status: string; source: string; startAt: string; endAt: string | null; grantReason: string | null }[];
  payments: { id: string; amountRwf: number; status: string; method: string; purpose: string; createdAt: string; receipt: { number: string } | null }[];
  registrations: { id: string; status: string; event: { title: string; startsAt: string } }[];
  certificates: { id: string; code: string; title: string; issuedAt: string; revokedAt: string | null }[];
  verifications: { id: string; kind: string; status: string; createdAt: string }[];
  audit: { id: string; action: string; entity: string; createdAt: string }[];
  enforcement: { id: string; action: string; reason: string; createdAt: string }[];
};
type Tier = { id: string; key: string; name: string };

export default function MemberDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data, error, reload } = useApi<Detail>(`/admin/members/${id}`);
  const tiers = useApi<Tier[]>('/admin/tiers').data ?? [];
  const [done, setDone] = useState<string | null>(null);
  if (!data) return <Loading error={error} />;
  const p = data.profile;
  const tierName = (tid: string) => tiers.find((x) => x.id === tid)?.name ?? tid.slice(0, 8);
  const after = async (msg = t.admin.common.saved) => {
    setDone(msg);
    await reload();
  };
  return (
    <>
      <p className="mb-2 text-sm">
        <Link href="/admin/members">{s.title}</Link>
      </p>
      <AdminHeader title={p ? `${p.firstName} ${p.lastName}` : data.email} intro={`${data.email}${data.phone ? ` · ${data.phone}` : ''}`} />
      {done && (
        <div className="mb-3">
          <Alert tone="success">{done}</Alert>
        </div>
      )}
      <div className="mb-6 flex flex-wrap gap-2">
        <Badge tone={data.status === 'active' ? 'green' : 'warn'}>{t.labels.accountStatus[data.status] ?? data.status}</Badge>
        {data.roles.map((r) => (
          <Badge key={r.id} tone="forest">
            {t.labels.role[r.role] ?? r.role}
          </Badge>
        ))}
        {p?.careerStage && <Badge>{t.labels.careerStage[p.careerStage] ?? p.careerStage}</Badge>}
        <Badge>{`${s.completeness} ${p?.completeness ?? 0}%`}</Badge>
        <Badge>{`${s.joined} ${date(data.createdAt)}`}</Badge>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Section title={t.admin.common.actions}>
          <Card className="grid gap-3">
            <div className="flex flex-wrap gap-2">
              {data.status === 'active' ? (
                <ReasonAction label={s.suspend} variant="danger" onConfirm={(reason) => call('POST', `/admin/members/${id}/status`, { action: 'suspend', reason }).then(() => after())} />
              ) : (
                <ReasonAction label={s.reactivate} onConfirm={(reason) => call('POST', `/admin/members/${id}/status`, { action: 'reactivate', reason }).then(() => after())} />
              )}
              <ReasonAction label={s.warn} onConfirm={(reason) => call('POST', `/admin/members/${id}/status`, { action: 'warn', reason }).then(() => after())} />
            </div>
            {p?.mentorStatus === 'applied' && (
              <div>
                <p className="mb-2 font-semibold">{s.mentorDecision}</p>
                <div className="flex gap-2">
                  <ActionButton label={s.approve} variant="primary" onClick={() => call('POST', `/admin/members/${id}/mentor`, { approve: true }).then(() => after())} />
                  <ActionButton label={s.reject} onClick={() => call('POST', `/admin/members/${id}/mentor`, { approve: false }).then(() => after())} />
                </div>
              </div>
            )}
          </Card>
        </Section>

        <Section title={s.addRole}>
          <Card>
            <ul className="mb-3 grid gap-2">
              {data.roles.map((r) => (
                <li key={r.id} className="flex flex-wrap items-center justify-between gap-2">
                  <span>{t.labels.role[r.role] ?? r.role}</span>
                  <ActionButton label={s.removeRole} variant="ghost" onClick={() => call('DELETE', `/admin/roles/${r.id}`).then(() => after())} />
                </li>
              ))}
            </ul>
            <SpecForm
              submitLabel={s.addRole}
              fields={[
                { name: 'role', label: s.role, type: 'select', required: true, options: Object.entries(t.labels.role).map(([value, label]) => ({ value, label })) },
                { name: 'scopeId', label: t.admin.f.pillar, nullable: true, hint: t.admin.misc.scopeHint },
                { name: 'reason', label: t.admin.common.reason, required: true },
              ]}
              initial={{ role: 'moderator' }}
              onSubmit={(b) => call('POST', `/admin/members/${id}/roles`, b).then(() => after())}
            />
          </Card>
        </Section>

        <Section title={s.grant}>
          <Card>
            <SpecForm
              submitLabel={s.grant}
              fields={[
                { name: 'tierKey', label: s.tier, type: 'select', options: tiers.map((x) => ({ value: x.key, label: x.name })) },
                { name: 'months', label: s.months, type: 'number', required: true },
                { name: 'reason', label: t.admin.common.reason, required: true },
              ]}
              initial={{ tierKey: 'member', months: 12 }}
              onSubmit={(b) => call('POST', `/admin/members/${id}/grant`, b).then(() => after())}
            />
          </Card>
        </Section>

        <Section title={s.cpd}>
          <Card>
            <SpecForm
              submitLabel={s.cpd}
              fields={[
                { name: 'minutes', label: s.minutes, type: 'number', required: true },
                { name: 'description', label: s.description, required: true },
                { name: 'occurredAt', label: t.admin.f.startsOn, type: 'date', required: true },
                { name: 'reason', label: t.admin.common.reason, required: true },
              ]}
              initial={{ occurredAt: new Date().toISOString().slice(0, 10) }}
              onSubmit={(b) => call('POST', `/admin/members/${id}/cpd`, b).then(() => after())}
            />
          </Card>
        </Section>
      </div>

      <Section title={s.memberships} className="mt-6">
        <Table
          rows={data.memberships}
          rowKey={(r) => r.id}
          columns={[
            { label: s.tier, render: (r) => tierName(r.tierId) },
            { label: t.admin.common.status, render: (r) => t.labels.membershipStatus[r.status] ?? r.status },
            { label: t.admin.misc.source, render: (r) => r.source },
            { label: t.admin.f.startsOn, render: (r) => date(r.startAt) },
            { label: t.admin.f.endsOn, render: (r) => date(r.endAt) },
            { label: t.admin.common.actions, render: (r) => r.status === 'active' && <ReasonAction label={s.revoke} variant="ghost" onConfirm={(reason) => call('POST', `/admin/memberships/${r.id}/revoke`, { reason }).then(() => after())} /> },
          ]}
        />
      </Section>

      <Section title={s.payments} className="mt-6">
        <Table
          rows={data.payments}
          rowKey={(r) => r.id}
          columns={[
            { label: t.admin.payments.receipt, render: (r) => r.receipt?.number ?? '' },
            { label: t.admin.payments.amount, render: (r) => rwf(r.amountRwf) },
            { label: t.admin.payments.method, render: (r) => t.labels.method[r.method] ?? r.method },
            { label: t.admin.common.status, render: (r) => t.labels.paymentStatus[r.status] ?? r.status },
            { label: t.admin.common.created, render: (r) => dateTime(r.createdAt) },
          ]}
        />
      </Section>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Section title={t.member.events.title}>
          <Table rows={data.registrations} rowKey={(r) => r.id} columns={[{ label: t.admin.f.title, render: (r) => r.event.title }, { label: t.admin.common.status, render: (r) => t.labels.regStatus[r.status] ?? r.status }, { label: t.admin.f.startsAt, render: (r) => date(r.event.startsAt) }]} />
        </Section>
        <Section title={t.member.certificates.title}>
          <Table
            rows={data.certificates}
            rowKey={(r) => r.id}
            columns={[
              { label: t.admin.f.title, render: (r) => <Link href={`/verify/${r.code}`}>{r.title}</Link> },
              { label: t.admin.common.created, render: (r) => date(r.issuedAt) },
              { label: t.admin.common.actions, render: (r) => (r.revokedAt ? <Badge tone="warn">{s.revoke}</Badge> : <ReasonAction label={s.revoke} variant="ghost" onConfirm={(reason) => call('POST', `/admin/certificates/${r.id}/revoke`, { reason }).then(() => after())} />) },
            ]}
          />
        </Section>
        <Section title={t.admin.verifications.title}>
          <Table rows={data.verifications} rowKey={(r) => r.id} columns={[{ label: t.admin.f.type, render: (r) => t.admin.verifications.kind[r.kind] ?? r.kind }, { label: t.admin.common.status, render: (r) => t.labels.requestStatus[r.status] ?? r.status }, { label: t.admin.common.created, render: (r) => date(r.createdAt) }]} />
        </Section>
        <Section title={t.admin.audit.title}>
          <Table rows={[...data.enforcement.map((e) => ({ id: e.id, action: `${e.action}: ${e.reason}`, createdAt: e.createdAt })), ...data.audit]} rowKey={(r) => r.id} columns={[{ label: t.admin.audit.action, render: (r) => r.action }, { label: t.admin.audit.when, render: (r) => dateTime(r.createdAt) }]} />
        </Section>
      </div>

      <Section title={s.anonymise} className="mt-6">
        <Alert tone="warn">{s.anonymiseWarn}</Alert>
        <div className="mt-3">
          <ReasonAction label={s.anonymise} variant="danger" onConfirm={() => call('POST', `/admin/privacy/anonymise/${id}`).then(() => after())} />
        </div>
      </Section>
    </>
  );
}
