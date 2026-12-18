/** Google Calendar "add event" link (no script, no account linking). Times are sent in UTC. */
export function googleCalendarUrl(e: { title: string; summary?: string | null; startsAt: string; endsAt: string; venue?: string | null }, pageUrl: string) {
  const f = (d: string) => new Date(d).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const q = new URLSearchParams({ action: 'TEMPLATE', text: e.title, dates: `${f(e.startsAt)}/${f(e.endsAt)}`, details: `${e.summary ?? ''}\n${pageUrl}`.trim() });
  if (e.venue) q.set('location', e.venue);
  return `https://calendar.google.com/calendar/render?${q.toString()}`;
}
