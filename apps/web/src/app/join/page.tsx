import Link from 'next/link';
import { redirect } from 'next/navigation';
import { t } from '@/i18n';
import { AuthCard } from '@/components/auth-card';
import { JoinForm, OAuthButtons } from '@/components/auth-forms';
import { getMe } from '@/lib/server-api';
import { oauthProviders } from '@/lib/providers';

export const metadata = { title: 'Join' };

export default async function Join({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  if (await getMe()) redirect(next && next.startsWith('/') ? next : '/home');
  const a = t.auth.join;
  return (
    <AuthCard
      title={a.title}
      intro={a.intro}
      footer={
        <>
          {a.haveAccount} <Link href={`/login${next ? `?next=${encodeURIComponent(next)}` : ''}`}>{t.common.signIn}</Link>
        </>
      }
    >
      <OAuthButtons providers={oauthProviders()} next={next} />
      <JoinForm next={next} />
    </AuthCard>
  );
}
