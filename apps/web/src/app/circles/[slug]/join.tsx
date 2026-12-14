'use client';
import { useRouter } from 'next/navigation';
import { t } from '@/i18n';
import { Alert, Button, TextArea } from '@/components/ui';
import { call, useSubmit } from '@/lib/client-api';

export function CircleJoin({ id, status, open, application }: { id: string; status: string | null; open: boolean; application: boolean }) {
  const s = t.pub.circles;
  const router = useRouter();
  const { busy, error, run } = useSubmit();
  const inside = status && ['active', 'applied', 'waitlisted'].includes(status);
  if (inside)
    return (
      <Button
        variant="ghost"
        busy={busy}
        onClick={() =>
          run(async () => {
            await call('DELETE', `/circles/${id}/membership`);
            router.refresh();
          })
        }
      >
        {s.leave}
      </Button>
    );
  if (!open) return null;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const motivation = String(new FormData(e.currentTarget).get('motivation') ?? '').trim();
        void run(async () => {
          await call('POST', `/circles/${id}/join`, motivation ? { motivation } : {});
          router.refresh();
        });
      }}
    >
      {error && <Alert tone="error">{error}</Alert>}
      {application && <TextArea name="motivation" label={s.motivation} rows={3} maxLength={600} required />}
      <Button type="submit" busy={busy} className="w-full">
        {application ? s.apply : s.join}
      </Button>
    </form>
  );
}
