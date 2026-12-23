// From the utils file alone: the package index also loads every validation rule and zod, which pages do not need.
import { formatRwf } from '@agi/shared/dist/utils';

const TZ = 'Africa/Kigali';

export const rwf = (n: number) => formatRwf(n);

export function date(d: string | Date | null | undefined): string {
  if (!d) return '';
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: TZ }).format(new Date(d));
}

/** A file size people can read: "120 KB" or "1.4 MB". */
export function fileSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function dateTime(d: string | Date | null | undefined): string {
  if (!d) return '';
  return new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: TZ }).format(new Date(d));
}

export function time(d: string | Date): string {
  return new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: TZ }).format(new Date(d));
}

/** Start and end in Kigali time: the end shows its date too when the event runs over more than one day. */
export function dateTimeRange(start: string | Date, end: string | Date, join: (a: string, b: string) => string): string {
  return join(dateTime(start), date(start) === date(end) ? time(end) : dateTime(end));
}

/** Whole days from now until the date (negative when past). */
export function daysUntil(d: string | Date): number {
  return Math.ceil((new Date(d).getTime() - Date.now()) / 86_400_000);
}

export function hours(minutes: number): string {
  const h = Math.round((minutes / 60) * 10) / 10;
  return `${h} h`;
}

/** Day of the month and short month, in Kigali time, for calendar date blocks. */
export function dayBlock(d: string | Date): { day: string; month: string } {
  const parts = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: TZ }).formatToParts(new Date(d));
  return { day: parts.find((p) => p.type === 'day')?.value ?? '', month: parts.find((p) => p.type === 'month')?.value ?? '' };
}
