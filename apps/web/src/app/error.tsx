'use client';
import { t } from '@/i18n';
import { StateScreen } from '@/components/state-screen';

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <StateScreen
      code={t.common.errorCode}
      icon="alert"
      title={t.common.errorGeneric}
      actions={
        <>
          <button type="button" onClick={reset} className="btn-pill btn-primary">
            {t.common.retry}
          </button>
          <a href="/" className="btn-pill btn-outline-light">
            {t.common.goHome}
          </a>
        </>
      }
    />
  );
}
