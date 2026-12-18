'use client';
import { useState } from 'react';
import { t } from '@/i18n';
import { Alert, Badge, Button, Card, Input, Select, TextArea, cx } from '@/components/ui';
import { Icon } from '@/components/icons';
import { call, useSubmit } from '@/lib/client-api';
import { dateTime } from '@/lib/format';

export interface SessionsData {
  monthKey: string;
  limit: number;
  used: number;
  eligible: boolean;
  items: { id: string; kind: string; topic: string; status: string; scheduledAt: string | null; meetingUrl: string | null; staffNote: string | null; createdAt: string }[];
}

const tone = (s: string) => (s === 'scheduled' ? 'green' : s === 'completed' ? 'forest' : s === 'requested' ? 'terracotta' : 'neutral') as 'green' | 'forest' | 'terracotta' | 'neutral';

/** Sessions used this month ("2 of 4"), what is booked, and a short request form. */
export function SessionsCard({ data: initial }: { data: SessionsData }) {
  const s = t.benefits.sessions;
  // Kept here and read again after a request, so the count changes at once without reloading the page.
  const [data, setData] = useState(initial);
  const { busy, error, fields, run } = useSubmit();
  const [sent, setSent] = useState(false);
  const left = Math.max(0, data.limit - data.used);
  const month = data.items.slice(0, 4);
  return (
    <Card className="!p-0">
      <div className="grid gap-6 p-5 sm:p-6 md:grid-cols-[14rem_1fr]">
        <div>
          <p className="display text-4xl text-forest-900" aria-hidden="true">
            {s.used(data.used, data.limit)}
          </p>
          <p className="sr-only">{s.usedLabel(data.used, data.limit)}</p>
          <p className="text-sm font-semibold text-sage-600" aria-hidden="true">
            {s.thisMonth}
          </p>
          <div className="mt-3 flex gap-1.5" aria-hidden="true">
            {Array.from({ length: data.limit }, (_, i) => (
              <span key={i} className={cx('h-2.5 flex-1 rounded-full', i < data.used ? 'bg-terracotta-500' : 'bg-forest-50')} />
            ))}
          </div>
          <p className="mt-3 text-xs text-sage-600">{s.resets}</p>
        </div>
        <div>
          {month.length ? (
            <ul className="divide-y divide-forest-100/70">
              {month.map((i) => (
                <li key={i.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5 first:pt-0">
                  <Badge tone={tone(i.status)}>{s.statuses[i.status] ?? i.status}</Badge>
                  <span className="text-sm font-semibold">{s.kinds[i.kind] ?? i.kind}</span>
                  {i.scheduledAt && i.status === 'scheduled' && <span className="text-sm text-sage-700">{dateTime(i.scheduledAt)}</span>}
                  {i.meetingUrl && (
                    <a href={i.meetingUrl} target="_blank" rel="noopener noreferrer" className="ml-auto inline-flex min-h-11 items-center gap-1 text-sm font-bold">
                      {s.join}
                      <Icon name="external" size={14} />
                    </a>
                  )}
                  {i.staffNote && <p className="w-full text-sm text-sage-700">{i.staffNote}</p>}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-sage-600">{s.none}</p>
          )}
        </div>
      </div>
      <div className="border-t border-dashed border-forest-200 p-5 sm:p-6">
        {sent && (
          <div className="mb-3">
            <Alert tone="success">{s.sent}</Alert>
          </div>
        )}
        {left === 0 ? (
          <p className="text-sm font-semibold text-sage-700">{s.limitReached}</p>
        ) : (
          <details className="group">
            <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-2 font-bold text-forest-500 [&::-webkit-details-marker]:hidden">
              <Icon name="plus" size={18} className="transition-transform group-open:rotate-45" />
              {s.request}
            </summary>
            <form
              className="mt-4 max-w-xl"
              onSubmit={(e) => {
                e.preventDefault();
                const form = e.currentTarget;
                const f = new FormData(form);
                void run(async () => {
                  await call('POST', '/me/sessions', { kind: String(f.get('kind')), topic: String(f.get('topic') ?? ''), preferredTimes: String(f.get('preferredTimes') ?? '') || null });
                  form.reset();
                  setSent(true);
                  setData(await call<SessionsData>('GET', '/me/sessions'));
                });
              }}
            >
              {error && (
                <div className="mb-3">
                  <Alert tone="error">{error === '__offline' ? t.common.errorOffline : error}</Alert>
                </div>
              )}
              <Select name="kind" label={s.kind} options={Object.entries(s.kinds).map(([value, label]) => ({ value, label }))} />
              <TextArea name="topic" label={s.topic} hint={s.topicHint} rows={3} required minLength={10} maxLength={1000} error={fields.topic} />
              <Input name="preferredTimes" label={s.times} hint={s.timesHint} maxLength={300} error={fields.preferredTimes} />
              <Button type="submit" busy={busy}>
                {s.send}
              </Button>
            </form>
          </details>
        )}
      </div>
    </Card>
  );
}
