'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { t } from '@/i18n';
import { Alert, Button, Card, Input } from '@/components/ui';
import { call, useSubmit } from '@/lib/client-api';
import { dateTime } from '@/lib/format';

export function PasswordForm() {
  const s = t.member.security;
  const { busy, error, fields, run } = useSubmit();
  const [ok, setOk] = useState(false);
  return (
    <Card className="mb-6">
      <h2 className="mb-3 display text-lg">{s.password}</h2>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const f = new FormData(form);
          void run(async () => {
            await call('POST', '/auth/password/change', { current: f.get('current'), password: f.get('password') });
            form.reset();
            setOk(true);
          });
        }}
      >
        {error && <Alert tone="error">{error}</Alert>}
        {ok && <Alert tone="success">{s.changed}</Alert>}
        <Input name="current" type="password" label={s.current} required autoComplete="current-password" />
        <Input name="password" type="password" label={s.new} hint={t.auth.join.passwordHint} required minLength={10} autoComplete="new-password" error={fields.password} />
        <Button type="submit" busy={busy}>
          {t.common.save}
        </Button>
      </form>
    </Card>
  );
}

export function PhoneForm({ phone, verified }: { phone: string | null; verified: boolean }) {
  const s = t.member.security;
  const router = useRouter();
  const [num, setNum] = useState(phone ? '0' + phone.slice(3) : '');
  const [sent, setSent] = useState(false);
  const { busy, error, fields, run } = useSubmit();
  return (
    <Card className="mb-6">
      <h2 className="mb-3 display text-lg">{s.phoneTitle}</h2>
      {verified && phone && <Alert tone="success">{s.phoneVerified(`+${phone}`)}</Alert>}
      {error && <Alert tone="error">{error}</Alert>}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const code = String(new FormData(e.currentTarget).get('code') ?? '');
          void run(async () => {
            if (!sent) {
              await call('POST', '/auth/phone/send', { phone: num });
              setSent(true);
            } else {
              await call('POST', '/auth/phone/verify', { phone: num, code });
              setSent(false);
              router.refresh();
            }
          });
        }}
      >
        <Input name="phone" type="tel" inputMode="tel" label={s.phone} value={num} onChange={(e) => setNum(e.target.value)} required error={fields.phone} />
        {sent && (
          <>
            <p className="mb-2 text-sm text-sage-600">{s.codeSent}</p>
            <Input name="code" label={s.code} inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required error={fields.code} />
          </>
        )}
        <Button type="submit" busy={busy}>
          {sent ? s.verify : s.sendCode}
        </Button>
      </form>
    </Card>
  );
}

export function Totp({ enabled }: { enabled: boolean }) {
  const s = t.member.security;
  const router = useRouter();
  const [setup, setSetup] = useState<{ secret: string; qr: string } | null>(null);
  const [codes, setCodes] = useState<string[] | null>(null);
  const { busy, error, run } = useSubmit();
  return (
    <Card className="mb-6">
      <h2 className="mb-1 display text-lg">{s.totpTitle}</h2>
      <p className="mb-3 text-sm text-sage-600">{enabled ? s.totpOn : s.totpOff}</p>
      {error && <Alert tone="error">{error}</Alert>}
      {codes && (
        <div className="mb-3 rounded-lg border border-terracotta-200 bg-terracotta-50 p-3">
          <p className="font-semibold">{s.recoveryTitle}</p>
          <p className="mb-2 text-sm">{s.recoveryBody}</p>
          <ul className="grid grid-cols-2 gap-1 font-mono text-sm">
            {codes.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
          <Button className="mt-3" variant="secondary" onClick={() => router.refresh()}>
            {t.common.done}
          </Button>
        </div>
      )}
      {!enabled && !setup && !codes && (
        <Button busy={busy} onClick={() => run(async () => setSetup(await call<{ secret: string; qr: string }>('POST', '/auth/totp/setup')))}>
          {s.totpSetup}
        </Button>
      )}
      {!enabled && setup && !codes && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const code = String(new FormData(e.currentTarget).get('code'));
            void run(async () => {
              const r = await call<{ recoveryCodes: string[] }>('POST', '/auth/totp/enable', { code });
              setCodes(r.recoveryCodes);
            });
          }}
        >
          <p className="mb-2 text-sm">{s.totpScan}</p>
          <img src={setup.qr} alt="" className="keep mb-2 size-44" />
          <p className="mb-3 break-all font-mono text-sm">
            {s.totpKey}: {setup.secret}
          </p>
          <Input name="code" label={s.code} inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required />
          <Button type="submit" busy={busy}>
            {s.totpEnable}
          </Button>
        </form>
      )}
      {enabled && !codes && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const code = String(new FormData(e.currentTarget).get('code'));
            void run(async () => {
              await call('POST', '/auth/totp/disable', { code });
              router.refresh();
            });
          }}
        >
          <Input name="code" label={t.auth.login.totp} inputMode="numeric" autoComplete="one-time-code" maxLength={12} required />
          <Button type="submit" variant="secondary" busy={busy}>
            {s.totpDisable}
          </Button>
        </form>
      )}
    </Card>
  );
}

export function Sessions({ list }: { list: { id: string; userAgent: string | null; lastSeenAt: string; current: boolean }[] }) {
  const s = t.member.security;
  const router = useRouter();
  const { busy, run } = useSubmit();
  return (
    <Card>
      <h2 className="mb-3 display text-lg">{s.sessionsTitle}</h2>
      <ul className="divide-y divide-forest-100/70 text-sm">
        {list.map((x) => (
          <li key={x.id} className="flex flex-wrap items-center gap-2 py-2">
            <span className="min-w-0 flex-1">
              <span className="block truncate">{x.userAgent ?? '-'}</span>
              <span className="text-xs text-sage-500">{x.current ? s.thisDevice : s.lastSeen(dateTime(x.lastSeenAt))}</span>
            </span>
            {!x.current && (
              <Button
                variant="ghost"
                busy={busy}
                onClick={() =>
                  run(async () => {
                    await call('DELETE', `/auth/sessions/${x.id}`);
                    router.refresh();
                  })
                }
              >
                {s.signOutDevice}
              </Button>
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}
