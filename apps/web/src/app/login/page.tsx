import Link from 'next/link';
import { t } from '@/i18n';
import { AuthCard } from '@/components/auth-card';
import { LoginForm, OAuthButtons } from '@/components/auth-forms';
import { oauthProviders } from '@/lib/providers';

export const metadata = { title: 'Sign in' };

export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string; mfa?: string }> }) {
  const { next, mfa } = await searchParams;
  const l = t.auth.login;
  return (
    <AuthCard
      title={l.title}
      footer={
        <>
          {l.noAccount} <Link href="/join">{t.common.joinFree}</Link>
        </>
      }
    >
      {!mfa && <OAuthButtons providers={oauthProviders()} next={next} />}
      <LoginForm next={next} mfa={mfa === '1'} />
    </AuthCard>
  );
}
