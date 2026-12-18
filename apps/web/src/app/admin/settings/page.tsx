'use client';
import { useState } from 'react';
import { t } from '@/i18n';
import { call, useApi, useSubmit } from '@/lib/client-api';
import { AdminHeader, Loading } from '@/components/admin/kit';
import { Alert, Badge, Button, Card } from '@/components/ui';

const s = t.admin.settings;
type Setting = { key: string; value: unknown; superAdminOnly: boolean };

function Row({ item, canSuper }: { item: Setting; canSuper: boolean }) {
  const [text, setText] = useState(JSON.stringify(item.value, null, 2));
  const [ok, setOk] = useState(false);
  const { busy, error, setError, run } = useSubmit();
  const locked = item.superAdminOnly && !canSuper;
  const pending = text.includes('FOUNDER TO CONFIRM');
  return (
    <Card>
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <code className="font-semibold">{item.key}</code>
        {item.superAdminOnly && <Badge tone="forest">{s.superOnly}</Badge>}
        {pending && <Badge tone="warn">FOUNDER TO CONFIRM</Badge>}
      </div>
      <label htmlFor={`set-${item.key}`} className="sr-only">
        {s.value}
      </label>
      <textarea id={`set-${item.key}`} className="w-full rounded-lg border border-sage-200 p-2 font-mono text-sm" rows={Math.min(12, text.split('\n').length + 1)} value={text} disabled={locked} onChange={(e) => { setText(e.target.value); setOk(false); }} />
      {error && <Alert tone="error">{error}</Alert>}
      {ok && <p className="text-sm font-semibold text-green-700">{t.admin.common.saved}</p>}
      {!locked && (
        <Button
          variant="secondary"
          busy={busy}
          onClick={() => {
            let value: unknown;
            try {
              value = JSON.parse(text);
            } catch {
              setError(s.invalidJson);
              return;
            }
            void run(async () => {
              await call('PUT', `/admin/settings/${encodeURIComponent(item.key)}`, { value });
              setOk(true);
            });
          }}
        >
          {t.common.save}
        </Button>
      )}
    </Card>
  );
}

/** Preview of the home page numbers, so an admin can check them before turning the section on. */
function NumbersPreview() {
  const { data } = useApi<{ visible: boolean; members: number; events: number; partners: number }>('/admin/numbers');
  if (!data) return null;
  const n = t.admin.numbers;
  return (
    <Card className="mb-4">
      <div className="mb-1 flex flex-wrap items-center gap-2">
        <h2 className="font-semibold">{n.title}</h2>
        <Badge tone={data.visible ? 'green' : 'neutral'}>{data.visible ? n.on : n.off}</Badge>
      </div>
      <p className="mb-3 text-sm text-sage-600">{n.intro}</p>
      <dl className="grid grid-cols-3 gap-3">
        {([
          [n.members, data.members],
          [n.events, data.events],
          [n.partners, data.partners],
        ] as const).map(([label, v]) => (
          <div key={label} className="rounded-2xl bg-paper p-3">
            <dt className="text-sm text-sage-600">{label}</dt>
            <dd className="font-display tabular text-2xl font-extrabold">{v}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}

export default function Settings() {
  const { data, error } = useApi<Setting[]>('/admin/settings');
  const me = useApi<{ user: { roles: string[] } }>('/auth/me').data;
  if (!data) return <Loading error={error} />;
  const canSuper = !!me?.user.roles.includes('super_admin');
  return (
    <>
      <AdminHeader title={s.title} intro={s.intro} />
      <NumbersPreview />
      <div className="grid gap-3 xl:grid-cols-2">
        {data.map((x) => (
          <Row key={x.key} item={x} canSuper={canSuper} />
        ))}
      </div>
    </>
  );
}
