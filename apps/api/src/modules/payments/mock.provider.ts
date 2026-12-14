import { Logger } from '@nestjs/common';
import type { Request } from 'express';
import { hmac, randomToken, safeEqual } from '../../common/crypto';
import { config } from '../../config';
import type { InitiateInput, InitiateResult, PaymentProvider, ProviderStatus, WebhookResult } from './provider';

type Handler = (raw: Buffer, signature: string) => Promise<unknown>;

/**
 * Mock provider for development and tests (F-14). The last digit of the phone number picks the outcome:
 * 1 insufficient funds, 2 timeout (no callback), 3 wrong PIN, 4 duplicate webhook, anything else success.
 * It refuses to run in production (see config.ts).
 */
export class MockPaymentProvider implements PaymentProvider {
  readonly name = 'mock';
  private log = new Logger('MockPay');
  private state = new Map<string, { status: ProviderStatus; amount: number; ref: string; failure?: string }>();
  handler: Handler | null = null;

  static sign(raw: string) {
    return hmac('mockpay:' + raw);
  }

  scenario(msisdn?: string | null): 'success' | 'insufficient_funds' | 'timeout' | 'wrong_pin' | 'duplicate' {
    const d = (msisdn ?? '').slice(-1);
    return ({ '1': 'insufficient_funds', '2': 'timeout', '3': 'wrong_pin', '4': 'duplicate' } as const)[d as '1'] ?? 'success';
  }

  async initiate(input: InitiateInput): Promise<InitiateResult> {
    const ref = 'MOCK-' + randomToken(9);
    const sc = this.scenario(input.msisdn);
    this.state.set(input.txRef, { status: 'pending', amount: input.amountRwf, ref });
    if (sc !== 'timeout') {
      const final: ProviderStatus = sc === 'success' || sc === 'duplicate' ? 'successful' : 'failed';
      const failure = final === 'failed' ? sc : undefined;
      const send = async (n: number) => {
        this.state.set(input.txRef, { status: final, amount: input.amountRwf, ref, failure });
        const raw = JSON.stringify({ id: `evt_${ref}`, txRef: input.txRef, providerRef: ref, status: final, amountRwf: input.amountRwf, failureCode: failure });
        try {
          await this.handler?.(Buffer.from(raw), MockPaymentProvider.sign(raw));
        } catch (e) {
          this.log.warn(`mock webhook ${n} failed: ${(e as Error).message}`);
        }
      };
      setTimeout(() => void send(1).then(() => (sc === 'duplicate' ? send(2) : undefined)), config().MOCK_PAYMENT_DELAY_MS).unref?.();
    }
    return {
      providerRef: ref,
      instructions: input.method === 'card' ? 'Test card payment: it completes on its own in a few seconds.' : 'Approve the payment request on your phone.',
    };
  }

  verifyWebhook(req: Request): boolean {
    const sig = req.headers['x-mock-signature'];
    return typeof sig === 'string' && !!req.rawBody && safeEqual(sig, MockPaymentProvider.sign(req.rawBody.toString()));
  }

  parseWebhook(body: unknown): WebhookResult | null {
    const b = body as Partial<WebhookResult> & { id?: string };
    if (!b?.txRef || !b.status || !b.id) return null;
    return { eventId: b.id, txRef: b.txRef, providerRef: b.providerRef, status: b.status, amountRwf: b.amountRwf, failureCode: b.failureCode };
  }

  async query(txRef: string) {
    const s = this.state.get(txRef);
    return s ? { status: s.status, amountRwf: s.amount, providerRef: s.ref, failureCode: s.failure } : { status: 'pending' as const };
  }

  async refund(providerRef: string) {
    return { ok: true, ref: `RF-${providerRef}` };
  }
}
