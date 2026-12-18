'use client';
import { t } from '@/i18n';
import { call } from '@/lib/client-api';
import { ActionButton, Crud, UploadButton } from '@/components/admin/kit';
import { teamFields } from '@/components/admin/specs';
import { Badge } from '@/components/ui';

const s = t.admin.team;
type M = { id: string; name: string; role: string; bio: string; order: number; published: boolean; photoUrl: string | null };

export default function Team() {
  return (
    <Crud<M>
      title={s.title}
      intro={s.intro}
      listPath="/admin/team"
      createPath="/admin/team"
      updatePath={(r) => `/admin/team/${r.id}`}
      fields={teamFields}
      columns={[
        {
          label: s.photo,
          render: (r) => (r.photoUrl ? <img src={r.photoUrl} alt="" className="keep size-12 rounded-full object-cover" /> : <span className="text-sm text-sage-500">{s.noPhoto}</span>),
        },
        { label: s.name, render: (r) => <strong>{r.name}</strong> },
        { label: s.role, render: (r) => r.role },
        { label: s.order, render: (r) => r.order },
        { label: t.admin.common.status, render: (r) => <Badge tone={r.published ? 'green' : 'neutral'}>{r.published ? s.shown : s.hidden}</Badge> },
      ]}
      extra={(r, reload, close) => (
        <div className="flex flex-wrap items-start gap-2">
          <UploadButton path={`/admin/team/${r.id}/photo`} label={s.upload} accept="image/jpeg,image/png,image/webp" onDone={reload} />
          <ActionButton label={s.remove} variant="danger" onClick={() => call('DELETE', `/admin/team/${r.id}`).then(() => { close(); reload(); })} />
        </div>
      )}
    />
  );
}
