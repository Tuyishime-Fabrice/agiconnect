'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { t } from '@/i18n';
import { Alert, Button, LinkButton, Select, TextArea } from '@/components/ui';
import { Icon } from '@/components/icons';
import { MoMoForm, useEventPay } from '@/components/pay';
import { call, useSubmit } from '@/lib/client-api';
import { dateTime, rwf } from '@/lib/format';
import type { EventDetail } from '@/lib/types';

export function EventActions({ e, signedIn, past, phone, googleUrl }: { e: EventDetail; signedIn: boolean; past: boolean; phone: string | null; googleUrl: string }) {
  const s = t.pub.events;
  const router = useRouter();
  const reg = e.myRegistration;
  const going = reg && ['registered', 'attended'].includes(reg.status);
  const { pay, busy, error, fields } = useEventPay(e.id);
  const cancel = useSubmit();
  const [paying, setPaying] = useState(false);
  const [ticket, setTicket] = useState<{ qr: string; token: string } | null>(null);
  const back = `/events/${e.slug}`;

  if (!signedIn) {
    return past ? null : <LinkButton href={`/login?next=${encodeURIComponent(back)}`} className="w-full">{s.signInToRegister}</LinkButton>;
  }

  return (
    <div className="space-y-3">
      {error && <Alert tone="error">{error === '__offline' ? t.common.errorOffline : error}</Alert>}
      {cancel.error && <Alert tone="error">{cancel.error}</Alert>}
      {reg?.status === 'registered' && <Alert tone="success">{s.registered}</Alert>}
      {reg?.status === 'waitlisted' && <Alert tone="info">{s.waitlisted}</Alert>}
      {reg?.status === 'attended' && <Alert tone="success">{s.attended}</Alert>}

      {going && e.joinUrl && (
        <LinkButton href={e.joinUrl} className="w-full">
          {s.joinLink}
        </LinkButton>
      )}
      {going && !e.joinUrl && e.joinLinkFrom && !past && <p className="text-sm text-sage-600">{s.joinLinkLater(dateTime(e.joinLinkFrom))}</p>}
      {e.recordingUrl && <LinkButton href={e.recordingUrl} variant="secondary" className="w-full">{s.recording}</LinkButton>}
      {e.slidesUrl && <LinkButton href={e.slidesUrl} variant="secondary" className="w-full">{s.slides}</LinkButton>}
      {e.materialsLocked && (
        <Alert tone="info">
          {t.listings.event.materialsLocked} <a href="/membership">{t.member.upgrade.cta}</a>
        </Alert>
      )}

      {!past && !reg?.status?.match(/registered|waitlisted|attended/) && (
        <>
          {!e.canRegister && e.registerBlockedReason && (
            <Alert tone="info">
              {e.registerBlockedReason} <a href="/membership">{t.member.upgrade.cta}</a>
            </Alert>
          )}
          {e.canRegister && e.priceRwf === 0 && (
            <Button className="w-full" busy={busy} onClick={() => pay(null)}>
              {e.seatsLeft === 0 ? s.joinWaitlist : s.register}
            </Button>
          )}
          {e.canRegister && e.priceRwf > 0 && !paying && (
            <Button className="w-full" onClick={() => setPaying(true)}>
              {s.registerPay(rwf(e.priceRwf))}
            </Button>
          )}
          {e.canRegister && e.priceRwf > 0 && paying && <MoMoForm amount={e.priceRwf} defaultPhone={phone} busy={busy} fieldError={fields.phone} onPay={(m, p) => pay(m, p)} />}
        </>
      )}

      {going && !past && (
        <>
          <div className="rounded-2xl bg-paper p-4">
            <p className="mb-2 text-sm font-bold">{t.listings.event.calendarTitle}</p>
            <ul className="space-y-1 text-sm">
              <li>
                <a href={googleUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 font-semibold">
                  <Icon name="calendar" size={16} />
                  {t.listings.event.google}
                </a>
              </li>
              <li>
                <a href={`/api/events/${e.slug}/calendar.ics`} className="inline-flex min-h-11 items-center gap-2 font-semibold">
                  <Icon name="download" size={16} />
                  {t.listings.event.ics}
                </a>
              </li>
            </ul>
          </div>
          {e.type !== 'webinar' && (
            <Button
              variant="secondary"
              className="w-full"
              onClick={async () => setTicket(await call<{ qr: string; token: string }>('GET', `/events/${e.id}/ticket`))}
            >
              {s.ticket}
            </Button>
          )}
          {ticket && (
            <div className="text-center">
              <img src={ticket.qr} alt={t.member.events.ticketBody} className="keep mx-auto size-60" />
              <p className="tabular mt-1 font-mono text-sm">{ticket.token}</p>
            </div>
          )}
        </>
      )}
      {reg && ['registered', 'waitlisted'].includes(reg.status) && !past && (
        <Button
          variant="ghost"
          className="w-full"
          busy={cancel.busy}
          onClick={() =>
            cancel.run(async () => {
              await call('DELETE', `/events/${e.id}/registration`);
              router.refresh();
            })
          }
        >
          {s.cancel}
        </Button>
      )}
      {past && going && !reg?.feedbackAt && <Feedback eventId={e.id} />}
    </div>
  );
}

function Feedback({ eventId }: { eventId: string }) {
  const s = t.pub.events;
  const { busy, error, run } = useSubmit();
  const [done, setDone] = useState(false);
  if (done) return <Alert tone="success">{s.feedbackThanks}</Alert>;
  return (
    <form
      id="feedback"
      className="border-t border-forest-100/70 pt-3"
      onSubmit={(ev) => {
        ev.preventDefault();
        const f = new FormData(ev.currentTarget);
        void run(async () => {
          await call('POST', `/events/${eventId}/feedback`, { rating: Number(f.get('rating')), text: String(f.get('text') || '') || undefined });
          setDone(true);
        });
      }}
    >
      <h2 className="mb-2 font-bold">{s.feedbackTitle}</h2>
      {error && <Alert tone="error">{error}</Alert>}
      <Select name="rating" label={s.feedbackRating} options={['5', '4', '3', '2', '1'].map((v) => ({ value: v, label: v }))} />
      <TextArea name="text" label={s.feedbackText} rows={3} maxLength={1000} />
      <Button type="submit" busy={busy}>
        {t.common.submit}
      </Button>
    </form>
  );
}
