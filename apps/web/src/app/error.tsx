'use client';
import { t } from '@/i18n';
import { Button, Empty } from '@/components/ui';

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return <Empty icon="alert" title={t.common.errorGeneric} action={<Button onClick={reset}>{t.common.retry}</Button>} />;
}
