'use client';
import { useState } from 'react';
import { call, useApi, useSubmit } from '@/lib/client-api';
import { builder as b } from '@/i18n/en/learn-builder';
import { t } from '@/i18n';
import { Loading, ReasonAction, Table } from '@/components/admin/kit';
import { Alert, Button, Select, TextArea } from '@/components/ui';
import { dateTime } from '@/lib/format';

type Person = { userId: string; name: string; email: string; addedAt?: string };

/** Staff choose who teaches the course. Only people with the Instructor role can be added; every change needs a reason. */
export function Instructors({ courseId }: { courseId: string }) {
  const { data, error, reload } = useApi<Person[]>(`/admin/courses/${courseId}/instructors`);
  const candidates = useApi<Person[]>('/admin/learn/instructor-candidates').data;
  const [who, setWho] = useState('');
  const [reason, setReason] = useState('');
  const [open, setOpen] = useState(false);
  const { busy, error: err, fields, run } = useSubmit();
  if (!data) return <Loading error={error} />;
  const free = (candidates ?? []).filter((c) => !data.some((d) => d.userId === c.userId));
  return (
    <section aria-labelledby="in-h" className="space-y-4">
      <div>
        <h2 id="in-h" className="text-lg font-bold">
          {b.people}
        </h2>
        <p className="max-w-3xl text-sm text-sage-700">{b.peopleIntro}</p>
      </div>
      <Table
        rows={data}
        rowKey={(r) => r.userId}
        label={b.people}
        empty={b.peopleNone}
        columns={[
          { label: t.learn.admin.cols.name, render: (r) => <><strong>{r.name || r.email}</strong><span className="block text-xs text-sage-600">{r.email}</span></> },
          { label: b.addedOn, render: (r) => (r.addedAt ? dateTime(r.addedAt) : '') },
          {
            label: t.admin.common.actions,
            render: (r) => (
              <ReasonAction
                label={b.removeInstructor}
                variant="ghost"
                onConfirm={async (why) => {
                  await call('DELETE', `/admin/courses/${courseId}/instructors/${r.userId}`, { reason: why });
                  await reload();
                }}
              />
            ),
          },
        ]}
      />
      {!open ? (
        <Button variant="secondary" onClick={() => setOpen(true)}>
          {b.addInstructor}
        </Button>
      ) : !free.length ? (
        <Alert tone="info">{b.noCandidates}</Alert>
      ) : (
        <form
          className="max-w-xl rounded-3xl border border-forest-100 bg-white p-4"
          onSubmit={(e) => {
            e.preventDefault();
            void run(async () => {
              await call('POST', `/admin/courses/${courseId}/instructors`, { userId: who, reason });
              setOpen(false);
              setWho('');
              setReason('');
              await reload();
            });
          }}
        >
          {err && <Alert tone="error">{err}</Alert>}
          <Select id="in-who" name="userId" label={b.chooseInstructor} hint={b.chooseInstructorHint} value={who} onChange={(e) => setWho(e.target.value)} required options={[{ value: '', label: '' }, ...free.map((c) => ({ value: c.userId, label: `${c.name || c.email} (${c.email})` }))]} />
          <TextArea id="in-reason" name="reason" label={t.admin.common.reason} rows={2} value={reason} onChange={(e) => setReason(e.target.value)} required minLength={3} maxLength={500} error={fields.reason} />
          <div className="flex gap-2">
            <Button type="submit" busy={busy} disabled={!who || reason.trim().length < 3}>
              {b.addInstructor}
            </Button>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              {t.common.cancel}
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}
