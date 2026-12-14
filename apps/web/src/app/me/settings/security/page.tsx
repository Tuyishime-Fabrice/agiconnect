import { t } from '@/i18n';
import { api, getMe } from '@/lib/server-api';
import { redirect } from 'next/navigation';
import { Alert, PageHeader } from '@/components/ui';
import { PasswordForm, PhoneForm, Sessions, Totp } from './forms';

export const metadata = { title: 'Sign-in and security' };

export default async function Security({ searchParams }: { searchParams: Promise<{ mfa?: string }> }) {
  const { mfa } = await searchParams;
  // Staff without two-step sign-in land here, so only sign-in and email verification are required.
  const me = await getMe();
  if (!me) redirect('/login?next=/me/settings/security');
  const sessions = await api<{ id: string; userAgent: string | null; lastSeenAt: string; current: boolean }[]>('/auth/sessions');
  const s = t.member.security;
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title={s.title} />
      {mfa && (
        <div className="mb-4">
          <Alert tone="warn">{s.mfaRequired}</Alert>
        </div>
      )}
      <Totp enabled={me.totpEnabled} />
      <PasswordForm />
      <PhoneForm phone={me.phone} verified={me.phoneVerified} />
      <Sessions list={sessions} />
    </div>
  );
}
