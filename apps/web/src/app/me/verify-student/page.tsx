import { t } from '@/i18n';
import { AuthCard } from '@/components/auth-card';
import { Alert } from '@/components/ui';
import { requireMember } from '@/lib/server-api';
import { ConfirmInstitution } from './confirm';

export default async function VerifyStudent({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  await requireMember(`/me/verify-student${token ? `?token=${token}` : ''}`);
  return <AuthCard title={t.auth.verifyStudent.title}>{token ? <ConfirmInstitution token={token} /> : <Alert tone="error">{t.auth.verifyStudent.failed}</Alert>}</AuthCard>;
}
