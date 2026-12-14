'use client';
import { useRouter } from 'next/navigation';
import { t } from '@/i18n';
import { Alert, Button } from '@/components/ui';
import { call, useSubmit } from '@/lib/client-api';

export function Decide({ id }: { id: string }) {
  const s = t.member.intros;
  const router = useRouter();
  const { busy, error, run } = useSubmit();
  const go = (accept: boolean) =>
    run(async () => {
      await call('POST', `/introductions/${id}/${accept ? 'accept' : 'decline'}`);
      router.refresh();
    });
  return (
    <div className="mt-3">
      {error && <Alert tone="error">{error}</Alert>}
      <div className="flex flex-wrap gap-2">
        <Button busy={busy} onClick={() => go(true)}>
          {s.accept}
        </Button>
        <Button variant="secondary" busy={busy} onClick={() => go(false)}>
          {s.decline}
        </Button>
      </div>
    </div>
  );
}
