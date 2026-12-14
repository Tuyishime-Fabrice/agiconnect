import { t } from '@/i18n';
import { api, requireMember } from '@/lib/server-api';
import { Alert, PageHeader } from '@/components/ui';
import { date } from '@/lib/format';
import { InstitutionForm, ProofForm } from './forms';

export const metadata = { title: 'Verification' };

export default async function Verification() {
  await requireMember('/me/verification');
  const p = await api<{ studentVerifiedUntil: string | null }>('/me/profile');
  const v = t.member.verification;
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title={v.title} intro={v.intro} />
      {p.studentVerifiedUntil && new Date(p.studentVerifiedUntil) > new Date() && (
        <div className="mb-6">
          <Alert tone="success">{v.verifiedUntil(date(p.studentVerifiedUntil))}</Alert>
        </div>
      )}
      <InstitutionForm />
      <ProofForm />
    </div>
  );
}
