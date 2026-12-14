'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { t } from '@/i18n';
import { Alert, Button, Card, Check, Input, Select, TextArea } from '@/components/ui';
import { call, useSubmit } from '@/lib/client-api';

type P = { directoryVisible: boolean; showOrganisation: boolean; openToIntros: boolean; introTopics: string[]; introContact: string; personalisation: boolean; lowDataMode: boolean | null };

export function PrivacyForm({ p }: { p: P }) {
  const s = t.member.privacy;
  const router = useRouter();
  const { busy, error, run } = useSubmit();
  const [ok, setOk] = useState(false);
  return (
    <Card className="mb-6">
      <h2 className="mb-3 text-lg font-bold">{s.visibilityTitle}</h2>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          setOk(false);
          void run(async () => {
            await call('PUT', '/me/privacy', {
              directoryVisible: f.get('directoryVisible') === 'on',
              showOrganisation: f.get('showOrganisation') === 'on',
              openToIntros: f.get('openToIntros') === 'on',
              introTopics: String(f.get('introTopics') ?? '').split(',').map((x) => x.trim()).filter(Boolean),
              introContact: f.get('introContact'),
              personalisation: f.get('personalisation') === 'on',
              lowDataMode: p.lowDataMode ?? undefined,
            });
            setOk(true);
            router.refresh();
          });
        }}
      >
        <Check name="directoryVisible" label={s.directoryVisible} defaultChecked={p.directoryVisible} />
        <Check name="showOrganisation" label={s.showOrganisation} defaultChecked={p.showOrganisation} />
        <Check name="openToIntros" label={s.openToIntros} defaultChecked={p.openToIntros} />
        <Input name="introTopics" label={s.introTopics} defaultValue={p.introTopics.join(', ')} />
        <Select name="introContact" label={s.introContact} defaultValue={p.introContact} options={s.introContactOptions} />
        <Check name="personalisation" label={s.personalisation} hint={s.personalisationHint} defaultChecked={p.personalisation} />
        {error && <Alert tone="error">{error}</Alert>}
        {ok && <Alert tone="success">{s.saved}</Alert>}
        <Button type="submit" busy={busy} className="mt-2">
          {t.common.save}
        </Button>
      </form>
    </Card>
  );
}

export function RequestForm() {
  const s = t.member.privacy;
  const { busy, error, fields, run } = useSubmit();
  const [ok, setOk] = useState(false);
  return (
    <Card className="mb-6">
      <h2 className="mb-3 text-lg font-bold">{s.requestTitle}</h2>
      {ok ? (
        <Alert tone="success">{s.requestSent}</Alert>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            void run(async () => {
              await call('POST', '/me/privacy-requests', { type: f.get('type'), notes: f.get('notes') });
              setOk(true);
            });
          }}
        >
          {error && <Alert tone="error">{error}</Alert>}
          <Select name="type" label={s.requestKind} options={s.requestKinds} />
          <TextArea name="notes" label={s.requestDetails} required minLength={5} maxLength={2000} rows={3} error={fields.notes} />
          <Button type="submit" busy={busy}>
            {s.requestSend}
          </Button>
        </form>
      )}
    </Card>
  );
}

export function DeleteAccount() {
  const s = t.member.privacy;
  const { busy, error, run } = useSubmit();
  const [confirm, setConfirm] = useState('');
  return (
    <Card className="border-terracotta-200">
      <h2 className="text-lg font-bold text-terracotta-800">{s.deleteTitle}</h2>
      <p className="mb-3 text-sm text-slate-600">{s.deleteBody}</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const password = new FormData(e.currentTarget).get('password');
          void run(async () => {
            await call('POST', '/me/delete-account', { password, confirm: 'DELETE' });
            window.location.href = '/?deleted=1';
          });
        }}
      >
        {error && <Alert tone="error">{error}</Alert>}
        <Input name="password" type="password" label={s.deletePassword} required autoComplete="current-password" />
        <Input name="confirm" label={s.deleteConfirm} value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="off" required />
        <Button type="submit" variant="danger" busy={busy} disabled={confirm !== 'DELETE'}>
          {s.delete}
        </Button>
      </form>
    </Card>
  );
}
