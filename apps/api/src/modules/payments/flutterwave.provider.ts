import type { Request } from 'express';
import { config } from '../../config';
import { safeEqual } from '../../common/crypto';
import type { InitiateInput, InitiateResult, PaymentProvider, ProviderStatus, WebhookResult } from './provider';

/**
 * Flutterwave adapter (decision D-06). Endpoints follow the Flutterwave v3 API as documented at the time of writing.
 * Before go-live the founder supplies sandbox keys and this adapter must be checked against the current
 * documentation in a sandbox run (docs/GO-LIVE-CHECKLIST.md). It is never used in development without keys.
 */
export class FlutterwaveProvider implements PaymentProvider {
  readonly name = 'flutterwave';

  private async call(path: string, init: RequestInit = {}) {
    const c = config();
    if (!c.FLUTTERWAVE_SECRET_KEY) throw new Error('FLUTTERWAVE_SECRET_KEY is not set');
    const r = await fetch(`${c.FLUTTERWAVE_BASE_URL}${path}`, {
      ...init,
      headers: { Authorization: `Bearer ${c.FLUTTERWAVE_SECRET_KEY}`, 'Content-Type': 'application/json', ...(init.headers ?? {}) },
      signal: AbortSignal.timeout(20_000),
    });
    const j = (await r.json().catch(() => ({}))) as { status?: string; message?: string; data?: Record<string, unknown>; meta?: Record<string, unknown> };
    if (!r.ok || j.status === 'error') throw new Error(j.message ?? `flutterwave ${r.status}`);
    return j;
  }

  async initiate(input: InitiateInput): Promise<InitiateResult> {
    if (input.method === 'card') {
      const j = await this.call('/v3/payments', {
        method: 'POST',
        body: JSON.stringify({
          tx_ref: input.txRef,
          amount: input.amountRwf,
          currency: 'RWF',
          redirect_url: input.redirectUrl,
          payment_options: 'card',
          customer: { email: input.email, name: input.name },
          customizations: { title: 'AGI Community' },
        }),
      });
      return { checkoutUrl: String(j.data?.link ?? '') };
    }
    const j = await this.call('/v3/charges?type=mobile_money_rwanda', {
      method: 'POST',
      body: JSON.stringify({
        tx_ref: input.txRef,
        amount: input.amountRwf,
        currency: 'RWF',
        email: input.email,
        phone_number: input.msisdn,
        fullname: input.name,
        redirect_url: input.redirectUrl,
      }),
    });
    const auth = (j.meta?.authorization ?? {}) as { redirect?: string; mode?: string };
    return {
      providerRef: j.data?.id ? String(j.data.id) : undefined,
      checkoutUrl: auth.redirect,
      instructions: 'Approve the payment request on your phone.',
    };
  }

  verifyWebhook(req: Request): boolean {
    const expected = config().FLUTTERWAVE_WEBHOOK_HASH;
    const got = req.headers['verif-hash'];
    return !!expected && typeof got === 'string' && safeEqual(got, expected);
  }

  parseWebhook(body: unknown): WebhookResult | null {
    const b = body as { event?: string; data?: { id?: number; tx_ref?: string; status?: string; amount?: number; processor_response?: string } };
    if (!b?.data?.tx_ref) return null;
    const s = b.data.status;
    const status: ProviderStatus = s === 'successful' ? 'successful' : s === 'failed' ? 'failed' : 'pending';
    return { eventId: `${b.event}:${b.data.id}:${s}`, txRef: b.data.tx_ref, providerRef: String(b.data.id ?? ''), status, amountRwf: b.data.amount, failureCode: status === 'failed' ? 'declined' : undefined };
  }

  async query(txRef: string) {
    try {
      const j = await this.call(`/v3/transactions/verify_by_reference?tx_ref=${encodeURIComponent(txRef)}`);
      const d = j.data as { status?: string; amount?: number; id?: number; currency?: string };
      const status: ProviderStatus = d.status === 'successful' && d.currency === 'RWF' ? 'successful' : d.status === 'failed' ? 'failed' : 'pending';
      return { status, amountRwf: d.amount, providerRef: d.id ? String(d.id) : undefined };
    } catch {
      return { status: 'pending' as const };
    }
  }

  async refund(providerRef: string, amountRwf: number) {
    try {
      const j = await this.call(`/v3/transactions/${encodeURIComponent(providerRef)}/refund`, { method: 'POST', body: JSON.stringify({ amount: amountRwf }) });
      return { ok: true, ref: String((j.data as { id?: number })?.id ?? '') };
    } catch (e) {
      return { ok: false, error: (e as Error).message };
    }
  }
}
