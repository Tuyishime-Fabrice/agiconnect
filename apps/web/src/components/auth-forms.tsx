'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { t } from '@/i18n';
import { Alert, Button, Check, Input, LinkButton, btn } from './ui';
import { call, useSubmit, ProblemError } from '@/lib/client-api';

const safeNext = (n: string | undefined, fallback: string) => (n && n.startsWith('/') && !n.startsWith('//') ? n : fallback);
const errText = (e: string | null) => (e === '__offline' ? t.common.errorOffline : e);

export function OAuthButtons({ providers, next }: { providers: string[]; next?: string }) {
  if (!providers.length) return null;
  const a = t.auth.join;
  return (
    <div className="mb-4 grid gap-2">
      {providers.includes('google') && (
        <a href={`/api/auth/oauth/google/start?next=${encodeURIComponent(safeNext(next, '/home'))}`} className={btn('secondary', 'w-full')}>
          {a.withGoogle}
        </a>
      )}
      {providers.includes('linkedin') && (
        <a href={`/api/auth/oauth/linkedin/start?next=${encodeURIComponent(safeNext(next, '/home'))}`} className={btn('secondary', 'w-full')}>
          {a.withLinkedIn}
        </a>
      )}
      <p className="my-2 text-center text-sm text-sage-500">{a.or}</p>
    </div>
  );
}

export function JoinForm({ next }: { next?: string }) {
  const a = t.auth.join;
  const router = useRouter();
  const { busy, error, fields, run } = useSubmit();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        void run(async () => {
          const r = await call<{ status: 'signed_in' | 'check_email' }>('POST', '/auth/register', {
            firstName: f.get('firstName'),
            lastName: f.get('lastName'),
            email: f.get('email'),
            password: f.get('password'),
            acceptTerms: f.get('terms') === 'on',
          });
          const after = safeNext(next, '');
          if (r.status === 'signed_in') {
            // Email confirmation is switched off: the account is ready, so go straight to onboarding (a full load refreshes the header).
            window.location.href = `/onboarding${after ? `?next=${encodeURIComponent(after)}` : ''}`;
            return;
          }
          sessionStorage.setItem('agi_next', after);
          router.push(`/check-email?email=${encodeURIComponent(String(f.get('email')))}`);
        });
      }}
    >
      {error && (
        <div className="mb-4">
          <Alert tone="error">{errText(error)}</Alert>
        </div>
      )}
      <div className="grid gap-x-3 sm:grid-cols-2">
        <Input name="firstName" label={a.firstName} required autoComplete="given-name" maxLength={80} error={fields.firstName} />
        <Input name="lastName" label={a.lastName} required autoComplete="family-name" maxLength={80} error={fields.lastName} />
      </div>
      <Input name="email" type="email" label={a.email} required autoComplete="email" inputMode="email" error={fields.email} />
      <Input name="password" type="password" label={a.password} hint={a.passwordHint} required minLength={10} autoComplete="new-password" error={fields.password} />
      <Check
        name="terms"
        required
        label={
          <>
            {a.terms.before}
            <Link href="/legal/terms">{a.terms.terms}</Link>
            {a.terms.middle}
            <Link href="/legal/privacy">{a.terms.privacy}</Link>
          </>
        }
      />
      {fields.acceptTerms && <p className="mb-3 text-sm font-semibold text-red-700">{fields.acceptTerms}</p>}
      <Button type="submit" busy={busy} className="w-full">
        {a.submit}
      </Button>
    </form>
  );
}

export function LoginForm({ next, mfa }: { next?: string; mfa?: boolean }) {
  const l = t.auth.login;
  const { busy, run } = useSubmit();
  const [needTotp, setNeedTotp] = useState(!!mfa);
  const [msg, setMsg] = useState<string | null>(mfa ? l.mfaNeeded : null);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        void run(async () => {
          try {
            await call('POST', '/auth/login', { email: f.get('email'), password: f.get('password'), totp: needTotp ? String(f.get('totp') ?? '').trim() || undefined : undefined });
            window.location.href = safeNext(next, '/home');
          } catch (err) {
            if (err instanceof ProblemError) {
              const code = err.problem.code ?? '';
              if (code === 'totp_required') setNeedTotp(true);
              setMsg(t.auth.errors[code] ?? (err.problem.status === 429 ? t.auth.errors.rate_limited : err.problem.title === 'offline' ? t.common.errorOffline : err.problem.title));
            } else setMsg(t.common.errorGeneric);
          }
        });
      }}
    >
      {msg && (
        <div className="mb-4">
          <Alert tone={mfa && msg === l.mfaNeeded ? 'info' : 'error'}>{msg}</Alert>
        </div>
      )}
      <Input name="email" type="email" label={l.email} required autoComplete="email" inputMode="email" />
      <Input name="password" type="password" label={l.password} required autoComplete="current-password" />
      {needTotp && <Input name="totp" label={l.totp} hint={l.totpHint} required autoComplete="one-time-code" inputMode="numeric" maxLength={10} autoFocus />}
      <Button type="submit" busy={busy} className="w-full">
        {l.submit}
      </Button>
      <p className="mt-4 text-center text-sm">
        <Link href="/forgot-password">{l.forgot}</Link>
      </p>
    </form>
  );
}

export function ResendVerification({ signedIn }: { signedIn: boolean }) {
  const c = t.auth.checkEmail;
  const { busy, run } = useSubmit();
  const [done, setDone] = useState(false);
  if (done) return <Alert tone="success">{c.resent}</Alert>;
  if (!signedIn) return <LinkButton href="/login?next=/check-email" variant="secondary">{t.common.signIn}</LinkButton>;
  return (
    <Button
      variant="secondary"
      busy={busy}
      onClick={() =>
        run(async () => {
          await call('POST', '/auth/resend-verification');
          setDone(true);
        })
      }
    >
      {c.resend}
    </Button>
  );
}

export function VerifyEmail({ token }: { token: string }) {
  const v = t.auth.verifyEmail;
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let gone = false;
    call<{ ok: boolean; signedIn: boolean }>('POST', '/auth/verify-email', { token })
      .then((r) => {
        if (gone) return;
        const next = sessionStorage.getItem('agi_next') || '';
        sessionStorage.removeItem('agi_next');
        window.location.href = r.signedIn ? `/onboarding${next ? `?next=${encodeURIComponent(next)}` : ''}` : '/login';
      })
      .catch(() => !gone && setFailed(true));
    return () => {
      gone = true;
    };
  }, [token]);
  if (failed)
    return (
      <Alert tone="error" title={v.failed}>
        <LinkButton href="/check-email" variant="secondary" className="mt-3">
          {v.getNew}
        </LinkButton>
      </Alert>
    );
  return (
    <p className="flex items-center gap-2" role="status">
      <span className="size-5 animate-spin rounded-full border-2 border-green-500 border-r-transparent" aria-hidden="true" />
      {v.working}
    </p>
  );
}

export function ForgotForm() {
  const f = t.auth.forgot;
  const { busy, error, run } = useSubmit();
  const [done, setDone] = useState(false);
  if (done) return <Alert tone="success">{f.sent}</Alert>;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const email = new FormData(e.currentTarget).get('email');
        void run(async () => {
          await call('POST', '/auth/password/forgot', { email });
          setDone(true);
        });
      }}
    >
      {error && <Alert tone="error">{errText(error)}</Alert>}
      <Input name="email" type="email" label={t.auth.login.email} required autoComplete="email" />
      <Button type="submit" busy={busy} className="w-full">
        {f.submit}
      </Button>
    </form>
  );
}

export function ResetForm({ token }: { token: string }) {
  const r = t.auth.reset;
  const { busy, error, fields, run } = useSubmit();
  const [done, setDone] = useState(false);
  if (done)
    return (
      <Alert tone="success" title={r.done}>
        <LinkButton href="/login" className="mt-3">
          {t.common.signIn}
        </LinkButton>
      </Alert>
    );
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const password = new FormData(e.currentTarget).get('password');
        void run(async () => {
          await call('POST', '/auth/password/reset', { token, password });
          setDone(true);
        });
      }}
    >
      {error && (
        <div className="mb-4">
          <Alert tone="error">{errText(error)}</Alert>
        </div>
      )}
      <Input name="password" type="password" label={r.password} hint={t.auth.join.passwordHint} required minLength={10} autoComplete="new-password" error={fields.password} />
      <Button type="submit" busy={busy} className="w-full">
        {r.submit}
      </Button>
    </form>
  );
}
