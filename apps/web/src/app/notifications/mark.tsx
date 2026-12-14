'use client';
import { useRouter } from 'next/navigation';
import { t } from '@/i18n';
import { Button } from '@/components/ui';
import { call, useSubmit } from '@/lib/client-api';

export function MarkAllRead() {
  const router = useRouter();
  const { busy, run } = useSubmit();
  return (
    <Button
      variant="secondary"
      busy={busy}
      onClick={() =>
        run(async () => {
          await call('POST', '/me/notifications/read', { all: true });
          router.refresh();
        })
      }
    >
      {t.member.notifications.markAll}
    </Button>
  );
}
