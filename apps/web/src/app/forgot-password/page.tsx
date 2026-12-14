import { t } from '@/i18n';
import { AuthCard } from '@/components/auth-card';
import { ForgotForm } from '@/components/auth-forms';

export const metadata = { title: 'Reset password' };

export default function Forgot() {
  return (
    <AuthCard title={t.auth.forgot.title} intro={t.auth.forgot.intro}>
      <ForgotForm />
    </AuthCard>
  );
}
