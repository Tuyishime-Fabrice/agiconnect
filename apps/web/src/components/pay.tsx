'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { detectNetwork } from '@agi/shared/dist/utils';
import { t } from '@/i18n';
import { Button, Input, LinkButton, btn, cx } from './ui';
import { Icon } from './icons';
import { call, useSubmit } from '@/lib/client-api';
import { rwf } from '@/lib/format';
import type { PaymentView } from '@/lib/types';

type Method = 'mtn_momo' | 'airtel_money' | 'card';

/** Mobile money number with network detection (build prompt 3.4). Calls onPay with the method and phone. */
export function MoMoForm({ amount, defaultPhone, onPay, busy, fieldError, label }: { amount: number; defaultPhone?: string | null; onPay: (m: Method, phone: string) => void; busy: boolean; fieldError?: string; label?: string }) {
  const [phone, setPhone] = useState(defaultPhone ? '0' + defaultPhone.slice(3) : '');
  const [method, setMethod] = useState<Method>((defaultPhone && detectNetwork(defaultPhone)) || 'mtn_momo');
  const [touched, setTouched] = useState(false);
  useEffect(() => {
    const n = detectNetwork(phone);
    if (n && !touched) setMethod(n);
  }, [phone, touched]);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onPay(method, phone);
      }}
    >
      <fieldset className="mb-4">
        <legend className="mb-2 text-sm font-semibold">{t.member.checkout.method}</legend>
        <div className="grid grid-cols-2 gap-2">
          {(['mtn_momo', 'airtel_money'] as const).map((m) => (
            <label key={m} className={cx('flex min-h-14 cursor-pointer items-center gap-2 rounded-2xl border-2 px-4 font-bold transition-colors', method === m ? 'border-terracotta-500 bg-terracotta-50' : 'border-forest-100 bg-white hover:border-forest-300')}>
              <input
                type="radio"
                name="method"
                value={m}
                checked={method === m}
                onChange={() => {
                  setTouched(true);
                  setMethod(m);
                }}
                className="accent-forest-500"
              />
              {t.labels.method[m]}
            </label>
          ))}
        </div>
      </fieldset>
      <Input label={t.member.checkout.phone} hint={t.member.checkout.phoneHint} name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="078 123 4567" value={phone} onChange={(e) => setPhone(e.target.value)} error={fieldError} required />
      <p className="mb-4 flex gap-2 text-sm text-sage-600">
        <Icon name="lock" size={16} className="mt-0.5 shrink-0" />
        {t.member.checkout.secure}
      </p>
      <Button type="submit" busy={busy} className="w-full">
        {label ?? t.member.checkout.pay(rwf(amount))}
      </Button>
    </form>
  );
}

function mmss(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Full-screen waiting state: polls the server for the status and never trusts the browser (PAY-02). */
export function PaymentStatus({ initial, retryHref, doneHref }: { initial: PaymentView; retryHref: string; doneHref: string }) {
  const [p, setP] = useState(initial);
  const [now, setNow] = useState(Date.now());
  const [help, setHelp] = useState(false);
  const router = useRouter();
  useEffect(() => {
    if (p.status !== 'pending') return;
    const tick = setInterval(() => setNow(Date.now()), 1000);
    let delay = 2000;
    let stop = false;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        const next = await call<PaymentView>('GET', `/payments/${p.id}`);
        setP(next);
        if (next.status !== 'pending') {
          router.refresh();
          return;
        }
      } catch {
        /* keep polling through short network drops */
      }
      delay = Math.min(delay * 1.3, 8000);
      if (!stop) timer = setTimeout(poll, delay);
    };
    timer = setTimeout(poll, delay);
    return () => {
      stop = true;
      clearInterval(tick);
      clearTimeout(timer);
    };
  }, [p.id, p.status, router]);

  if (p.status === 'pending') {
    if (p.checkoutUrl && p.method === 'card') {
      return (
        <div className="mx-auto max-w-md text-center">
          <LinkButton href={p.checkoutUrl}>{t.member.payment.card}</LinkButton>
        </div>
      );
    }
    const left = new Date(p.expiresAt).getTime() - now;
    return (
      <div className="mx-auto max-w-md text-center" aria-live="polite">
        <div className="mx-auto mb-5 flex size-24 items-center justify-center rounded-full bg-terracotta-500 text-forest-900 ring-8 ring-terracotta-100">
          <Icon name="phone" size={40} />
        </div>
        <h1 className="display text-2xl sm:text-3xl">{t.member.payment.waitingTitle}</h1>
        <p className="mt-2 text-sage-600">{t.member.payment.waitingBody}</p>
        <p className="tabular display mt-5 text-3xl">{rwf(p.amountRwf)}</p>
        <p className="mt-1 text-sm text-sage-500">{t.labels.method[p.method]}</p>
        <p className="mt-4 inline-flex items-center gap-2 text-sm font-semibold">
          <span className="size-4 animate-spin rounded-full border-2 border-terracotta-500 border-r-transparent" aria-hidden="true" />
          <span className="tabular">{t.member.payment.expiresIn(mmss(left))}</span>
        </p>
        <div className="mt-6">
          <button type="button" className="text-sm font-semibold text-green-600 underline" aria-expanded={help} onClick={() => setHelp(!help)}>
            {t.member.payment.noPrompt}
          </button>
          {help && (
            <div className="mt-3 text-left">
              <ul className="list-disc space-y-1 pl-5 text-sm text-sage-600">
                {t.member.payment.noPromptHelp.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
              <LinkButton href={retryHref} variant="secondary" className="mt-3 w-full">
                {t.member.payment.tryAgain}
              </LinkButton>
            </div>
          )}
        </div>
      </div>
    );
  }
  if (p.status === 'successful') {
    return (
      <div className="mx-auto max-w-md text-center" role="status">
        <div className="mx-auto mb-5 flex size-24 items-center justify-center rounded-full bg-green-500 text-white ring-8 ring-green-50">
          <Icon name="check" size={44} />
        </div>
        <h1 className="display text-2xl sm:text-3xl">{t.member.payment.successTitle}</h1>
        <p className="mt-2 text-sage-600">{t.member.payment.successBody}</p>
        {p.purpose === 'membership' && <p className="mt-1 font-semibold text-green-700">{t.member.payment.successMembership}</p>}
        <div className="mt-6 grid gap-2">
          <LinkButton href={doneHref}>{t.member.payment.goHome}</LinkButton>
          {p.receiptNumber && (
            // A plain link: the receipt is an API document, so the router must not prefetch it.
            <a href={`/api/receipts/${p.receiptNumber}`} className={btn('secondary')}>
              {t.member.payment.viewReceipt}
            </a>
          )}
        </div>
      </div>
    );
  }
  const reason = p.status === 'expired' ? t.member.payment.expiredBody : (p.failureCode && t.member.payment.failedReasons[p.failureCode]) || p.failureReason || t.member.payment.failedReasons.declined;
  return (
    <div className="mx-auto max-w-md text-center" role="alert">
      <div className="mx-auto mb-5 flex size-24 items-center justify-center rounded-full bg-red-50 text-red-700 ring-8 ring-red-50/60">
        <Icon name="alert" size={40} />
      </div>
      <h1 className="display text-2xl sm:text-3xl">{p.status === 'expired' ? t.member.payment.expiredTitle : p.status.includes('refunded') ? t.member.payment.refunded : t.member.payment.failedTitle}</h1>
      <p className="mt-2 text-sage-600">{reason}</p>
      <LinkButton href={retryHref} className="mt-6 w-full">
        {t.member.payment.tryAgain}
      </LinkButton>
    </div>
  );
}

export function useEventPay(eventId: string) {
  const router = useRouter();
  const s = useSubmit();
  const pay = (method: Method | null, phone?: string) =>
    s.run(async () => {
      const r = await call<{ registration: { status: string }; payment?: PaymentView }>('POST', `/events/${eventId}/register`, method ? { method, phone } : {});
      if (r.payment) router.push(`/pay/${r.payment.id}`);
      else router.refresh();
    });
  return { ...s, pay };
}

