'use client';
import { useState } from 'react';
import { t } from '@/i18n';
import { Alert, Button, Input, Select, TextArea } from '@/components/ui';
import { call, useSubmit } from '@/lib/client-api';

export function ContactForm({ topic }: { topic?: string }) {
  const c = t.pub.contact;
  const { busy, error, fields, run } = useSubmit();
  const [done, setDone] = useState(false);
  if (done) return <Alert tone="success">{c.sent}</Alert>;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        void run(async () => {
          const topic = c.topics.find((x) => x.value === f.get('topic'))?.label ?? String(f.get('topic'));
          await call('POST', '/contact', { name: f.get('name'), email: f.get('email'), subject: topic, message: f.get('message'), website: String(f.get('website') ?? '') });
          setDone(true);
        });
      }}
    >
      {error && (
        <div className="mb-4">
          <Alert tone="error">{error === '__offline' ? t.common.errorOffline : error}</Alert>
        </div>
      )}
      <Input name="name" label={c.name} required autoComplete="name" maxLength={120} error={fields.name} />
      <Input name="email" type="email" label={c.email} required autoComplete="email" error={fields.email} />
      <Select name="topic" label={c.topic} defaultValue={topic ?? 'membership'} options={c.topics} />
      <TextArea name="message" label={c.message} required rows={6} maxLength={3000} error={fields.message} minLength={10} />
      {/* Honeypot: hidden from people, filled in by bots. */}
      <div aria-hidden="true" className="absolute -left-[9999px]">
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <Button type="submit" busy={busy}>
        {c.send}
      </Button>
    </form>
  );
}
