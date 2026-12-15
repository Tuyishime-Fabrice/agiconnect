'use client';
import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { t } from '@/i18n';
import { Alert, Button, Card, LinkButton } from '@/components/ui';
import { MoMoForm } from '@/components/pay';
import { ProblemError, call, useSubmit } from '@/lib/client-api';
import { date, rwf } from '@/lib/format';
import type { PaymentView, Problem } from '@/lib/types';

interface Quote {
  tier: { key: string; name: string; durationMonths: number };
  mode: 'new' | 'renewal' | 'upgrade';
  listPriceRwf: number;
  discountRwf: number;
  creditRwf: number;
  totalRwf: number;
  startsAt: string;
  endsAt: string;
}

function newKey() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
}

export function Checkout({ tier, phone }: { tier: string; phone: string | null }) {
  const c = t.member.checkout;
  const router = useRouter();
  const [quote, setQuote] = useState<Quote | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState<string | null>(null);
  // One idempotency key per checkout attempt, so a double tap or a retry on a bad network never charges twice.
  const [key] = useState(newKey);
  const pay = useSubmit();

  const load = useCallback(
    async (waiverCode?: string) => {
      try {
        setQuote(await call<Quote>('POST', '/membership/quote', { tierKey: tier, waiverCode: waiverCode || undefined }));
        setCodeError(null);
      } catch (e) {
        if (e instanceof ProblemError) {
          if (waiverCode && e.problem.errors?.some((x) => x.field === 'waiverCode')) setCodeError(e.problem.errors.find((x) => x.field === 'waiverCode')!.message);
          else setProblem(e.problem);
        }
      }
    },
    [tier],
  );
  useEffect(() => {
    void load();
  }, [load]);

  const submit = (method: 'mtn_momo' | 'airtel_money' | 'card', phoneInput?: string) =>
    pay.run(async () => {
      const p = await call<PaymentView>('POST', '/membership/checkout', { tierKey: tier, method, phone: phoneInput, waiverCode: code || undefined }, { 'idempotency-key': key });
      router.push(`/pay/${p.id}`);
    });

  if (problem) {
    if (problem.code === 'not_eligible')
      return (
        <Alert tone="info" title={c.notEligible}>
          <LinkButton href="/me/verification" className="mt-3">
            {c.verifyNow}
          </LinkButton>
        </Alert>
      );
    if (problem.code === 'contact_sales')
      return (
        <Alert tone="info" title={c.contactSales}>
          <LinkButton href="/contact?topic=organisation" className="mt-3">
            {t.pub.membership.contactUs}
          </LinkButton>
        </Alert>
      );
    return <Alert tone="error">{problem.title === 'offline' ? t.common.errorOffline : problem.title}</Alert>;
  }
  if (!quote) return <p role="status">{t.common.loading}</p>;

  return (
    <div className="space-y-4">
      <Card>
        <dl className="tabular space-y-2 text-sm">
          <div className="flex justify-between">
            <dt>{c.plan}</dt>
            <dd className="font-semibold">{quote.tier.name}</dd>
          </div>
          <div className="flex justify-between">
            <dt>{c.price}</dt>
            <dd>{rwf(quote.listPriceRwf)}</dd>
          </div>
          {quote.discountRwf > 0 && (
            <div className="flex justify-between text-green-700">
              <dt>{c.discount}</dt>
              <dd>- {rwf(quote.discountRwf)}</dd>
            </div>
          )}
          {quote.creditRwf > 0 && (
            <div className="flex justify-between text-green-700">
              <dt>{c.credit}</dt>
              <dd>- {rwf(quote.creditRwf)}</dd>
            </div>
          )}
          <div className="display flex justify-between border-t border-dashed border-navy-200 pt-3 text-lg">
            <dt>{c.total}</dt>
            <dd>{rwf(quote.totalRwf)}</dd>
          </div>
        </dl>
        <p className="mt-2 text-xs text-slate-500">{c.period(date(quote.startsAt), date(quote.endsAt))}</p>
        {c.mode[quote.mode] && <p className="mt-1 text-xs text-slate-500">{c.mode[quote.mode]}</p>}
      </Card>
      <details className="rounded-3xl border border-navy-100/70 bg-white p-4">
        <summary className="cursor-pointer text-sm font-semibold">{c.waiver}</summary>
        <div className="mt-3 flex gap-2">
          <input
            aria-label={c.waiver}
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            className="min-h-11 min-w-0 flex-1 rounded-full border border-navy-200 px-4 font-mono uppercase"
            aria-invalid={!!codeError || undefined}
          />
          <Button type="button" variant="secondary" onClick={() => load(code)}>
            {c.apply}
          </Button>
        </div>
        {codeError && <p className="mt-1 text-sm font-semibold text-terracotta-700">{codeError}</p>}
      </details>
      {pay.error && <Alert tone="error">{pay.error === '__offline' ? t.common.errorOffline : pay.error}</Alert>}
      <Card>
        {quote.totalRwf === 0 ? (
          <Button className="w-full" busy={pay.busy} onClick={() => submit('mtn_momo')}>
            {c.payFree}
          </Button>
        ) : (
          <MoMoForm amount={quote.totalRwf} defaultPhone={phone} busy={pay.busy} fieldError={pay.fields.phone} onPay={(m, p) => submit(m, p)} />
        )}
      </Card>
    </div>
  );
}
