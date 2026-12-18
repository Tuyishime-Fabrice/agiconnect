'use client';
import { t } from '@/i18n';
import { call, useApi } from '@/lib/client-api';
import { ActionButton, Crud, Loading, Table } from '@/components/admin/kit';
import { circleFields } from '@/components/admin/specs';
import { Badge } from '@/components/ui';
import { date } from '@/lib/format';
import type { Pillar } from '@/lib/types';

const s = t.admin.circles;
type Circle = { id: string; title: string; topic: string; status: string; capacity: number; startsOn: string; endsOn: string; joinMode: string };
type Member = { id: string; userId: string; status: string; motivation: string | null; priority: boolean; sessionsHeld: number; sessionsAttended: number; user: { email: string; profile: { firstName: string; lastName: string } | null } };

function Members({ circle }: { circle: Circle }) {
  const { data, error, reload } = useApi<Member[]>(`/admin/circles/${circle.id}/members`);
  if (!data) return <Loading error={error} />;
  const decide = (userId: string, decision: 'approve' | 'decline') => call('POST', `/admin/circles/${circle.id}/decide`, { userId, decision }).then(reload);
  return (
    <>
      <h2 className="mb-2 font-semibold">{s.members}</h2>
      <Table
        rows={data}
        rowKey={(r) => r.id}
        columns={[
          { label: t.admin.members.name, render: (r) => <span>{r.user.profile ? `${r.user.profile.firstName} ${r.user.profile.lastName}` : r.user.email}{r.priority && <span className="ml-2"><Badge tone="terracotta">{t.admin.misc.priority}</Badge></span>}{r.motivation && <span className="block text-xs text-sage-600">{r.motivation}</span>}</span> },
          { label: t.admin.common.status, render: (r) => t.labels.circleStatus[r.status] ?? r.status },
          { label: t.admin.misc.sessions, render: (r) => `${r.sessionsAttended} / ${r.sessionsHeld}` },
          {
            label: s.decide,
            render: (r) =>
              ['applied', 'waitlisted'].includes(r.status) && (
                <div className="flex gap-2">
                  <ActionButton label={s.approve} variant="primary" onClick={() => decide(r.userId, 'approve')} />
                  <ActionButton label={s.decline} onClick={() => decide(r.userId, 'decline')} />
                </div>
              ),
          },
        ]}
      />
      {circle.status !== 'closed' && (
        <div className="mt-3">
          <ActionButton label={s.close} variant="danger" onClick={() => call('POST', `/admin/circles/${circle.id}/close`).then(reload)} />
        </div>
      )}
    </>
  );
}

export default function AdminCircles() {
  const pillars = useApi<Pillar[]>('/pillars').data ?? [];
  return (
    <Crud<Circle>
      title={s.title}
      listPath="/admin/circles"
      createPath="/admin/circles"
      updatePath={(r) => `/admin/circles/${r.id}`}
      fields={circleFields(pillars)}
      columns={[
        { label: t.admin.f.title, render: (r) => <strong>{r.title}</strong> },
        { label: t.admin.f.topic, render: (r) => r.topic },
        { label: t.admin.common.status, render: (r) => t.labels.contentStatus[r.status] ?? r.status },
        { label: t.admin.f.capacity, render: (r) => r.capacity },
        { label: t.admin.f.startsOn, render: (r) => `${date(r.startsOn)} ${t.admin.misc.to} ${date(r.endsOn)}` },
      ]}
      extra={(r) => <Members circle={r} />}
    />
  );
}
