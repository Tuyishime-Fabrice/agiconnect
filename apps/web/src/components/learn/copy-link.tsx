'use client';
import { useState } from 'react';
import { Icon } from '@/components/icons';
import { lbtn } from './learn-ui';

/** Copies a link and says so; falls back to selecting the text where the clipboard is not available. */
export function CopyLink({ url, label, done }: { url: string; label: string; done: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button
      type="button"
      className={lbtn('secondary')}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(url);
          setOk(true);
          setTimeout(() => setOk(false), 3000);
        } catch {
          window.prompt(label, url);
        }
      }}
    >
      <Icon name={ok ? 'check' : 'copy'} size={18} />
      <span aria-live="polite">{ok ? done : label}</span>
    </button>
  );
}
