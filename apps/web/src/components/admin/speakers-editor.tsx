'use client';
import { useState } from 'react';
import { t } from '@/i18n';
import { Alert, Button, Input, Select, TextArea } from '@/components/ui';
import { call, useSubmit } from '@/lib/client-api';
import { UploadButton } from './kit';

type Row = { id?: string; name: string; title: string; bio: string; role: string; photoUrl?: string | null; contactId?: string | null; userId?: string | null };
export type SpeakerRecord = { id: string; name: string | null; title: string | null; bio: string | null; role: string; photoUrl: string | null; contactId: string | null; userId: string | null };

/**
 * Event speakers entered directly: name, job title, short bio, role and photo. Speakers linked to a contact
 * or a member are kept as they are. Photos are added after the list is saved (each speaker needs an id).
 */
export function SpeakersEditor({ eventId, initial, onSaved }: { eventId: string; initial: SpeakerRecord[]; onSaved: () => void }) {
  const a = t.benefits.admin;
  const toRow = (s: SpeakerRecord): Row => ({ id: s.id, name: s.name ?? '', title: s.title ?? '', bio: s.bio ?? '', role: s.role, photoUrl: s.photoUrl, contactId: s.contactId, userId: s.userId });
  const [rows, setRows] = useState<Row[]>(initial.map(toRow));
  const [ok, setOk] = useState(false);
  const { busy, error, run } = useSubmit();
  const set = (i: number, patch: Partial<Row>) => setRows((r) => r.map((x, n) => (n === i ? { ...x, ...patch } : x)));
  const roles = Object.entries(t.listings.roles).map(([value, label]) => ({ value, label }));
  return (
    <div>
      <p className="mb-3 text-sm text-sage-600">{a.speakersIntro}</p>
      {ok && <Alert tone="success">{t.admin.common.saved}</Alert>}
      {error && <Alert tone="error">{error}</Alert>}
      <ol className="space-y-4">
        {rows.map((r, i) => (
          <li key={r.id ?? `new-${i}`} className="rounded-2xl border border-forest-100 p-4">
            {r.contactId || r.userId ? (
              <p className="mb-2 text-sm font-semibold">{r.name || r.contactId || r.userId}</p>
            ) : (
              <Input id={`sp-${i}-name`} name={`sp-${i}-name`} label={a.speakerName} value={r.name} maxLength={120} onChange={(e) => set(i, { name: e.target.value })} />
            )}
            <Input id={`sp-${i}-title`} name={`sp-${i}-title`} label={a.speakerTitle} value={r.title} maxLength={160} onChange={(e) => set(i, { title: e.target.value })} />
            <Select id={`sp-${i}-role`} name={`sp-${i}-role`} label={a.speakerRole} value={r.role} options={roles} onChange={(e) => set(i, { role: e.target.value })} />
            <TextArea id={`sp-${i}-bio`} name={`sp-${i}-bio`} label={a.speakerBio} rows={2} value={r.bio} maxLength={1000} onChange={(e) => set(i, { bio: e.target.value })} />
            <div className="flex flex-wrap items-center gap-3">
              {r.photoUrl && <img src={r.photoUrl} alt="" className="size-12 rounded-full object-cover" />}
              {r.id ? (
                <UploadButton path={`/admin/events/${eventId}/speakers/${r.id}/photo`} label={a.speakerPhoto} accept="image/jpeg,image/png,image/webp" onDone={onSaved} />
              ) : (
                <span className="text-xs text-sage-600">{a.speakerPhotoAfterSave}</span>
              )}
              <Button variant="ghost" onClick={() => setRows((x) => x.filter((_, n) => n !== i))}>
                {a.removeSpeaker}
              </Button>
            </div>
          </li>
        ))}
      </ol>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button variant="secondary" onClick={() => setRows((x) => [...x, { name: '', title: '', bio: '', role: 'speaker' }])}>
          {a.addSpeaker}
        </Button>
        <Button
          busy={busy}
          onClick={() =>
            run(async () => {
              setOk(false);
              await call('PUT', `/admin/events/${eventId}/speakers`, {
                speakers: rows.map((r) => ({ id: r.id, contactId: r.contactId ?? null, userId: r.userId ?? null, name: r.contactId || r.userId ? null : r.name, title: r.title || null, bio: r.bio || null, role: r.role })),
              });
              setOk(true);
              onSaved();
            })
          }
        >
          {a.saveSpeakers}
        </Button>
      </div>
    </div>
  );
}
