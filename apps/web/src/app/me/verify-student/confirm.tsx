'use client';
import { useEffect, useState } from 'react';
import { t } from '@/i18n';
import { Alert, LinkButton } from '@/components/ui';
import { call } from '@/lib/client-api';

export function ConfirmInstitution({ token }: { token: string }) {
  const [state, setState] = useState<'working' | 'ok' | 'failed'>('working');
  useEffect(() => {
    call('POST', '/me/verification/institution-email/confirm', { token }).then(
      () => setState('ok'),
      () => setState('failed'),
    );
  }, [token]);
  if (state === 'working') return <p role="status">{t.common.loading}</p>;
  if (state === 'failed') return <Alert tone="error">{t.auth.verifyStudent.failed}</Alert>;
  return (
    <Alert tone="success" title={t.auth.verifyStudent.ok}>
      <LinkButton href="/checkout?tier=member" className="mt-3">
        {t.common.continue}
      </LinkButton>
    </Alert>
  );
}
