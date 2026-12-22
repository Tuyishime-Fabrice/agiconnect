import { Injectable, Logger } from '@nestjs/common';
import {
  isQuietHours,
  nextQuietHoursEnd,
  TRANSACTIONAL_CATEGORIES,
  type Channel,
  type NotificationCategory,
} from '@agi/shared';
import { PrismaService } from '../common/prisma.service';
import { SettingsService } from '../common/settings.service';
import { EmailAdapter, SmsAdapter, WhatsAppAdapter } from './channels';
import { config } from '../config';
import type { OutboundMessage } from '@prisma/client';

export interface NotifyInput {
  category: NotificationCategory;
  type: string;
  title: string;
  body: string;
  link?: string;
  /** Email body; defaults to body plus the link. */
  email?: { subject?: string; text?: string } | false;
  /** WhatsApp template and parameters. Business-initiated WhatsApp must use a template. */
  whatsapp?: { template: string; params: string[]; pricing: 'marketing' | 'utility' | 'authentication' };
  sms?: string;
  urgent?: boolean;
  dedupeKey?: string;
}

const SMS_DEFAULT: NotificationCategory[] = ['account', 'payments', 'event_reminders'];
const WHATSAPP_DEFAULT: NotificationCategory[] = ['payments', 'membership', 'event_reminders', 'opportunity_reminders', 'circles', 'introductions'];

export function defaultChannelEnabled(category: NotificationCategory, channel: Channel): boolean {
  if (channel === 'in_app' || channel === 'email') return category !== 'digest' || channel === 'email';
  if (channel === 'sms') return SMS_DEFAULT.includes(category);
  return WHATSAPP_DEFAULT.includes(category);
}

/**
 * One place that decides who hears what, on which channel (NTF-01 to NTF-04, build prompt Part 2.4).
 * In-app rows are written immediately; email, SMS and WhatsApp go to the outbound queue that the worker sends.
 * Where no worker runs (Vercel), an email that is due now is also sent at once, before the request ends (`sendEmailNow`).
 */
@Injectable()
export class NotificationService {
  private log = new Logger('Notify');
  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: SettingsService,
    private readonly email: EmailAdapter,
    private readonly sms: SmsAdapter,
    private readonly whatsapp: WhatsAppAdapter,
  ) {}

  async channelEnabled(userId: string, category: NotificationCategory, channel: Channel): Promise<boolean> {
    if (TRANSACTIONAL_CATEGORIES.includes(category) && (channel === 'in_app' || channel === 'email')) return true;
    const pref = await this.prisma.notificationPreference.findUnique({ where: { userId_category_channel: { userId, category, channel } } });
    return pref ? pref.enabled : defaultChannelEnabled(category, channel);
  }

  async whatsappConsent(userId: string): Promise<{ granted: boolean; address?: string }> {
    const c = await this.prisma.channelConsent.findFirst({ where: { userId, channel: 'whatsapp' }, orderBy: { createdAt: 'desc' } });
    return c?.granted && c.address ? { granted: true, address: c.address } : { granted: false };
  }

  async notify(userId: string, n: NotifyInput) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user || user.status === 'deleted') return;
    const now = new Date();
    if (n.dedupeKey) {
      const dup = await this.prisma.outboundMessage.findUnique({ where: { dedupeKey: `${n.dedupeKey}:email` } });
      const dupInApp = await this.prisma.notification.findFirst({ where: { userId, type: n.type, link: n.link ?? null, createdAt: { gt: new Date(Date.now() - 6 * 3600_000) } } });
      if (dup || (dupInApp && n.dedupeKey)) return;
    }
    if (await this.channelEnabled(userId, n.category, 'in_app')) {
      await this.prisma.notification.create({
        data: { userId, category: n.category, type: n.type, title: n.title, body: n.body, link: n.link ?? null },
      });
    }
    const link = n.link ? (n.link.startsWith('http') ? n.link : config().APP_URL + n.link) : '';
    if (n.email !== false && (await this.channelEnabled(userId, n.category, 'email'))) {
      if (user.emailVerifiedAt || n.category === 'account') {
        await this.enqueue({
          userId,
          channel: 'email',
          template: n.type,
          category: n.category,
          toAddress: user.email,
          subject: n.email?.subject ?? n.title,
          body: n.email?.text ?? `${n.body}${link ? `\n\n${link}` : ''}\n\nAGI Community`,
          urgent: !!n.urgent,
          dedupeKey: n.dedupeKey ? `${n.dedupeKey}:email` : undefined,
        });
      }
    }
    if (n.sms && user.phone && user.phoneVerifiedAt && (await this.channelEnabled(userId, n.category, 'sms'))) {
      await this.enqueue({
        userId,
        channel: 'sms',
        template: n.type,
        category: n.category,
        toAddress: user.phone,
        body: n.sms.slice(0, 300),
        urgent: !!n.urgent,
        scheduledFor: !n.urgent && isQuietHours(now) ? nextQuietHoursEnd(now) : now,
        dedupeKey: n.dedupeKey ? `${n.dedupeKey}:sms` : undefined,
      });
    }
    if (n.whatsapp && (await this.channelEnabled(userId, n.category, 'whatsapp'))) {
      const consent = await this.whatsappConsent(userId);
      if (consent.granted && consent.address) {
        await this.enqueue({
          userId,
          channel: 'whatsapp',
          template: n.whatsapp.template,
          category: n.category,
          toAddress: consent.address,
          body: JSON.stringify({ params: n.whatsapp.params, preview: `${n.title}: ${n.body}` }),
          urgent: !!n.urgent,
          pricingCategory: n.whatsapp.pricing,
          scheduledFor: !n.urgent && isQuietHours(now) ? nextQuietHoursEnd(now) : now,
          dedupeKey: n.dedupeKey ? `${n.dedupeKey}:wa` : undefined,
        });
      }
    }
  }

  /** Sends to an address that has no account (contact form replies, alerts). */
  async emailAddress(to: string, subject: string, text: string, template = 'direct', headers?: Record<string, string>) {
    await this.enqueue({ userId: null, channel: 'email', template, category: 'account', toAddress: to, subject, body: text, urgent: true, headers });
  }

  private async enqueue(m: {
    userId: string | null;
    channel: string;
    template: string;
    category: string;
    toAddress: string;
    subject?: string;
    body: string;
    urgent: boolean;
    scheduledFor?: Date;
    pricingCategory?: string;
    dedupeKey?: string;
    headers?: Record<string, string>;
  }) {
    const scheduledFor = m.scheduledFor ?? new Date();
    let id: string;
    try {
      id = (await this.prisma.outboundMessage.create({ data: { ...m, scheduledFor }, select: { id: true } })).id;
    } catch (e) {
      if ((e as { code?: string }).code !== 'P2002') throw e; // duplicate dedupe key: already queued
      return;
    }
    if (m.channel === 'email' && sendEmailNow() && scheduledFor.getTime() <= Date.now()) {
      // A failed send stays in the queue with its error, so a worker (if one is added) or the member's "send again" can retry.
      await this.dispatchOne(id).catch((e) => this.log.warn(`immediate email ${id} failed: ${(e as Error).message}`));
    }
  }

  /** Sends one queued message now, if it is still queued. Used where no worker runs. */
  async dispatchOne(id: string): Promise<boolean> {
    const m = await this.prisma.outboundMessage.findUnique({ where: { id } });
    if (!m || m.status !== 'queued') return false;
    return this.sendMessage(m, await this.sendContext());
  }

  async whatsappSpendThisMonthUsd(pricing?: string): Promise<number> {
    const start = new Date();
    start.setUTCDate(1);
    start.setUTCHours(0, 0, 0, 0);
    const r = await this.prisma.outboundMessage.aggregate({
      _sum: { costMicroUsd: true },
      where: { channel: 'whatsapp', status: 'sent', sentAt: { gte: start }, ...(pricing ? { pricingCategory: pricing } : {}) },
    });
    return (r._sum.costMicroUsd ?? 0) / 1_000_000;
  }

  /** Sends queued messages that are due. Called by the worker every few seconds, and by tests directly. */
  async dispatchDue(limit = 50): Promise<number> {
    const due = await this.prisma.outboundMessage.findMany({
      where: { status: 'queued', scheduledFor: { lte: new Date() } },
      orderBy: [{ urgent: 'desc' }, { scheduledFor: 'asc' }],
      take: limit,
    });
    const ctx = await this.sendContext();
    let sent = 0;
    for (const m of due) if (await this.sendMessage(m, ctx)) sent++;
    return sent;
  }

  private async sendContext() {
    return {
      rates: await this.settings.get('whatsapp.rates'),
      cap: await this.settings.get('whatsapp.monthlyCapUsd'),
      usdToRwf: await this.settings.get('usdToRwf'),
      smsCost: await this.settings.get('sms.costRwf'),
    };
  }

  /** Claims one queued message, sends it and records the outcome. Returns true when it was sent. */
  private async sendMessage(m: OutboundMessage, { rates, cap, usdToRwf, smsCost }: Awaited<ReturnType<NotificationService['sendContext']>>): Promise<boolean> {
    const claimed = await this.prisma.outboundMessage.updateMany({ where: { id: m.id, status: 'queued' }, data: { status: 'sending', attempts: { increment: 1 } } });
    if (!claimed.count) return false;
    let r;
    let costMicroUsd = 0;
    let costRwf = 0;
    if (m.channel === 'email') r = await this.email.send(m.toAddress, m.subject ?? 'AGI Community', m.body, undefined, (m.headers as Record<string, string> | null) ?? undefined);
    else if (m.channel === 'sms') {
      r = await this.sms.send(m.toAddress, m.body);
      costRwf = smsCost;
    } else if (m.channel === 'whatsapp') {
      const pricing = (m.pricingCategory ?? 'utility') as keyof typeof rates;
      const rate = (rates as Record<string, number>)[pricing] ?? 0;
      if (pricing === 'marketing' && (await this.whatsappSpendThisMonthUsd('marketing')) + rate > cap) {
        await this.prisma.outboundMessage.update({ where: { id: m.id }, data: { status: 'skipped', error: 'Monthly WhatsApp marketing cap reached' } });
        return false;
      }
      const { params, preview } = JSON.parse(m.body) as { params: string[]; preview: string };
      r = await this.whatsapp.sendTemplate(m.toAddress, m.template, params, preview);
      costMicroUsd = Math.round(rate * 1_000_000);
      costRwf = Math.round(rate * usdToRwf);
    } else r = { ok: false, error: 'unknown channel', permanent: true };

    if (r.ok) {
      await this.prisma.outboundMessage.update({
        where: { id: m.id },
        data: { status: 'sent', sentAt: new Date(), providerRef: r.providerRef ?? null, error: null, costMicroUsd, costRwf },
      });
    } else {
      const attempts = m.attempts + 1;
      const giveUp = r.permanent || attempts >= 5;
      await this.prisma.outboundMessage.update({
        where: { id: m.id },
        data: {
          status: giveUp ? 'failed' : 'queued',
          error: r.error?.slice(0, 500),
          scheduledFor: new Date(Date.now() + Math.min(2 ** attempts * 30_000, 3600_000)),
        },
      });
      if (giveUp) {
        this.log.warn(`message ${m.id} on ${m.channel} failed: ${r.error}`);
        await this.prisma.jobFailure.create({ data: { queue: 'outbound', jobName: m.channel, error: r.error ?? 'failed', payload: { id: m.id } } });
      }
    }
    return r.ok;
  }
}

/** Send email at once instead of waiting for the worker: on by default on Vercel, where no worker runs. */
function sendEmailNow(): boolean {
  return config().SEND_EMAIL_NOW ?? Boolean(process.env.VERCEL);
}
