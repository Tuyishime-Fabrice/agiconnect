import { t } from '@/i18n';
import { AuthCard } from '@/components/auth-card';
import { VerifyEmail } from '@/components/auth-forms';
import { Alert } from '@/components/ui';

export const metadata = { title: 'Confirm email', robots: { index: false } };

export default async function VerifyEmailPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  return <AuthCard title={t.auth.verifyEmail.title}>{token ? <VerifyEmail token={token} /> : <Alert tone="error">{t.auth.verifyEmail.failed}</Alert>}</AuthCard>;
}
