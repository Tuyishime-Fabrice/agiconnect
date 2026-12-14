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
        {item.superAdminOnly && <Badge tone="navy">{s.superOnly}</Badge>}
        {pending && <Badge tone="warn">FOUNDER TO CONFIRM</Badge>}
      </div>
      <label htmlFor={`set-${item.key}`} className="sr-only">
        {s.value}
      </label>
      <textarea id={`set-${item.key}`} className="w-full rounded-lg border border-slate-200 p-2 font-mono text-sm" rows={Math.min(12, text.split('\n').length + 1)} value={text} disabled={locked} onChange={(e) => { setText(e.target.value); setOk(false); }} />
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

export default function Settings() {
  const { data, error } = useApi<Setting[]>('/admin/settings');
  const me = useApi<{ user: { roles: string[] } }>('/auth/me').data;
  if (!data) return <Loading error={error} />;
  const canSuper = !!me?.user.roles.includes('super_admin');
  return (
    <>
      <AdminHeader title={s.title} intro={s.intro} />
      <div className="grid gap-3 xl:grid-cols-2">
        {data.map((x) => (
          <Row key={x.key} item={x} canSuper={canSuper} />
        ))}
      </div>
    </>
  );
}
