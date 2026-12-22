import { BadRequestException, ConflictException, Injectable, NotFoundException, OnModuleInit } from '@nestjs/common';
import type { Payment, Prisma } from '@prisma/client';
import { z } from 'zod';
import { detectNetwork, normaliseRwPhone, checkoutSchema, tierSchema, waiverCodeSchema } from '@agi/shared';
import { PrismaService } from '../../common/prisma.service';
import { SettingsService } from '../../common/settings.service';
import { AuditService } from '../../common/audit.service';
import { NotificationService } from '../../infra/notifications.service';
import type { AuthContext } from '../../common/auth.types';
import { PaymentsService } from './payments.service';
import { M } from '../../i18n/messages';

const DAY = 86400_000;
const fmtDate = (d: Date) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Kigali' });

function addMonths(d: Date, months: number) {
  const r = new Date(d);
  r.setUTCMonth(r.getUTCMonth() + months);
  return r;
}

@Injectable()
export class MembershipService implements OnModuleInit {
  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: SettingsService,
    private readonly audit: AuditService,
    private readonly notify: NotificationService,
    private readonly payments: PaymentsService,
  ) {}

  onModuleInit() {
    this.payments.registerFulfilment('membership', (p, tx) => this.activateFromPayment(p, tx), (p) => this.reverse(p));
  }

  /** checkoutOpen: the plan can be bought online now (self-checkout, and a payment provider is connected). */
  async tiers() {
    const tiers = await this.prisma.membershipTier.findMany({ where: { active: true }, orderBy: { order: 'asc' } });
    return tiers.map((t) => ({ ...t, checkoutOpen: t.selfCheckout && !t.isFree && this.payments.onlinePaymentsOpen }));
  }

  private async activePaid(userId: string, tx: Prisma.TransactionClient = this.prisma) {
    const now = new Date();
    const ms = await tx.membership.findMany({ where: { userId, status: 'active', startAt: { lte: now }, endAt: { gt: now } }, orderBy: { endAt: 'desc' } });
    const tiers = await tx.membershipTier.findMany({ where: { id: { in: ms.map((m) => m.tierId) } } });
    const byId = new Map(tiers.map((t) => [t.id, t]));
    return ms.map((m) => ({ m, t: byId.get(m.tierId)! })).filter((x) => x.t && !x.t.isFree).sort((a, b) => b.t.order - a.t.order)[0] ?? null;
  }

  async eligible(userId: string, tier: { key: string; requiresVerification: boolean }) {
    if (!tier.requiresVerification) return true;
    const p = await this.prisma.memberProfile.findUnique({ where: { userId } });
    if (!p) return false;
    if (p.studentVerifiedUntil && p.studentVerifiedUntil > new Date()) return true;
    const approved = await this.prisma.verificationRequest.count({ where: { userId, status: 'approved' } });
    if (approved) return true;
    // Self-declared graduation year within the early-career window (D-17); flagged for spot checks in admin.
    const years = await this.settings.get('membership.earlyCareerYears');
    return !!p.graduationYear && p.graduationYear >= new Date().getUTCFullYear() - years;
  }

  async quote(auth: AuthContext, tierKey: string, code?: string) {
    const tier = await this.prisma.membershipTier.findUnique({ where: { key: tierKey } });
    if (!tier || !tier.active) throw new NotFoundException({ title: M.payments.tierUnknown });
    if (tier.isFree) throw new BadRequestException({ title: M.payments.tierFree });
    if (!tier.selfCheckout) throw new BadRequestException({ title: M.payments.tierNotSelfCheckout, code: 'contact_sales' });
    if (!(await this.eligible(auth.userId, tier))) throw new BadRequestException({ title: M.payments.notEligible, code: 'not_eligible' });
    const current = await this.activePaid(auth.userId);
    let credit = 0;
    let mode: 'new' | 'renewal' | 'upgrade' = 'new';
    if (current) {
      if (current.t.order > tier.order) throw new ConflictException({ title: M.membership.lowerTierActive });
      if (current.t.id === tier.id) mode = 'renewal';
      else {
        // Upgrade starts a new period; unused value of the current paid period is credited (D-25).
        mode = 'upgrade';
        const paid = current.m.paymentId ? await this.prisma.payment.findUnique({ where: { id: current.m.paymentId } }) : null;
        if (paid && current.m.endAt) {
          const total = current.m.endAt.getTime() - current.m.startAt.getTime();
          const left = current.m.endAt.getTime() - Date.now();
          credit = Math.max(0, Math.floor((paid.amountRwf * left) / total));
        }
      }
    }
    let discount = 0;
    let waiverCodeId: string | null = null;
    if (code) {
      const w = await this.prisma.waiverCode.findUnique({ where: { code } });
      const now = new Date();
      if (!w || !w.active || (w.validFrom && w.validFrom > now) || (w.validTo && w.validTo < now) || (w.maxUses != null && w.usedCount >= w.maxUses)) {
        throw new BadRequestException({ title: M.payments.waiverInvalid, errors: [{ field: 'waiverCode', message: M.payments.waiverInvalid }] });
      }
      if (w.tierKeys.length && !w.tierKeys.includes(tier.key)) throw new BadRequestException({ title: M.payments.waiverNotForTier, errors: [{ field: 'waiverCode', message: M.payments.waiverNotForTier }] });
      discount = w.kind === 'percent' ? Math.round((tier.priceRwf * Math.min(100, w.value)) / 100) : Math.min(tier.priceRwf, w.value);
      waiverCodeId = w.id;
    }
    credit = Math.min(credit, tier.priceRwf - discount);
    const start = mode === 'renewal' && current?.m.endAt ? current.m.endAt : new Date();
    return {
      tier: { id: tier.id, key: tier.key, name: tier.name, durationMonths: tier.durationMonths },
      mode,
      listPriceRwf: tier.priceRwf,
      discountRwf: discount,
      creditRwf: credit,
      totalRwf: Math.max(0, tier.priceRwf - discount - credit),
      waiverCodeId,
      startsAt: start,
      endsAt: addMonths(start, tier.durationMonths),
    };
  }

  async checkout(auth: AuthContext, input: z.infer<typeof checkoutSchema>, idempotencyKey?: string) {
    const q = await this.quote(auth, input.tierKey, input.waiverCode);
    let msisdn: string | null = null;
    if (input.method !== 'card' && q.totalRwf > 0) {
      msisdn = input.phone ? normaliseRwPhone(input.phone) : null;
      if (!msisdn) throw new BadRequestException({ title: M.payments.phoneNeeded, errors: [{ field: 'phone', message: M.payments.phoneNeeded }] });
      const net = detectNetwork(msisdn);
      if (net && net !== input.method) throw new BadRequestException({ title: M.payments.phoneWrongNetwork, errors: [{ field: 'phone', message: M.payments.phoneWrongNetwork }] });
    }
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: auth.userId }, include: { profile: true } });
    return this.payments.create(
      {
        userId: auth.userId,
        purpose: 'membership',
        tierId: q.tier.id,
        listPriceRwf: q.listPriceRwf,
        discountRwf: q.discountRwf,
        creditRwf: q.creditRwf,
        waiverCodeId: q.waiverCodeId,
        method: input.method,
        msisdn,
        idempotencyKey: idempotencyKey ? `${auth.userId}:${idempotencyKey}` : undefined,
      },
      { email: user.email, name: `${user.profile?.firstName ?? ''} ${user.profile?.lastName ?? ''}`.trim() },
    );
  }

  private async activateFromPayment(p: Payment, tx: Prisma.TransactionClient) {
    const tier = await tx.membershipTier.findUniqueOrThrow({ where: { id: p.tierId! } });
    const current = await this.activePaid(p.userId!, tx);
    let start = new Date();
    if (current && current.t.id === tier.id && current.m.endAt) start = current.m.endAt;
    else if (current) await tx.membership.update({ where: { id: current.m.id }, data: { status: 'superseded', endAt: new Date() } });
    const end = addMonths(start, tier.durationMonths);
    await tx.membership.create({ data: { userId: p.userId!, tierId: tier.id, source: 'payment', startAt: start, endAt: end, paymentId: p.id } });
    await this.notify.notify(p.userId!, {
      category: 'membership',
      type: 'membership_active',
      title: M.payments.membershipActiveTitle(tier.name),
      body: M.payments.membershipActiveBody(fmtDate(end)),
      link: '/me/membership',
      email: false,
    });
    return { label: `${tier.name} membership, ${tier.durationMonths} months`, link: '/me/membership' };
  }

  private async reverse(p: Payment) {
    await this.prisma.membership.updateMany({ where: { paymentId: p.id, status: 'active' }, data: { status: 'cancelled', endAt: new Date() } });
  }

  async overview(auth: AuthContext) {
    const current = await this.activePaid(auth.userId);
    const history = await this.prisma.membership.findMany({ where: { userId: auth.userId }, orderBy: { startAt: 'desc' }, take: 20 });
    const tiers = await this.prisma.membershipTier.findMany();
    const byId = new Map(tiers.map((t) => [t.id, t]));
    const payments = await this.prisma.payment.findMany({ where: { userId: auth.userId }, orderBy: { createdAt: 'desc' }, take: 20, include: { receipt: { select: { number: true } } } });
    const upcoming = await this.prisma.membership.findFirst({ where: { userId: auth.userId, status: 'active', startAt: { gt: new Date() } } });
    return {
      tierKey: auth.tierKey,
      current: current ? { tier: current.t, startAt: current.m.startAt, endAt: current.m.endAt, source: current.m.source, daysLeft: current.m.endAt ? Math.ceil((current.m.endAt.getTime() - Date.now()) / DAY) : null } : null,
      renewalQueued: upcoming ? { startAt: upcoming.startAt, endAt: upcoming.endAt } : null,
      history: history.map((m) => ({ id: m.id, tier: byId.get(m.tierId)?.name, status: m.status, source: m.source, startAt: m.startAt, endAt: m.endAt })),
      payments: payments.map((p) => ({ id: p.id, status: p.status, purpose: p.purpose, amountRwf: p.amountRwf, method: p.method, createdAt: p.createdAt, receiptNumber: p.receipt?.number ?? null, failureReason: p.failureReason })),
      eligibleFor: await Promise.all(tiers.filter((t) => t.active && !t.isFree).map(async (t) => ({ key: t.key, eligible: await this.eligible(auth.userId, t) }))),
    };
  }

  async grant(actor: AuthContext, userId: string, tierKey: string, months: number, reason: string, ip?: string) {
    const tier = await this.prisma.membershipTier.findUnique({ where: { key: tierKey } });
    if (!tier) throw new NotFoundException({ title: M.payments.tierUnknown });
    const start = new Date();
    const end = addMonths(start, months);
    const m = await this.prisma.membership.create({ data: { userId, tierId: tier.id, source: 'grant', startAt: start, endAt: end, grantReason: reason, grantedBy: actor.userId } });
    await this.audit.log({ actorId: actor.userId, action: 'membership.grant', entity: 'membership', entityId: m.id, after: { userId, tierKey, months, reason }, ip });
    await this.notify.notify(userId, { category: 'membership', type: 'membership_granted', title: M.payments.grantedTitle(tier.name), body: M.payments.grantedBody(fmtDate(end)), link: '/me/membership' });
    return m;
  }

  async revoke(actor: AuthContext, membershipId: string, reason: string, ip?: string) {
    const m = await this.prisma.membership.update({ where: { id: membershipId }, data: { status: 'cancelled', endAt: new Date() } });
    await this.audit.log({ actorId: actor.userId, action: 'membership.revoke', entity: 'membership', entityId: m.id, after: { reason }, ip });
    return m;
  }

  /** Worker: end memberships past their end date (MEM-S05). */
  async expireDue() {
    const due = await this.prisma.membership.findMany({ where: { status: 'active', endAt: { lt: new Date() } }, take: 500 });
    for (const m of due) {
      await this.prisma.membership.update({ where: { id: m.id }, data: { status: 'expired' } });
      const tier = await this.prisma.membershipTier.findUnique({ where: { id: m.tierId } });
      const still = await this.activePaid(m.userId);
      if (tier && !tier.isFree && !still) {
        await this.notify.notify(m.userId, { category: 'membership', type: 'membership_expired', title: M.payments.expiredTitle, body: M.payments.expiredBody, link: '/me/membership', dedupeKey: `expired:${m.id}` });
      }
    }
    return due.length;
  }

  /** Worker: renewal reminders at the configured days before the end date (MEM-S04). */
  async remindRenewals() {
    const days = await this.settings.get('membership.reminderDays');
    let n = 0;
    for (const d of days) {
      const from = new Date(Date.now() + (d - 1) * DAY);
      const to = new Date(Date.now() + d * DAY);
      const ms = await this.prisma.membership.findMany({ where: { status: 'active', endAt: { gt: from, lte: to }, source: { in: ['payment', 'grant'] } } });
      for (const m of ms) {
        const renewed = await this.prisma.membership.count({ where: { userId: m.userId, status: 'active', startAt: { gte: m.endAt! } } });
        if (renewed) continue;
        const tier = await this.prisma.membershipTier.findUniqueOrThrow({ where: { id: m.tierId } });
        await this.notify.notify(m.userId, {
          category: 'membership',
          type: 'renewal_reminder',
          title: M.payments.renewalTitle(d),
          body: M.payments.renewalBody(tier.name, fmtDate(m.endAt!)),
          link: `/checkout?tier=${tier.key}`,
          whatsapp: { template: 'membership_renewal', params: [tier.name, fmtDate(m.endAt!)], pricing: 'utility' },
          dedupeKey: `renew:${m.id}:${d}`,
        });
        n++;
      }
    }
    return n;
  }

  // Admin: tiers and waiver codes
  async upsertTier(actor: AuthContext, id: string | null, input: z.infer<typeof tierSchema>, ip?: string) {
    const before = id ? await this.prisma.membershipTier.findUnique({ where: { id } }) : null;
    const t = id
      ? await this.prisma.membershipTier.update({ where: { id }, data: input })
      : await this.prisma.membershipTier.create({ data: { ...input, isFree: input.priceRwf === 0 } });
    await this.audit.log({ actorId: actor.userId, action: id ? 'tier.update' : 'tier.create', entity: 'membership_tier', entityId: t.id, before, after: t, ip });
    return t;
  }

  waiverCodes() {
    return this.prisma.waiverCode.findMany({ orderBy: { createdAt: 'desc' } });
  }

  async upsertWaiver(actor: AuthContext, id: string | null, input: z.infer<typeof waiverCodeSchema>, ip?: string) {
    const data = { ...input, validFrom: input.validFrom ? new Date(input.validFrom) : null, validTo: input.validTo ? new Date(input.validTo) : null };
    const w = id ? await this.prisma.waiverCode.update({ where: { id }, data }) : await this.prisma.waiverCode.create({ data: { ...data, createdBy: actor.userId } });
    await this.audit.log({ actorId: actor.userId, action: id ? 'waiver.update' : 'waiver.create', entity: 'waiver_code', entityId: w.id, after: w, ip });
    return w;
  }
}
