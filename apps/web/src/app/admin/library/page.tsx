'use client';
import { t } from '@/i18n';
import { useApi } from '@/lib/client-api';
import { Crud, UploadButton } from '@/components/admin/kit';
import { resourceFields } from '@/components/admin/specs';
import type { Pillar } from '@/lib/types';

const s = t.admin.library;
type Res = { id: string; title: string; type: string; accessLevel: string; status: string; fileKey: string | null; audioKey: string | null };

export default function AdminLibrary() {
  const pillars = useApi<Pillar[]>('/pillars').data ?? [];
  return (
    <Crud<Res>
      title={s.title}
      listPath="/admin/resources"
      createPath="/admin/resources"
      updatePath={(r) => `/admin/resources/${r.id}`}
      fields={resourceFields(pillars)}
      columns={[
        { label: t.admin.f.title, render: (r) => <strong>{r.title}</strong> },
        { label: t.admin.f.type, render: (r) => t.labels.resourceType[r.type] ?? r.type },
        { label: t.admin.f.access, render: (r) => r.accessLevel },
        { label: t.admin.common.status, render: (r) => t.labels.contentStatus[r.status] ?? r.status },
        { label: s.upload, render: (r) => [r.fileKey && t.admin.misc.file, r.audioKey && t.admin.misc.audio].filter(Boolean).join(', ') },
      ]}
      extra={(r, reload) => (
        <div className="flex flex-wrap gap-3">
          <UploadButton path={`/admin/resources/${r.id}/file`} label={s.upload} accept="application/pdf" onDone={reload} />
          <UploadButton path={`/admin/resources/${r.id}/file?kind=audio`} label={s.uploadAudio} accept="audio/mpeg,audio/mp4,audio/ogg" onDone={reload} />
        </div>
      )}
    />
  );
}
