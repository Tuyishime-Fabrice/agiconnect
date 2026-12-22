import type { InitiateResult, PaymentProvider, ProviderStatus, WebhookResult } from './provider';

/**
 * No payment provider connected yet (PAYMENT_PROVIDER=none, A-27). Paid checkout is closed: PaymentsService refuses
 * it before a payment is created, so nobody is charged or told they paid. Free plans, waivers and payments staff
 * record as offline still work. Replaced by a real provider once the founder supplies keys.
 */
export class NoPaymentProvider implements PaymentProvider {
  readonly name = 'none';
  async initiate(): Promise<InitiateResult> {
    throw new Error('No payment provider is connected');
  }
  verifyWebhook(): boolean {
    return false;
  }
  parseWebhook(): WebhookResult | null {
    return null;
  }
  async query(): Promise<{ status: ProviderStatus }> {
    return { status: 'pending' };
  }
  async refund() {
    return { ok: false, error: 'No payment provider is connected' };
  }
}
