'use client';
import { useState } from 'react';
import { t } from '@/i18n';
import { call, useApi } from '@/lib/client-api';
import { ActionButton, AdminHeader, Loading } from '@/components/admin/kit';
import { Badge, Card } from '@/components/ui';
import { dateTime } from '@/lib/format';

const s = t.admin.inbox;
type Msg = { id: string; name: string; email: string; subject: string; message: string; status: string; createdAt: string };

export default function Inbox() {
  const [status, setStatus] = useState('new');
  const { data: all, error, reload } = useApi<Msg[]>('/admin/contact-messages');
  const data = all?.filter((m) => m.status === status) ?? null;
  const set = (id: string, st: string) => call('PUT', `/admin/contact-messages/${id}`, { status: st }).then(reload);
  return (
    <>
      <AdminHeader title={s.title} />
      <div className="mb-3 flex flex-wrap gap-2">
        {['new', 'replied', 'closed'].map((x) => (
          <button key={x} type="button" onClick={() => setStatus(x)} aria-pressed={status === x} className={`rounded-full border px-3 py-1 text-sm font-semibold ${status === x ? 'border-forest-500 bg-forest-500 text-white' : 'border-sage-200 bg-white'}`}>
            {t.labels.requestStatus[x]}
          </button>
        ))}
      </div>
      {!data ? (
        <Loading error={error} />
      ) : !data.length ? (
        <p className="text-sm text-sage-600">{t.admin.common.empty}</p>
      ) : (
        <ul className="grid gap-3">
          {data.map((m) => (
            <li key={m.id}>
              <Card>
                <div className="mb-1 flex flex-wrap items-center gap-2">
                  <strong>{m.subject}</strong>
                  <Badge>{t.labels.requestStatus[m.status] ?? m.status}</Badge>
                </div>
                <p className="text-sm text-sage-600">
                  {`${m.name} · `}
                  <a href={`mailto:${m.email}`}>{m.email}</a>
                  {` · ${dateTime(m.createdAt)}`}
                </p>
                <p className="mt-2 whitespace-pre-line text-sm">{m.message}</p>
                <div className="mt-3 flex gap-2">
                  {m.status !== 'replied' && <ActionButton label={s.replied} onClick={() => set(m.id, 'replied')} />}
                  {m.status !== 'closed' && <ActionButton label={s.closed} variant="ghost" onClick={() => set(m.id, 'closed')} />}
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
