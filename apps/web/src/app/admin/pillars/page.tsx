'use client';
import { useState } from 'react';
import { t } from '@/i18n';
import { call, useApi, useSubmit } from '@/lib/client-api';
import { ActionButton, Crud } from '@/components/admin/kit';
import { pillarFields } from '@/components/admin/specs';
import { Alert, Button, TextArea } from '@/components/ui';

const s = t.admin.pillars;
type Step = { level: string; resourceId: string | null; eventId: string | null; title: string | null };
type P = { id: string; name: string; slug: string; kind: string; colour: string; order: number; archivedAt: string | null; pathway: Step[] };

/** Pathway editor: one line per step, "level | title | resource or event ID". */
function Pathway({ p, reload }: { p: P; reload: () => void }) {
  const [text, setText] = useState(p.pathway.map((x) => [x.level, x.title ?? '', x.resourceId ?? x.eventId ?? ''].join(' | ')).join('\n'));
  const [kind, setKind] = useState<'resource' | 'event'>('resource');
  const { busy, error, run } = useSubmit();
  return (
    <div>
      <h2 className="mb-2 font-semibold">{s.pathway}</h2>
      {error && <Alert tone="error">{error}</Alert>}
      <TextArea name="pathway" label={s.pathwayHelp} rows={6} value={text} onChange={(e) => setText(e.target.value)} />
      <label className="mb-3 flex items-center gap-2 text-sm">
        <input type="checkbox" checked={kind === 'event'} onChange={(e) => setKind(e.target.checked ? 'event' : 'resource')} className="size-5" />
        {s.idsAreEvents}
      </label>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="secondary"
          busy={busy}
          onClick={() =>
            run(async () => {
              const items = text
                .split('\n')
                .map((l) => l.split('|').map((x) => x.trim()))
                .filter((x) => x[0])
                .map(([level, title, ref]) => ({ level, title: title || null, ...(ref ? (kind === 'event' ? { eventId: ref } : { resourceId: ref }) : {}) }));
              await call('PUT', `/admin/pillars/${p.id}/pathway`, { items });
              reload();
            })
          }
        >
          {t.common.save}
        </Button>
        {!p.archivedAt && <ActionButton label={s.archive} variant="danger" onClick={() => call('POST', `/admin/pillars/${p.id}/archive`).then(reload)} />}
      </div>
    </div>
  );
}

export default function Pillars() {
  return (
    <Crud<P>
      title={s.title}
      listPath="/admin/pillars"
      createPath="/admin/pillars"
      updatePath={(r) => `/admin/pillars/${r.id}`}
      fields={pillarFields}
      keep={['sponsorOrganisationId']}
      columns={[
        { label: s.name, render: (r) => <span className="flex items-center gap-2"><span className="size-4 rounded-full" style={{ background: r.colour }} aria-hidden="true" /><strong>{r.name}</strong></span> },
        { label: s.kind, render: (r) => t.admin.misc.pillarKind[r.kind] ?? r.kind },
        { label: s.order, render: (r) => r.order },
        { label: t.admin.common.status, render: (r) => (r.archivedAt ? s.archived : t.labels.contentStatus.active) },
      ]}
      extra={(r, reload) => <Pathway p={r} reload={reload} />}
    />
  );
}
