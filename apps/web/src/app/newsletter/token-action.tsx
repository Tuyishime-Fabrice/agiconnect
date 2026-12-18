'use client';
import { useState } from 'react';
import Link from 'next/link';
import { t } from '@/i18n';
import { Alert, Button } from '@/components/ui';
import { call, useSubmit } from '@/lib/client-api';

/**
 * One button that confirms or cancels a newsletter sign-up. It needs a press (not an automatic request on load)
 * so that link scanners in mail systems cannot confirm or cancel on the reader's behalf.
 */
export function TokenAction({ kind, token }: { kind: 'confirm' | 'unsubscribe'; token: string }) {
  const n = t.site.newsletter;
  const { busy, error, run } = useSubmit();
  const [done, setDone] = useState(false);
  if (!token) return <Alert tone="error">{n.missingToken}</Alert>;
  if (done)
    return (
      <div>
        <Alert tone="success">{kind === 'confirm' ? n.confirmed : n.unsubscribed}</Alert>
        <Link href="/" className="btn-pill btn-outline-forest mt-6">
          {n.backHome}
        </Link>
      </div>
    );
  return (
    <div>
      {error && (
        <div className="mb-4">
          <Alert tone="error">{error === '__offline' ? t.common.errorOffline : error}</Alert>
        </div>
      )}
      <Button
        busy={busy}
        variant={kind === 'confirm' ? 'primary' : 'forest'}
        onClick={() =>
          void run(async () => {
            await call('POST', `/newsletter/${kind}`, { token });
            setDone(true);
          })
        }
      >
        {kind === 'confirm' ? n.confirmButton : n.unsubscribeButton}
      </Button>
    </div>
  );
}
