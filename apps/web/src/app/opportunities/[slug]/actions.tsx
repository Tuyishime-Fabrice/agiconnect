'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { t } from '@/i18n';
import { Alert, Button, LinkButton, TextArea, btn } from '@/components/ui';
import { Icon } from '@/components/icons';
import { call, useSubmit } from '@/lib/client-api';

export function OppActions({ o, signedIn }: { o: { id: string; slug: string; saved: boolean; officialUrl: string; closed: boolean }; signedIn: boolean }) {
  const s = t.pub.opps;
  const router = useRouter();
  const [saved, setSaved] = useState(o.saved);
  const [justSaved, setJustSaved] = useState(false);
  const { busy, error, run } = useSubmit();
  return (
    <div className="space-y-3">
      {!o.closed && (
        <>
          <a href={o.officialUrl} target="_blank" rel="noopener noreferrer nofollow" className={btn('primary', 'w-full')}>
            {s.apply}
            <Icon name="external" size={18} />
          </a>
          <p className="text-xs text-sage-500">{s.applyNote}</p>
        </>
      )}
      {error && <Alert tone="error">{error}</Alert>}
      {justSaved && <Alert tone="success">{s.savedNote}</Alert>}
      {signedIn ? (
        <Button
          variant="secondary"
          className="w-full"
          busy={busy}
          aria-pressed={saved}
          onClick={() =>
            run(async () => {
              if (saved) await call('DELETE', `/opportunities/${o.id}/save`);
              else await call('PUT', `/opportunities/${o.id}/save`, { remind: true });
              setJustSaved(!saved);
              setSaved(!saved);
              router.refresh();
            })
          }
        >
          <Icon name="bookmark" size={18} />
          {saved ? s.unsave : s.save}
        </Button>
      ) : (
        <LinkButton href={`/login?next=${encodeURIComponent(`/opportunities/${o.slug}`)}`} variant="secondary" className="w-full">
          {s.signInToSave}
        </LinkButton>
      )}
    </div>
  );
}

export function OutcomeForm({ id, current }: { id: string; current: string | null }) {
  const s = t.pub.opps;
  const [value, setValue] = useState(current);
  const { busy, run } = useSubmit();
  return (
    <div className="rounded-xl border border-green-100 bg-green-50 p-4">
      <h2 className="font-bold">{s.outcomeTitle}</h2>
      <p className="mb-3 text-sm text-sage-600">{s.outcomeBody}</p>
      <div className="flex flex-wrap gap-2" role="group" aria-label={s.outcomeTitle}>
        {Object.entries(t.labels.outcome).map(([k, label]) => (
          <button
            key={k}
            type="button"
            disabled={busy}
            aria-pressed={value === k}
            className={btn(value === k ? 'primary' : 'secondary')}
            onClick={() =>
              run(async () => {
                await call('PUT', `/opportunities/${id}/outcome`, { outcome: k });
                setValue(k);
              })
            }
          >
            {label}
          </button>
        ))}
      </div>
      {value && <p className="mt-2 text-sm font-semibold text-green-700">{s.outcomeThanks}</p>}
    </div>
  );
}

export function ReportForm({ id }: { id: string }) {
  const s = t.pub.opps;
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  const { busy, error, run } = useSubmit();
  if (done) return <Alert tone="success">{s.reportThanks}</Alert>;
  if (!open)
    return (
      <button type="button" className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-sage-600 underline" onClick={() => setOpen(true)}>
        <Icon name="flag" size={16} />
        {s.report}
      </button>
    );
  return (
    <form
      className="rounded-xl border border-sage-200 bg-white p-4"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        void run(async () => {
          await call('POST', `/opportunities/${id}/report`, { reason: String(f.get('reason')), details: String(f.get('details') || '') || undefined });
          setDone(true);
        });
      }}
    >
      <fieldset className="mb-3">
        <legend className="mb-2 font-semibold">{s.reportReason}</legend>
        {s.reportReasons.map((r, i) => (
          <label key={r} className="flex min-h-10 items-center gap-2">
            <input type="radio" name="reason" value={r} defaultChecked={i === 0} className="size-5 accent-forest-500" />
            {r}
          </label>
        ))}
      </fieldset>
      <TextArea name="details" label={s.reportDetails} rows={3} maxLength={1000} />
      {error && <Alert tone="error">{error}</Alert>}
      <div className="flex gap-2">
        <Button type="submit" busy={busy}>
          {t.common.submit}
        </Button>
        <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
          {t.common.cancel}
        </Button>
      </div>
    </form>
  );
}
