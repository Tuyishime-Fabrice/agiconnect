import { redirect } from 'next/navigation';
import { t } from '@/i18n';
import { AuthCard } from '@/components/auth-card';
import { ResendVerification } from '@/components/auth-forms';
import { getMe } from '@/lib/server-api';

export const metadata = { title: 'Check your email' };

export default async function CheckEmail({ searchParams }: { searchParams: Promise<{ email?: string }> }) {
  const { email } = await searchParams;
  const me = await getMe();
  if (me?.emailVerified) redirect('/home');
  const c = t.auth.checkEmail;
  const shown = me?.email ?? email;
  return (
    <AuthCard title={c.title} intro={c.body}>
      {shown && (
        <p className="mb-4 rounded-lg bg-slate-50 p-3 text-center font-semibold">
          <span className="sr-only">{c.email}: </span>
          {shown}
        </p>
      )}
      <p className="mb-3 text-sm text-slate-600">{c.notArrived}</p>
      <ResendVerification signedIn={!!me} />
    </AuthCard>
  );
}
