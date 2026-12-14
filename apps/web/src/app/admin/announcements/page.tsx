'use client';
import { useState } from 'react';
import { t } from '@/i18n';
import { call, useApi } from '@/lib/client-api';
import { ActionButton, AdminHeader, Loading, SpecForm, Table } from '@/components/admin/kit';
import { Alert, Card, Section } from '@/components/ui';
import { dateTime } from '@/lib/format';
import type { Pillar } from '@/lib/types';

const s = t.admin.announcements;
type Ann = { id: string; title: string; channels: string[]; status: string; recipientCount: number; scheduledAt: string | null; sentAt: string | null; createdAt: string };
type Preview = { recipients: number; whatsappReach: number; whatsappEstimateUsd: number; whatsappCapUsd: number; whatsappSpentUsd: number; whatsappOverCap: boolean };

/** The form keeps the segment flat; the API wants it nested. */
const toBody = (b: Record<string, unknown>) => ({ title: b.title, body: b.body, channels: b.channels, scheduledAt: b.scheduledAt, segment: { tierKeys: b.tierKeys, pillarIds: b.pillarIds, countries: b.countries } });

export default function Announcements() {
  const { data, error, reload } = useApi<Ann[]>('/admin/announcements');
  const pillars = useApi<Pillar[]>('/pillars').data ?? [];
  const tiers = useApi<{ key: string; name: string }[]>('/admin/tiers').data ?? [];
  const [preview, setPreview] = useState<Preview | null>(null);
  const [mode, setMode] = useState<'preview' | 'save'>('preview');
  return (
    <>
      <AdminHeader title={s.title} />
      <Card className="mb-6">
        {preview && (
          <div className="mb-3">
            <Alert tone={preview.whatsappOverCap ? 'warn' : 'info'}>
              {s.audience(preview.recipients, preview.whatsappReach)} {preview.whatsappReach > 0 && s.cost(preview.whatsappEstimateUsd.toFixed(2))}
            </Alert>
          </div>
        )}
        <SpecForm
          fields={[
            { name: 'title', label: s.titleField, required: true },
            { name: 'scheduledAt', label: s.scheduledAt, type: 'datetime' },
            { name: 'body', label: s.body, type: 'textarea', required: true },
            { name: 'channels', label: s.channels, type: 'multi', options: ['in_app', 'email', 'whatsapp'].map((c) => ({ value: c, label: t.labels.channel[c] ?? c })) },
            { name: 'tierKeys', label: s.tiers, type: 'multi', options: tiers.map((x) => ({ value: x.key, label: x.name })) },
            { name: 'pillarIds', label: s.pillars, type: 'multi', options: pillars.map((p) => ({ value: p.id, label: p.name })) },
            { name: 'countries', label: s.countries, type: 'list' },
          ]}
          initial={{ channels: ['in_app', 'email'] }}
          submitLabel={mode === 'preview' ? s.preview : s.save}
          onSubmit={async (b) => {
            if (mode === 'preview') {
              setPreview(await call<Preview>('POST', '/admin/announcements/preview', toBody(b)));
              setMode('save');
            } else {
              await call('POST', '/admin/announcements', toBody(b));
              setPreview(null);
              setMode('preview');
              await reload();
            }
          }}
        />
      </Card>
      <Section title={t.admin.common.all}>
        {!data ? (
          <Loading error={error} />
        ) : (
          <Table
            rows={data}
            rowKey={(r) => r.id}
            columns={[
              { label: s.titleField, render: (r) => <strong>{r.title}</strong> },
              { label: s.channels, render: (r) => r.channels.map((c) => t.labels.channel[c] ?? c).join(', ') },
              { label: t.admin.common.status, render: (r) => t.labels.requestStatus[r.status] ?? t.labels.contentStatus[r.status] ?? r.status },
              { label: s.sent, render: (r) => (r.sentAt ? `${dateTime(r.sentAt)} (${r.recipientCount})` : dateTime(r.scheduledAt)) },
              { label: t.admin.common.actions, render: (r) => ['draft', 'scheduled'].includes(r.status) && <ActionButton label={s.send} variant="primary" onClick={() => call('POST', `/admin/announcements/${r.id}/send`).then(reload)} /> },
            ]}
          />
        )}
      </Section>
    </>
  );
}
