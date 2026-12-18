'use client';
import { useEffect, useState } from 'react';
import { t } from '@/i18n';

/**
 * The visitor's own time for an event, shown under the Kigali time. Rendered after load (the server cannot
 * know the visitor's time zone) and only when it differs from Kigali.
 */
export function LocalTime({ at, className }: { at: string; className?: string }) {
  const [text, setText] = useState<string | null>(null);
  useEffect(() => {
    try {
      const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const d = new Date(at);
      const fmt = (tz: string) => new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: tz }).format(d);
      if (!zone || fmt(zone) === fmt('Africa/Kigali')) return;
      setText(t.listings.time.yours(fmt(zone), zone.replace(/_/g, ' ')));
    } catch {
      // Old browsers without time zone support keep the Kigali time only.
    }
  }, [at]);
  if (!text) return null;
  return <span className={className}>{text}</span>;
}
