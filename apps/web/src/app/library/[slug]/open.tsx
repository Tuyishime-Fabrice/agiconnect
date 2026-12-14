'use client';
import { t } from '@/i18n';
import { Alert, Button, LinkButton } from '@/components/ui';
import { call, useSubmit } from '@/lib/client-api';

export function OpenResource({ id, slug, access, hasAudio }: { id: string; slug: string; access: 'ok' | 'sign_in' | 'upgrade'; hasAudio: boolean }) {
  const l = t.pub.library;
  const { busy, error, run } = useSubmit();
  if (access === 'sign_in') return <LinkButton href={`/login?next=/library/${slug}`}>{t.common.signIn}</LinkButton>;
  if (access === 'upgrade')
    return (
      <Alert tone="info" title={l.locked}>
        {l.lockedBody} <a href="/membership">{t.member.upgrade.cta}</a>
      </Alert>
    );
  const open = (audio: boolean) =>
    run(async () => {
      const r = await call<{ fileUrl: string | null; audioUrl: string | null; url: string | null }>('POST', `/resources/${id}/open`);
      const target = audio ? r.audioUrl : (r.fileUrl ?? r.url ?? r.audioUrl);
      if (target) window.location.href = target;
    });
  return (
    <div className="flex flex-wrap gap-2">
      {error && <Alert tone="error">{error}</Alert>}
      <Button busy={busy} onClick={() => open(false)}>
        {l.open}
      </Button>
      {hasAudio && (
        <Button variant="secondary" busy={busy} onClick={() => open(true)}>
          {l.listen}
        </Button>
      )}
    </div>
  );
}
