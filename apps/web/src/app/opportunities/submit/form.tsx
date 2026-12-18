'use client';
import { useState } from 'react';
import { t } from '@/i18n';
import { Alert, Button, Check, Input, LinkButton, Select, TextArea } from '@/components/ui';
import { call, useSubmit } from '@/lib/client-api';

export function SubmitForm({ pillars }: { pillars: { id: string; name: string }[] }) {
  const s = t.member.submit;
  const { busy, error, fields, run } = useSubmit();
  const [done, setDone] = useState(false);
  if (done)
    return (
      <Alert tone="success" title={s.sent}>
        <LinkButton href="/me/submissions" variant="secondary" className="mt-3">
          {t.member.submissions.title}
        </LinkButton>
      </Alert>
    );
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const v = (k: string) => (String(f.get(k) ?? '').trim() || null);
        void run(async () => {
          await call('POST', '/opportunities', {
            title: v('title'),
            organisationName: v('organisationName'),
            type: v('type'),
            level: v('level'),
            pillarIds: f.getAll('pillarIds').map(String),
            locationText: v('locationText'),
            remote: f.get('remote') === 'on',
            country: v('country'),
            deadline: v('deadline'),
            rolling: f.get('rolling') === 'on',
            officialUrl: v('officialUrl'),
            description: v('description'),
            eligibility: v('eligibility'),
            contact: v('contact'),
          });
          setDone(true);
        });
      }}
    >
      {error && (
        <div className="mb-4">
          <Alert tone="error">{error === '__offline' ? t.common.errorOffline : error}</Alert>
        </div>
      )}
      <Input name="title" label={s.titleField} required maxLength={200} error={fields.title} />
      <Input name="organisationName" label={s.organisation} required maxLength={160} error={fields.organisationName} />
      <div className="grid gap-x-4 sm:grid-cols-2">
        <Select name="type" label={s.type} options={Object.entries(t.labels.opportunityType).map(([value, label]) => ({ value, label }))} />
        <Select name="level" label={s.level} defaultValue="any" options={Object.entries(t.labels.level).map(([value, label]) => ({ value, label }))} />
      </div>
      <fieldset className="mb-4">
        <legend className="mb-1 text-sm font-semibold">{s.pillars}</legend>
        <div className="grid gap-1 sm:grid-cols-2">
          {pillars.map((p) => (
            <label key={p.id} className="flex min-h-10 items-center gap-2">
              <input type="checkbox" name="pillarIds" value={p.id} className="size-5 accent-forest-500" />
              {p.name}
            </label>
          ))}
        </div>
      </fieldset>
      <Input name="officialUrl" type="url" label={s.url} required placeholder="https://" error={fields.officialUrl} />
      <div className="grid gap-x-4 sm:grid-cols-2">
        <Input name="locationText" label={s.location} maxLength={120} />
        <Input name="country" label={s.country} maxLength={80} />
      </div>
      <Check name="remote" label={s.remote} />
      <div className="grid gap-x-4 sm:grid-cols-2">
        <Input name="deadline" type="date" label={s.deadline} error={fields.deadline} />
      </div>
      <Check name="rolling" label={s.rolling} />
      <TextArea name="description" label={s.description} required rows={6} maxLength={5000} error={fields.description} />
      <TextArea name="eligibility" label={s.eligibility} rows={3} maxLength={2000} />
      <Input name="contact" label={s.contact} maxLength={200} />
      <Button type="submit" busy={busy}>
        {s.send}
      </Button>
    </form>
  );
}
