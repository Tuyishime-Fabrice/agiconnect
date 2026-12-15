import type { Request } from 'express';

export interface InitiateInput {
  txRef: string; // our payment id
  amountRwf: number;
  method: 'mtn_momo' | 'airtel_money' | 'card';
  msisdn?: string | null;
  email: string;
  name: string;
  redirectUrl: string;
}

export interface InitiateResult {
  providerRef?: string;
  checkoutUrl?: string;
  /** Text shown to the member, for example "Approve the request on your phone". */
  instructions?: string;
}

export type ProviderStatus = 'pending' | 'successful' | 'failed';

export interface WebhookResult {
  eventId: string;
  txRef: string;
  providerRef?: string;
  status: ProviderStatus;
  amountRwf?: number;
  failureCode?: string;
}

export interface PaymentProvider {
  readonly name: string;
  initiate(input: InitiateInput): Promise<InitiateResult>;
  verifyWebhook(req: Request): boolean;
  parseWebhook(body: unknown): WebhookResult | null;
  /** providerRef is the reference initiate() returned, when known; providers that look up by txRef ignore it. */
  query(txRef: string, providerRef?: string | null): Promise<{ status: ProviderStatus; amountRwf?: number; providerRef?: string; failureCode?: string }>;
  refund(providerRef: string, amountRwf: number): Promise<{ ok: boolean; ref?: string; error?: string }>;
}

export const PAYMENT_PROVIDER = Symbol('PAYMENT_PROVIDER');
