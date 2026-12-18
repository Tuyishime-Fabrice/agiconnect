'use client';
import { useState } from 'react';
import { t } from '@/i18n';
import { Alert, Button, Card, Input, TextArea } from '@/components/ui';
import { Icon } from '@/components/icons';
import { call, useSubmit } from '@/lib/client-api';
import { dateTime } from '@/lib/format';
import type { HackathonDetail, HackathonSubmission } from '@/lib/types';

/** Send or update a hackathon project link. Shown to registered participants while submissions are open. */
export function ProjectForm({ eventId, startsAt, h, registered }: { eventId: string; startsAt: string; h: HackathonDetail; registered: boolean }) {
  const s = t.community.hackathons.submit;
  const { busy, error, fields, run } = useSubmit();
  const [mine, setMine] = useState<HackathonSubmission | null>(h.mySubmission);
  const [sent, setSent] = useState(false);
  const closed = Date.now() > new Date(h.submissionClosesAt).getTime();
  const notYet = Date.now() < new Date(startsAt).getTime();
  return (
    <Card>
      <h2 className="display mb-2 text-xl">{s.title}</h2>
      {mine && (
        <div className="mb-4 rounded-2xl border border-green-100 bg-green-50 p-4 text-sm">
          <p className="flex items-center gap-2 font-bold text-green-700">
            <Icon name="check" size={16} />
            {s.yours(dateTime(mine.submittedAt))}
          </p>
          {mine.teamName && <p className="mt-1 font-semibold text-forest-900">{mine.teamName}</p>}
          {mine.projectUrl && (
            <a href={mine.projectUrl} target="_blank" rel="noopener noreferrer nofollow" className="mt-1 inline-flex min-h-11 items-center gap-1 break-all font-bold">
              {mine.projectUrl}
              <Icon name="external" size={14} className="shrink-0" />
            </a>
          )}
        </div>
      )}
      {!registered ? (
        <p className="text-sm text-sage-700">{s.registerFirst}</p>
      ) : closed ? (
        <p className="text-sm font-semibold text-sage-700">{s.closed}</p>
      ) : notYet || !h.submissionOpen ? (
        <p className="text-sm text-sage-700">{s.opensAt(dateTime(startsAt))}</p>
      ) : (
        <form
          className="max-w-xl"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            void run(async () => {
              const r = await call<HackathonSubmission>('PUT', `/events/${eventId}/submission`, {
                teamName: String(f.get('teamName') ?? '') || null,
                projectUrl: String(f.get('projectUrl') ?? ''),
                projectNote: String(f.get('projectNote') ?? '') || null,
              });
              setMine(r);
              setSent(true);
            });
          }}
        >
          <p className="mb-4 text-sm text-sage-700">{s.intro}</p>
          {sent && (
            <div className="mb-3" role="status">
              <Alert tone="success">{s.sent}</Alert>
            </div>
          )}
          {error && (
            <div className="mb-3">
              <Alert tone="error">{error === '__offline' ? t.common.errorOffline : error}</Alert>
            </div>
          )}
          <Input name="teamName" label={s.teamName} maxLength={80} defaultValue={mine?.teamName ?? ''} error={fields.teamName} />
          <Input name="projectUrl" type="url" inputMode="url" label={s.projectUrl} hint={s.projectUrlHint} required maxLength={500} pattern="https://.+" defaultValue={mine?.projectUrl ?? ''} error={fields.projectUrl} />
          <TextArea name="projectNote" label={s.projectNote} rows={3} maxLength={1000} defaultValue={mine?.projectNote ?? ''} error={fields.projectNote} />
          <Button type="submit" busy={busy}>
            {mine ? s.update : s.send}
          </Button>
        </form>
      )}
    </Card>
  );
}
