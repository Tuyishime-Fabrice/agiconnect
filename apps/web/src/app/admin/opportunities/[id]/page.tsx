'use client';
import { use, useEffect, useState } from 'react';
import Link from 'next/link';
import { t } from '@/i18n';
import { call, useApi, useSubmit } from '@/lib/client-api';
import { ActionButton, AdminHeader, Loading, ReasonAction, SpecForm } from '@/components/admin/kit';
import { Alert, Badge, Button, Card, Section } from '@/components/ui';
import { date, dateTime } from '@/lib/format';
import type { Pillar } from '@/lib/types';

const s = t.admin.opps;
type Detail = {
  id: string;
  slug: string;
  title: string;
  organisationName: string;
  type: string;
  level: string;
  pillarIds: string[];
  locationText: string | null;
  remote: boolean;
  hybrid: boolean;
  pay: string;
  salaryText: string | null;
  eligibleCountries: string[];
  country: string | null;
  eligibility: string | null;
  deadline: string | null;
  rolling: boolean;
  officialUrl: string;
  description: string;
  contact: string | null;
  status: string;
  sourceTrustLevel: number;
  submittedVia: string;
  redFlags: { rule: string; description: string }[];
  checklist: Record<string, boolean> | null;
  checklistBy: string | null;
  secondCheckBy: string | null;
  rejectionReason: string | null;
  dueAt: string;
  createdAt: string;
  checklistItems: { key: string; label: string }[];
  reports: { id: string; reason: string; details: string | null; status: string; createdAt: string }[];
  submitter: { email: string; profile: { firstName: string; lastName: string } | null } | null;
};

function Checklist({ o, reload }: { o: Detail; reload: () => void }) {
  const [items, setItems] = useState<Record<string, boolean>>(o.checklist ?? {});
  useEffect(() => setItems(o.checklist ?? {}), [o.checklist]);
  const { busy, error, run } = useSubmit();
  return (
    <Card>
      {error && <Alert tone="error">{error}</Alert>}
      <ul className="mb-3 grid gap-2">
        {o.checklistItems.map((c) => (
          <li key={c.key}>
            <label className="flex min-h-11 items-center gap-3">
              <input type="checkbox" className="size-5 shrink-0 accent-green-600" checked={!!items[c.key]} onChange={(e) => { const v = e.target.checked; setItems((x) => ({ ...x, [c.key]: v })); }} />
              {s.checklistLabels[c.key] ?? c.label}
            </label>
          </li>
        ))}
      </ul>
      <Button variant="secondary" busy={busy} onClick={() => run(() => call('PUT', `/admin/opportunities/${o.id}/checklist`, { items }).then(reload))}>
        {s.saveChecklist}
      </Button>
    </Card>
  );
}

export default function OppReview({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: o, error, reload } = useApi<Detail>(`/admin/opportunities/${id}`);
  const pillars = useApi<Pillar[]>('/pillars').data ?? [];
  const [editing, setEditing] = useState(false);
  if (!o) return <Loading error={error} />;
  const open = ['submitted', 'in_review', 'under_review'].includes(o.status);
  return (
    <>
      <p className="mb-2 text-sm">
        <Link href="/admin/opportunities">{s.title}</Link>
      </p>
      <AdminHeader title={o.title} intro={o.organisationName} />
      <div className="mb-4 flex flex-wrap gap-2">
        <Badge tone="forest">{t.labels.oppStatus[o.status] ?? o.status}</Badge>
        <Badge>{s.level(o.sourceTrustLevel)}</Badge>
        <Badge>{`${s.submittedVia}: ${o.submittedVia}`}</Badge>
        <Badge tone={new Date(o.dueAt) < new Date() && open ? 'bad' : 'neutral'}>{`${s.due} ${dateTime(o.dueAt)}`}</Badge>
      </div>
      {o.redFlags.length > 0 && (
        <div className="mb-4">
          <Alert tone="error" title={s.redFlags}>
            <ul className="list-disc pl-5">
              {o.redFlags.map((f, i) => (
                <li key={i}>{f.description}</li>
              ))}
            </ul>
          </Alert>
        </div>
      )}
      {o.rejectionReason && (
        <div className="mb-4">
          <Alert tone="warn">{o.rejectionReason}</Alert>
        </div>
      )}
      <div className="grid gap-6 xl:grid-cols-[1fr_22rem]">
        <div>
          {editing ? (
            <Card>
              <SpecForm
                initial={o as unknown as Record<string, unknown>}
                onCancel={() => setEditing(false)}
                fields={[
                  { name: 'title', label: t.admin.f.title, required: true },
                  { name: 'organisationName', label: t.admin.f.organisation, required: true },
                  { name: 'type', label: t.admin.f.type, type: 'select', options: Object.entries(t.labels.opportunityType).map(([value, label]) => ({ value, label })) },
                  { name: 'level', label: t.admin.f.level, type: 'select', options: Object.entries(t.labels.level).map(([value, label]) => ({ value, label })) },
                  { name: 'officialUrl', label: t.admin.f.officialUrl, type: 'url', required: true },
                  { name: 'deadline', label: t.admin.f.deadline, type: 'date' },
                  { name: 'rolling', label: t.admin.f.rolling, type: 'checkbox' },
                  { name: 'remote', label: t.admin.f.remote, type: 'checkbox' },
                  { name: 'hybrid', label: t.benefits.admin.hybrid, type: 'checkbox' },
                  { name: 'pay', label: t.benefits.admin.pay, type: 'select', options: Object.entries(t.benefits.admin.payOptions).map(([value, label]) => ({ value, label })) },
                  { name: 'salaryText', label: t.benefits.admin.salaryText, nullable: true },
                  { name: 'locationText', label: t.admin.f.location, nullable: true },
                  { name: 'country', label: t.admin.f.country, nullable: true },
                  { name: 'eligibleCountries', label: t.benefits.admin.eligibleCountries, type: 'list' },
                  { name: 'contact', label: t.admin.f.contact, nullable: true },
                  { name: 'pillarIds', label: t.admin.f.pillars, type: 'multi', options: pillars.map((p) => ({ value: p.id, label: p.name })) },
                  { name: 'eligibility', label: t.admin.f.eligibility, type: 'textarea', nullable: true },
                  { name: 'description', label: t.admin.f.description, type: 'textarea', required: true },
                ]}
                onSubmit={async (b) => {
                  await call('PUT', `/admin/opportunities/${id}`, b);
                  setEditing(false);
                  await reload();
                }}
              />
            </Card>
          ) : (
            <Card>
              <dl className="grid gap-x-4 gap-y-2 text-sm sm:grid-cols-[10rem_1fr]">
                <dt className="font-semibold">{t.admin.f.type}</dt>
                <dd>{t.labels.opportunityType[o.type] ?? o.type}</dd>
                <dt className="font-semibold">{t.admin.f.officialUrl}</dt>
                <dd className="break-all">
                  <a href={o.officialUrl} target="_blank" rel="noopener noreferrer nofollow">
                    {o.officialUrl}
                  </a>
                </dd>
                <dt className="font-semibold">{t.admin.f.deadline}</dt>
                <dd>{o.rolling ? t.admin.f.rolling : date(o.deadline)}</dd>
                <dt className="font-semibold">{t.admin.f.location}</dt>
                <dd>{[o.locationText, o.country, o.remote && t.admin.f.remote, o.hybrid && t.benefits.admin.hybrid].filter(Boolean).join(', ')}</dd>
                <dt className="font-semibold">{t.benefits.admin.pay}</dt>
                <dd>{[t.benefits.admin.payOptions[o.pay] ?? o.pay, o.salaryText].filter(Boolean).join(', ')}</dd>
                <dt className="font-semibold">{t.listings.card.countries}</dt>
                <dd>{o.eligibleCountries.join(', ')}</dd>
                <dt className="font-semibold">{t.admin.f.contact}</dt>
                <dd>{o.contact}</dd>
                <dt className="font-semibold">{s.submitter}</dt>
                <dd>{o.submitter ? `${o.submitter.profile ? `${o.submitter.profile.firstName} ${o.submitter.profile.lastName}, ` : ''}${o.submitter.email}` : ''}</dd>
                <dt className="font-semibold">{t.admin.f.eligibility}</dt>
                <dd className="whitespace-pre-line">{o.eligibility}</dd>
              </dl>
              <h2 className="mb-1 mt-4 font-semibold">{t.admin.f.description}</h2>
              <p className="whitespace-pre-line text-sm">{o.description}</p>
              <div className="mt-4">
                <Button variant="secondary" onClick={() => setEditing(true)}>
                  {s.edit}
                </Button>
              </div>
            </Card>
          )}
          {o.reports.length > 0 && (
            <Section title={s.reportsTitle} className="mt-6">
              <ul className="grid gap-2">
                {o.reports.map((r) => (
                  <li key={r.id}>
                    <Card>
                      <p className="font-semibold">{r.reason}</p>
                      {r.details && <p className="text-sm">{r.details}</p>}
                      <p className="text-xs text-sage-500">{`${dateTime(r.createdAt)} · ${t.labels.requestStatus[r.status] ?? r.status}`}</p>
                    </Card>
                  </li>
                ))}
              </ul>
            </Section>
          )}
        </div>
        <div className="grid content-start gap-4">
          <Section title={s.checklist}>
            <Checklist o={o} reload={reload} />
          </Section>
          {o.sourceTrustLevel === 3 && (
            <Card>
              {o.secondCheckBy ? (
                <Badge tone="green">{s.secondDone}</Badge>
              ) : (
                <ActionButton label={s.secondCheck} onClick={() => call('POST', `/admin/opportunities/${id}/second-check`).then(reload)} />
              )}
            </Card>
          )}
          <Card className="flex flex-wrap gap-2">
            {o.status !== 'published' && <ActionButton label={s.publish} variant="primary" onClick={() => call('POST', `/admin/opportunities/${id}/publish`).then(reload)} />}
            {open && <ReasonAction label={s.reject} variant="danger" onConfirm={(reason) => call('POST', `/admin/opportunities/${id}/reject`, { reason }).then(reload)} />}
            {o.status === 'published' && <ActionButton label={s.archive} onClick={() => call('POST', `/admin/opportunities/${id}/archive`).then(reload)} />}
          </Card>
        </div>
      </div>
    </>
  );
}
