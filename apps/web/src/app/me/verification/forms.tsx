'use client';
import { useState } from 'react';
import { t } from '@/i18n';
import { Alert, Button, Card, Input, Select, TextArea } from '@/components/ui';
import { call, useSubmit } from '@/lib/client-api';

export function InstitutionForm() {
  const v = t.member.verification;
  const { busy, error, fields, run } = useSubmit();
  const [sent, setSent] = useState(false);
  return (
    <Card className="mb-4">
      <h2 className="mb-3 text-lg font-bold">{v.instTitle}</h2>
      {sent ? (
        <Alert tone="success">{v.instSent}</Alert>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const email = new FormData(e.currentTarget).get('email');
            void run(async () => {
              await call('POST', '/me/verification/institution-email', { email });
              setSent(true);
            });
          }}
        >
          {error && <Alert tone="error">{error}</Alert>}
          <Input name="email" type="email" label={v.instEmail} required error={fields.email} />
          <Button type="submit" busy={busy}>
            {v.instSend}
          </Button>
        </form>
      )}
    </Card>
  );
}

export function ProofForm() {
  const v = t.member.verification;
  const { busy, error, run } = useSubmit();
  const [sent, setSent] = useState(false);
  return (
    <Card>
      <h2 className="mb-3 text-lg font-bold">{v.proofTitle}</h2>
      {sent ? (
        <Alert tone="success">{v.uploaded}</Alert>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            void run(async () => {
              await call('POST', '/me/verification', fd);
              setSent(true);
            });
          }}
        >
          {error && <Alert tone="error">{error}</Alert>}
          <Select name="kind" label={v.kind} options={v.kinds} />
          <div className="mb-4">
            <label htmlFor="file" className="mb-1 block text-sm font-semibold">
              {v.file}
            </label>
            <input id="file" name="file" type="file" required accept="application/pdf,image/jpeg,image/png" className="block text-sm" />
          </div>
          <TextArea name="note" label={v.note} rows={2} maxLength={1000} />
          <Button type="submit" busy={busy}>
            {v.upload}
          </Button>
        </form>
      )}
    </Card>
  );
}
