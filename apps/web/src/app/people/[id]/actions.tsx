'use client';
import { useState } from 'react';
import { t } from '@/i18n';
import { Alert, Button, Select, TextArea } from '@/components/ui';
import { call, useSubmit } from '@/lib/client-api';

/**
 * Request an introduction, block or report. An approved mentor can be asked for mentoring even when they
 * do not take other introductions; then mentoring is the only reason offered.
 */
export function PersonActions({ id, open, pending, canRequest, mentor = false, reason }: { id: string; open: boolean; pending: boolean; canRequest: boolean; mentor?: boolean; reason?: string }) {
  const s = t.member.people;
  const [sent, setSent] = useState(pending);
  const [blocked, setBlocked] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [reported, setReported] = useState(false);
  const req = useSubmit();
  const other = useSubmit();
  return (
    <div className="space-y-4">
      {(open || mentor) && canRequest && !blocked && (
        sent ? (
          <Alert tone="success">{s.sent}</Alert>
        ) : (
          <form
            id="request"
            className="scroll-mt-28"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              void req.run(async () => {
                await call('POST', '/introductions', { recipientId: id, reason: f.get('reason'), note: f.get('note') });
                setSent(true);
              });
            }}
          >
            <h2 className="mb-3 font-bold">{s.request}</h2>
            {req.error && (
              <div className="mb-3">
                <Alert tone="error">{req.error}</Alert>
              </div>
            )}
            <Select
              name="reason"
              label={s.reason}
              defaultValue={!open ? 'mentoring' : reason && reason in t.labels.introReason ? reason : undefined}
              options={Object.entries(t.labels.introReason)
                .filter(([value]) => open || value === 'mentoring')
                .map(([value, label]) => ({ value, label }))}
            />
            <TextArea name="note" label={s.note} hint={s.noteHint} required minLength={10} maxLength={300} rows={4} error={req.fields.note} />
            <Button type="submit" busy={req.busy} className="w-full">
              {s.send}
            </Button>
          </form>
        )
      )}
      {blocked && <Alert tone="info">{s.blocked}</Alert>}
      {other.error && <Alert tone="error">{other.error}</Alert>}
      {reported && <Alert tone="success">{s.reportSent}</Alert>}
      {reporting && !reported && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const reason = String(new FormData(e.currentTarget).get('reason'));
            void other.run(async () => {
              await call('POST', `/people/${id}/report`, { reason: s.reportCategory, details: reason });
              setReported(true);
            });
          }}
        >
          <TextArea name="reason" label={s.reportReason} required minLength={2} maxLength={1000} rows={3} />
          <Button type="submit" variant="danger" busy={other.busy}>
            {s.report}
          </Button>
        </form>
      )}
      <div className="flex gap-2 border-t border-forest-100/70 pt-3">
        <Button
          variant="ghost"
          busy={other.busy}
          onClick={() =>
            other.run(async () => {
              if (blocked) await call('DELETE', `/people/${id}/block`);
              else await call('POST', `/people/${id}/block`);
              setBlocked(!blocked);
            })
          }
        >
          {blocked ? s.unblock : s.block}
        </Button>
        {!reporting && (
          <Button variant="ghost" onClick={() => setReporting(true)}>
            {s.report}
          </Button>
        )}
      </div>
    </div>
  );
}
