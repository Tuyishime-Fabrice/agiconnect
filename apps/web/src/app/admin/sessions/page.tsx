'use client';
import { useState } from 'react';
import { t } from '@/i18n';
import { call, useApi } from '@/lib/client-api';
import { AdminHeader, Loading, SpecForm, Table } from '@/components/admin/kit';
import { Badge, Button, Card, Select } from '@/components/ui';
import { date, dateTime } from '@/lib/format';

const a = t.benefits.admin;
const s = t.benefits.sessions;
type Row = {
  id: string;
  userId: string;
  kind: string;
  topic: string;
  preferredTimes: string | null;
  status: string;
  monthKey: string;
  scheduledAt: string | null;
  meetingUrl: string | null;
  staffNote: string | null;
  createdAt: string;
  memberName: string | null;
  memberEmail: string | null;
};

/** One-to-one session requests: book a time, mark done, or decline with a reason the member sees (audited). */
export default function AdminSessions() {
  const [status, setStatus] = useState('');
  const { data, error, reload } = useApi<Row[]>(`/admin/sessions${status ? `?status=${status}` : ''}`);
  const [open, setOpen] = useState<string | null>(null);
  const current = data?.find((r) => r.id === open);
  return (
    <>
      <AdminHeader title={a.sessionsTitle} intro={a.sessionsIntro} />
      <div className="mb-4 max-w-xs">
        <Select name="status" label={a.status} value={status} onChange={(e) => setStatus(e.target.value)} options={[{ value: '', label: a.filterAll }, ...Object.entries(s.statuses).map(([value, label]) => ({ value, label }))]} />
      </div>
      {!data ? (
        <Loading error={error} />
      ) : (
        <Table
          rows={data}
          rowKey={(r) => r.id}
          empty={a.empty}
          columns={[
            { label: a.member, render: (r) => <span><strong>{r.memberName ?? r.memberEmail}</strong><span className="block text-xs text-sage-500">{r.memberEmail}</span></span> },
            { label: a.kind, render: (r) => s.kinds[r.kind] ?? r.kind },
            { label: a.topic, render: (r) => <span className="line-clamp-3 max-w-xs">{r.topic}</span> },
            { label: a.status, render: (r) => <Badge tone={r.status === 'scheduled' ? 'green' : r.status === 'requested' ? 'terracotta' : 'neutral'}>{s.statuses[r.status] ?? r.status}</Badge> },
            { label: a.requested, render: (r) => <span>{date(r.createdAt)}<span className="block text-xs text-sage-500">{r.scheduledAt ? dateTime(r.scheduledAt) : r.monthKey}</span></span> },
            { label: a.update, render: (r) => <Button variant="secondary" onClick={() => setOpen(open === r.id ? null : r.id)}>{a.update}</Button> },
          ]}
        />
      )}
      {current && (
        <Card className="mt-6">
          <h2 className="display text-lg">{current.memberName ?? current.memberEmail}</h2>
          <p className="mt-1 whitespace-pre-line text-sm">{current.topic}</p>
          {current.preferredTimes && (
            <p className="mt-1 text-sm text-sage-600">
              {a.preferred}: {current.preferredTimes}
            </p>
          )}
          <div className="mt-4">
            <SpecForm
              key={current.id}
              initial={current}
              fields={[
                { name: 'status', label: a.status, type: 'select', options: Object.entries(s.statuses).map(([value, label]) => ({ value, label })) },
                { name: 'scheduledAt', label: a.scheduledAt, type: 'datetime', nullable: true },
                { name: 'meetingUrl', label: a.meetingUrl, type: 'url', nullable: true },
                { name: 'staffNote', label: a.staffNote, type: 'textarea', nullable: true },
                { name: 'reason', label: a.reason, nullable: true },
              ]}
              onSubmit={async (b) => {
                await call('PUT', `/admin/sessions/${current.id}`, b);
                setOpen(null);
                await reload();
              }}
              onCancel={() => setOpen(null)}
            />
          </div>
        </Card>
      )}
    </>
  );
}
