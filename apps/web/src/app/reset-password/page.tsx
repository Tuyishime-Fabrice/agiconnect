import { t } from '@/i18n';
import { AuthCard } from '@/components/auth-card';
import { ResetForm } from '@/components/auth-forms';
import { Alert } from '@/components/ui';

export const metadata = { title: 'Choose a new password', robots: { index: false } };

export default async function Reset({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  return <AuthCard title={t.auth.reset.title}>{token ? <ResetForm token={token} /> : <Alert tone="error">{t.auth.reset.missing}</Alert>}</AuthCard>;
}
