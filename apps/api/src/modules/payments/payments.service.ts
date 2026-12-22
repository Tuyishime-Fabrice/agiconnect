import { BadRequestException, ForbiddenException, Inject, Injectable, Logger, NotFoundException, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import type { Request } from 'express';
import type { Payment, Prisma } from '@prisma/client';
import { canTransition, formatRwf, PAYMENT_EXPIRY_MINUTES, type PaymentStatus } from '@agi/shared';
import { PrismaService } from '../../common/prisma.service';
import { SettingsService } from '../../common/settings.service';
import { AuditService } from '../../common/audit.service';
import { NotificationService } from '../../infra/notifications.service';
import { AnalyticsService } from '../../infra/analytics.service';
import { randomToken } from '../../common/crypto';
import type { AuthContext } from '../../common/auth.types';
import { config } from '../../config';
import { M } from '../../i18n/messages';
import { PAYMENT_PROVIDER, type PaymentProvider } from './provider';
import { MockPaymentProvider } from './mock.provider';

/** `after` runs once the payment is committed and the receipt sent, for follow-up messages such as an event confirmation. */
export type Fulfilment = (payment: Payment, tx: Prisma.TransactionClient) => Promise<{ label: string; link: string; after?: () => Promise<void> }>;
export type Reversal = (payment: Payment) => Promise<void>;

export interface CreatePaymentInput {
  userId: string | null;
  organisationId?: string | null;
  purpose: 'membership' | 'event' | 'organisation';
  tierId?: string | null;
  eventId?: string | null;
  registrationId?: string | null;
  listPriceRwf: number;
  discountRwf?: number;
  creditRwf?: number;
  waiverCodeId?: string | null;
  method: 'mtn_momo' | 'airtel_money' | 'card' | 'offline' | 'waiver';
  msisdn?: string | null;
  idempotencyKey?: string;
  note?: string;
  createdBy?: string | null;
}

/**
 * Payment lifecycle (PAY-S01 to PAY-S09): one state machine, idempotent creation, signed webhooks,
 * provider re-query before trusting a result, receipts numbered without gaps.
 */
@Injectable()
export class PaymentsService {
  private log = new Logger('Payments');
  private fulfil = new Map<string, Fulfilment>();
  private reverse = new Map<string, Reversal>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: SettingsService,
    private readonly audit: AuditService,
    private readonly notify: NotificationService,
    private readonly analytics: AnalyticsService,
    @Inject(PAYMENT_PROVIDER) private readonly provider: PaymentProvider,
  ) {
    if (provider instanceof MockPaymentProvider) {
      provider.handler = (raw, sig) => this.handleWebhookRaw('mock', raw, (body) => sig === MockPaymentProvider.sign(raw.toString()) && !!body);
    }
  }

  registerFulfilment(purpose: string, f: Fulfilment, r?: Reversal) {
    this.fulfil.set(purpose, f);
    if (r) this.reverse.set(purpose, r);
  }

  get providerName() {
    return this.provider.name;
  }

  /** False while no payment provider is connected (PAYMENT_PROVIDER=none): members cannot pay online. */
  get onlinePaymentsOpen() {
    return this.provider.name !== 'none';
  }

  async create(input: CreatePaymentInput, user: { email: string; name: string }) {
    if (input.idempotencyKey) {
      const existing = await this.prisma.payment.findUnique({ where: { idempotencyKey: input.idempotencyKey } });
      if (existing) {
        if (existing.userId !== input.userId) throw new ForbiddenException();
        return this.publicView(existing);
      }
    }
    const discount = input.discountRwf ?? 0;
    const credit = input.creditRwf ?? 0;
    const amount = Math.max(0, input.listPriceRwf - discount - credit);
    const free = amount === 0;
    if (!free && input.method !== 'offline' && !this.onlinePaymentsOpen) {
      // Refused before any payment row exists, so nobody is told they paid (A-27).
      throw new ServiceUnavailableException({ title: M.payments.closed, code: 'payments_closed' });
    }
    const p = await this.prisma.payment.create({
      data: {
        userId: input.userId,
        organisationId: input.organisationId ?? null,
        purpose: input.purpose,
        tierId: input.tierId ?? null,
        eventId: input.eventId ?? null,
        registrationId: input.registrationId ?? null,
        amountRwf: amount,
        listPriceRwf: input.listPriceRwf,
        discountRwf: discount,
        creditRwf: credit,
        waiverCodeId: input.waiverCodeId ?? null,
        method: free ? 'waiver' : input.method,
        provider: free || input.method === 'offline' ? 'none' : this.provider.name,
        idempotencyKey: input.idempotencyKey ?? randomToken(16),
        msisdn: input.msisdn ?? null,
        expiresAt: new Date(Date.now() + PAYMENT_EXPIRY_MINUTES * 60_000),
        note: input.note ?? null,
        createdBy: input.createdBy ?? input.userId,
      },
    });
    await this.analytics.track('payment_started', input.userId, { purpose: input.purpose, method: p.method, amount });
    if (free || input.method === 'offline') {
      await this.complete(p.id, { providerRef: free ? 'waiver' : 'offline' });
      return this.publicView(await this.prisma.payment.findUniqueOrThrow({ where: { id: p.id } }));
    }
    try {
      const r = await this.provider.initiate({
        txRef: p.id,
        amountRwf: amount,
        method: input.method as 'mtn_momo',
        msisdn: input.msisdn,
        email: user.email,
        name: user.name,
        redirectUrl: `${config().APP_URL}/checkout/return?payment=${p.id}`,
      });
      const upd = await this.prisma.payment.update({ where: { id: p.id }, data: { providerRef: r.providerRef ?? null, checkoutUrl: r.checkoutUrl ?? null } });
      return { ...(await this.publicView(upd)), instructions: r.instructions };
    } catch (e) {
      this.log.error(`initiate failed for ${p.id}: ${(e as Error).message}`);
      await this.fail(p.id, 'provider_error', M.payments.providerDown);
      throw new ServiceUnavailableException({ title: M.payments.providerDown, code: 'provider_unavailable', paymentId: p.id });
    }
  }

  async publicView(p: Payment) {
    const [receipt, event, tier] = await Promise.all([
      this.prisma.receipt.findUnique({ where: { paymentId: p.id } }),
      p.eventId ? this.prisma.event.findUnique({ where: { id: p.eventId }, select: { slug: true } }) : null,
      p.tierId ? this.prisma.membershipTier.findUnique({ where: { id: p.tierId }, select: { key: true } }) : null,
    ]);
    return {
      id: p.id,
      status: p.status,
      purpose: p.purpose,
      amountRwf: p.amountRwf,
      listPriceRwf: p.listPriceRwf,
      discountRwf: p.discountRwf,
      creditRwf: p.creditRwf,
      method: p.method,
      checkoutUrl: p.checkoutUrl,
      failureCode: p.failureCode,
      failureReason: p.failureReason,
      expiresAt: p.expiresAt,
      paidAt: p.paidAt,
      receiptNumber: receipt?.number ?? null,
      eventId: p.eventId,
      tierId: p.tierId,
      eventSlug: event?.slug ?? null,
      tierKey: tier?.key ?? null,
    };
  }

  async getForUser(auth: AuthContext, id: string) {
    const p = await this.prisma.payment.findUnique({ where: { id } });
    if (!p || p.userId !== auth.userId) throw new NotFoundException({ title: M.payments.notFound });
    if (p.status === 'pending' && p.provider !== 'none') {
      // Re-query while the member waits, so a lost webhook does not leave them stuck.
      await this.applyProviderStatus(p, await this.provider.query(p.id, p.providerRef));
      return this.publicView(await this.prisma.payment.findUniqueOrThrow({ where: { id } }));
    }
    return this.publicView(p);
  }

  /**
   * Moves a pending payment to what the provider reports. Never completes a payment whose amount differs.
   * Used by the member's payment page and by the admin "check with provider" button.
   */
  private async applyProviderStatus(p: { id: string; amountRwf: number; expiresAt: Date | null }, q: Awaited<ReturnType<PaymentProvider['query']>>) {
    if (q.status === 'successful') {
      if (q.amountRwf != null && q.amountRwf !== p.amountRwf) {
        this.log.error(`amount mismatch on payment ${p.id}`);
        return 'amount_mismatch' as const;
      }
      return (await this.complete(p.id, { providerRef: q.providerRef })) ? ('completed' as const) : ('no_change' as const);
    }
    if (q.status === 'failed') return (await this.fail(p.id, q.failureCode ?? 'declined')) ? ('failed' as const) : ('no_change' as const);
    if (p.expiresAt && p.expiresAt < new Date()) return (await this.expire(p.id)) ? ('expired' as const) : ('no_change' as const);
    return 'still_pending' as const;
  }

  /**
   * Admin "check with provider" (runbook: "I paid but nothing happened"). A pending payment is moved to the
   * provider's answer. A closed payment is never changed here: if the provider disagrees with it (for example
   * money taken after the payment expired), it is flagged for reconciliation so staff follow it up by hand.
   */
  async checkWithProvider(auth: AuthContext, id: string, ip?: string) {
    const p = await this.prisma.payment.findUnique({ where: { id } });
    if (!p) throw new NotFoundException({ title: M.payments.notFound });
    if (p.provider === 'none' || p.provider !== this.provider.name) throw new BadRequestException({ title: M.payments.noProviderToCheck, code: 'no_provider' });
    const q = await this.provider.query(p.id, p.providerRef);
    let outcome: 'completed' | 'failed' | 'expired' | 'still_pending' | 'amount_mismatch' | 'no_change' | 'matches' | 'mismatch';
    if (p.status === 'pending') {
      outcome = await this.applyProviderStatus(p, q);
    } else {
      const ours = p.status === 'refunded' || p.status === 'partially_refunded' ? 'successful' : p.status === 'expired' ? 'pending' : p.status;
      outcome = q.status === ours || (ours === 'failed' && q.status === 'pending') ? 'matches' : 'mismatch';
      await this.prisma.payment.update({ where: { id }, data: { reconciledAt: new Date(), reconciliationStatus: outcome === 'matches' ? 'matched' : 'mismatch' } });
      if (outcome === 'mismatch') this.log.error(`provider disagrees with closed payment ${p.id}: ours ${p.status}, theirs ${q.status}`);
    }
    if (outcome === 'amount_mismatch') await this.prisma.payment.update({ where: { id }, data: { reconciledAt: new Date(), reconciliationStatus: 'mismatch' } });
    const after = await this.prisma.payment.findUniqueOrThrow({ where: { id } });
    await this.audit.log({ actorId: auth.userId, action: 'payment.provider_check', entity: 'payment', entityId: id, before: { status: p.status }, after: { status: after.status, provider: q.status, outcome }, ip });
    return { outcome, providerStatus: q.status, status: after.status };
  }

  async handleWebhook(providerName: string, req: Request) {
    if (providerName !== this.provider.name) throw new NotFoundException();
    const raw = req.rawBody ?? Buffer.from(JSON.stringify(req.body ?? {}));
    return this.handleWebhookRaw(providerName, raw, () => this.provider.verifyWebhook(req));
  }

  private async handleWebhookRaw(providerName: string, raw: Buffer, verify: (body: unknown) => boolean) {
    let body: unknown;
    try {
      body = JSON.parse(raw.toString());
    } catch {
      body = null;
    }
    const valid = verify(body);
    const parsed = valid ? this.provider.parseWebhook(body) : null;
    const ev = await this.prisma.paymentEvent.create({
      data: {
        provider: providerName,
        providerEventId: parsed?.eventId ?? null,
        signatureValid: valid,
        payload: (body ?? { raw: raw.toString().slice(0, 2000) }) as object,
        paymentId: parsed && /^[0-9a-f-]{36}$/.test(parsed.txRef) ? parsed.txRef : null,
      },
    }).catch(async () => this.prisma.paymentEvent.create({ data: { provider: providerName, signatureValid: valid, payload: (body ?? {}) as object } }));
    if (!valid) throw new UnauthorizedException({ title: 'Invalid signature' });
    if (!parsed) {
      await this.prisma.paymentEvent.update({ where: { id: ev.id }, data: { processedAt: new Date(), processingResult: 'ignored' } });
      return { ok: true };
    }
    const dup = await this.prisma.paymentEvent.findFirst({ where: { providerEventId: parsed.eventId, processedAt: { not: null }, NOT: { id: ev.id } } });
    if (dup) {
      await this.prisma.paymentEvent.update({ where: { id: ev.id }, data: { processedAt: new Date(), processingResult: 'duplicate' } });
      return { ok: true, duplicate: true };
    }
    const p = await this.prisma.payment.findUnique({ where: { id: parsed.txRef } });
    let result = 'no_payment';
    if (p) {
      // Never trust the webhook body alone: confirm with the provider (mock answers from its own state).
      const q = await this.provider.query(p.id, p.providerRef);
      if (q.status === 'successful' && (q.amountRwf ?? p.amountRwf) === p.amountRwf) result = (await this.complete(p.id, { providerRef: q.providerRef ?? parsed.providerRef })) ? 'completed' : 'no_change';
      else if (q.status === 'successful') result = 'amount_mismatch';
      else if (q.status === 'failed' || parsed.status === 'failed') result = (await this.fail(p.id, q.failureCode ?? parsed.failureCode ?? 'declined')) ? 'failed' : 'no_change';
      else result = 'still_pending';
      if (result === 'amount_mismatch') this.log.error(`amount mismatch on payment ${p.id}`);
    }
    await this.prisma.paymentEvent.update({ where: { id: ev.id }, data: { processedAt: new Date(), processingResult: result } });
    return { ok: true };
  }

  private async move(id: string, from: PaymentStatus, to: PaymentStatus, data: Prisma.PaymentUpdateManyMutationInput = {}) {
    if (!canTransition(from, to)) return false;
    const r = await this.prisma.payment.updateMany({ where: { id, status: from }, data: { ...data, status: to } });
    return r.count === 1;
  }

  /** pending to successful, then receipt and fulfilment in one transaction. Safe to call twice. */
  async complete(id: string, opts: { providerRef?: string }): Promise<boolean> {
    const done = await this.prisma.$transaction(async (tx) => {
      const r = await tx.payment.updateMany({
        where: { id, status: 'pending' },
        data: { status: 'successful', paidAt: new Date(), ...(opts.providerRef ? { providerRef: opts.providerRef } : {}) },
      });
      if (r.count !== 1) return null;
      const p = await tx.payment.findUniqueOrThrow({ where: { id } });
      const f = this.fulfil.get(p.purpose);
      const what = f ? await f(p, tx) : { label: p.purpose, link: '/me/membership' };
      const receipt = await this.issueReceipt(tx, p, what.label);
      if (p.waiverCodeId) await tx.waiverCode.update({ where: { id: p.waiverCodeId }, data: { usedCount: { increment: 1 } } });
      return { p, what, receipt };
    });
    if (!done) return false;
    const { p, what, receipt } = done;
    if (p.userId) {
      await this.notify.notify(p.userId, {
        category: 'payments',
        type: 'payment_success',
        title: M.payments.successTitle,
        body: M.payments.successBody(formatRwf(p.amountRwf), what.label, receipt.number),
        link: what.link,
        sms: p.amountRwf > 0 ? M.payments.successSms(formatRwf(p.amountRwf), receipt.number) : undefined,
        whatsapp: p.amountRwf > 0 ? { template: 'payment_receipt', params: [formatRwf(p.amountRwf), receipt.number], pricing: 'utility' } : undefined,
        urgent: true,
      });
    }
    if (what.after) await what.after().catch(() => undefined);
    await this.analytics.track('payment_success', p.userId, { purpose: p.purpose, method: p.method, amount: p.amountRwf });
    return true;
  }

  async fail(id: string, code: string, reason?: string): Promise<boolean> {
    const text = reason ?? M.payments.failureReasons[code] ?? M.payments.failureReasons.unknown;
    const ok = await this.move(id, 'pending', 'failed', { failureCode: code, failureReason: text });
    if (ok) {
      const p = await this.prisma.payment.findUniqueOrThrow({ where: { id } });
      if (p.userId && code !== 'provider_error') {
        await this.notify.notify(p.userId, { category: 'payments', type: 'payment_failed', title: M.payments.failedTitle, body: M.payments.failedBody(text), link: '/me/membership', email: false });
      }
      await this.analytics.track('payment_failed', p.userId, { code });
    }
    return ok;
  }

  async expire(id: string) {
    return this.move(id, 'pending', 'expired', { failureCode: 'expired', failureReason: M.payments.failureReasons.expired });
  }

  /** Worker job: pending payments past their 15 minutes are checked once more, then expired (PAY-S04). */
  async expireStale() {
    const stale = await this.prisma.payment.findMany({ where: { status: 'pending', expiresAt: { lt: new Date() } }, take: 100 });
    for (const p of stale) {
      const q = p.provider === 'none' ? { status: 'pending' as const } : await this.provider.query(p.id, p.providerRef);
      if (q.status === 'successful' && (q.amountRwf ?? p.amountRwf) === p.amountRwf) await this.complete(p.id, { providerRef: q.providerRef });
      else if (q.status === 'failed') await this.fail(p.id, q.failureCode ?? 'declined');
      else await this.expire(p.id);
    }
    return stale.length;
  }

  private async issueReceipt(tx: Prisma.TransactionClient, p: Payment, label: string) {
    const year = new Date().getUTCFullYear();
    await tx.$executeRaw`select pg_advisory_xact_lock(hashtext(${'receipt:' + year}))`;
    const last = await tx.receipt.aggregate({ _max: { seq: true }, where: { year } });
    const seq = (last._max.seq ?? 0) + 1;
    const number = `AGI-${year}-${String(seq).padStart(6, '0')}`;
    const user = p.userId ? await tx.user.findUnique({ where: { id: p.userId }, include: { profile: true } }) : null;
    const org = p.organisationId ? await tx.organisation.findUnique({ where: { id: p.organisationId } }) : null;
    const taxEnabled = await this.settings.get('receipts.taxEnabled');
    const vatPct = await this.settings.get('receipts.vatRatePct');
    const details = {
      label,
      payer: org?.name ?? (user?.profile ? `${user.profile.firstName} ${user.profile.lastName}` : 'Member'),
      payerEmail: user?.email ?? null,
      method: p.method,
      providerRef: p.providerRef,
      listPriceRwf: p.listPriceRwf,
      discountRwf: p.discountRwf,
      creditRwf: p.creditRwf,
      amountRwf: p.amountRwf,
      taxEnabled,
      vatPct: taxEnabled ? vatPct : 0,
      vatIncludedRwf: taxEnabled ? Math.round((p.amountRwf * vatPct) / (100 + vatPct)) : 0,
      seller: {
        name: await this.settings.get('org.legalName'),
        address: await this.settings.get('org.address'),
        tin: await this.settings.get('org.tin'),
        email: await this.settings.get('org.email'),
      },
    };
    return tx.receipt.create({ data: { number, year, seq, paymentId: p.id, userId: p.userId, amountRwf: p.amountRwf, details } });
  }

  async refund(actor: AuthContext, paymentId: string, amountRwf: number, reason: string, ip?: string) {
    const p = await this.prisma.payment.findUnique({ where: { id: paymentId } });
    if (!p) throw new NotFoundException({ title: M.payments.notFound });
    if (p.status !== 'successful' && p.status !== 'partially_refunded') throw new BadRequestException({ title: M.payments.refundNotAllowed });
    const left = p.amountRwf - p.refundedAmountRwf;
    if (amountRwf < 1 || amountRwf > left) throw new BadRequestException({ title: M.payments.refundTooLarge });
    const limit = await this.settings.get('payments.adminRefundLimitRwf');
    if (amountRwf > limit && !actor.permissions.has('payments.refund.unlimited')) throw new ForbiddenException({ title: M.payments.refundOverLimit, code: 'refund_over_limit' });
    let providerRef: string | undefined;
    if (p.provider !== 'none' && p.providerRef) {
      const r = await this.provider.refund(p.providerRef, amountRwf);
      if (!r.ok) throw new ServiceUnavailableException({ title: M.payments.refundFailed });
      providerRef = r.ref;
    }
    const full = amountRwf === left;
    const to: PaymentStatus = full ? 'refunded' : 'partially_refunded';
    await this.prisma.$transaction([
      this.prisma.refund.create({ data: { paymentId, amountRwf, reason, providerRef, createdBy: actor.userId } }),
      this.prisma.payment.update({ where: { id: paymentId }, data: { status: to, refundedAmountRwf: { increment: amountRwf } } }),
    ]);
    await this.audit.log({ actorId: actor.userId, action: 'payment.refund', entity: 'payment', entityId: paymentId, before: { status: p.status }, after: { status: to, amountRwf, reason }, ip });
    if (full) await this.reverse.get(p.purpose)?.(p);
    if (p.userId) await this.notify.notify(p.userId, { category: 'payments', type: 'refund', title: M.payments.refundTitle, body: M.payments.refundBody(formatRwf(amountRwf)), link: '/me/membership' });
    return this.prisma.payment.findUniqueOrThrow({ where: { id: paymentId }, include: { refunds: true } });
  }

  /** Daily reconciliation against the provider (PAY-S08). Mismatches show on admin Today. */
  async reconcile(forDate: Date) {
    const start = new Date(Date.UTC(forDate.getUTCFullYear(), forDate.getUTCMonth(), forDate.getUTCDate()));
    const end = new Date(start.getTime() + 86400_000);
    const rows = await this.prisma.payment.findMany({ where: { createdAt: { gte: start, lt: end }, provider: this.provider.name } });
    const mismatches: { paymentId: string; ours: string; theirs: string }[] = [];
    let matched = 0;
    for (const p of rows) {
      const q = await this.provider.query(p.id, p.providerRef);
      const ours = p.status === 'refunded' || p.status === 'partially_refunded' ? 'successful' : p.status === 'expired' ? 'pending' : p.status;
      if (q.status === ours || (ours === 'failed' && q.status === 'pending')) matched++;
      else mismatches.push({ paymentId: p.id, ours: p.status, theirs: q.status });
      await this.prisma.payment.update({ where: { id: p.id }, data: { reconciledAt: new Date(), reconciliationStatus: mismatches.at(-1)?.paymentId === p.id ? 'mismatch' : 'matched' } });
    }
    return this.prisma.reconciliationRun.create({
      data: { forDate: start, provider: this.provider.name, status: mismatches.length ? 'mismatches' : 'ok', matched, mismatches },
    });
  }
}
