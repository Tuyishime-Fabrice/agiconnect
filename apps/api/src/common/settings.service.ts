import { Injectable } from '@nestjs/common';
import { PrismaService } from './prisma.service';

/** Defaults for runtime settings. Every value is editable in admin Settings without code changes. */
export const DEFAULT_SETTINGS = {
  'org.legalName': 'African Growth Insight Ltd.',
  'org.address': 'Kigali, Rwanda [FOUNDER TO CONFIRM]',
  'org.tin': '[FOUNDER TO CONFIRM]',
  'org.email': 'hello@agi.example',
  'org.contactInbox': 'hello@agi.example',
  'receipts.taxEnabled': false,
  'receipts.vatRatePct': 18,
  'payments.adminRefundLimitRwf': 0,
  'payments.offlineForIndividuals': false,
  'membership.earlyCareerYears': 2,
  'membership.reminderDays': [30, 7, 1],
  'intros.maxPending': 5,
  'intros.maxPerMonth': 10,
  'whatsapp.monthlyCapUsd': 0,
  'whatsapp.rates': { marketing: 0.0225, utility: 0.004, authentication: 0.004, service: 0.004 },
  'sms.costRwf': 0,
  'usdToRwf': 1450,
  'metrics.targets': {
    activationRatePct: 50,
    freeToPaidPct: 10,
    monthlyActivePct: 35,
    opportunitiesPerMonth: 40,
    medianReviewHours: 48,
    attendanceRatePct: 60,
    circleCompletionPct: 70,
    whatsappOptInPct: 60,
    organisationsEngaged: 5,
  },
  'opportunities.reportsToHide': 3,
  'events.defaultLinkRevealMinutes': 30,
  'privacy.dsrDueDays': 30,
  'privacy.deletionGraceDays': 30,
  'privacy.wordingVersion': 'v1-2026-12',
  'audit.retentionDays': 730,
  /** Shows the home page numbers section (members, events, partners, counted without demo data). Off until the owner turns it on. */
  'home.showNumbers': false,
  /**
   * Ask new members to confirm their email address before they can use their account. Off while no email service is
   * connected (A-26): accounts work straight after sign-up. Turn it on once emails are sent (docs/DEPLOY-VERCEL.md).
   */
  'auth.requireEmailConfirmation': false,
} as const;

export type SettingKey = keyof typeof DEFAULT_SETTINGS;
export type SettingValue<K extends SettingKey> = (typeof DEFAULT_SETTINGS)[K] extends readonly unknown[]
  ? number[]
  : (typeof DEFAULT_SETTINGS)[K] extends boolean
    ? boolean
    : (typeof DEFAULT_SETTINGS)[K] extends number
      ? number
      : (typeof DEFAULT_SETTINGS)[K] extends string
        ? string
        : (typeof DEFAULT_SETTINGS)[K];

/** Settings that only the Super Administrator may change (ADM-04, SRS 3.1). */
export const SUPER_ADMIN_SETTINGS: SettingKey[] = [
  'payments.adminRefundLimitRwf',
  'payments.offlineForIndividuals',
  'whatsapp.monthlyCapUsd',
  'whatsapp.rates',
  'receipts.taxEnabled',
  'receipts.vatRatePct',
  'auth.requireEmailConfirmation',
];

@Injectable()
export class SettingsService {
  private cache = new Map<string, { v: unknown; at: number }>();
  constructor(private readonly prisma: PrismaService) {}

  async get<K extends SettingKey>(key: K): Promise<SettingValue<K>> {
    const hit = this.cache.get(key);
    if (hit && Date.now() - hit.at < 10_000) return hit.v as SettingValue<K>;
    const row = await this.prisma.setting.findUnique({ where: { key } });
    const v = (row ? row.value : DEFAULT_SETTINGS[key]) as SettingValue<K>;
    this.cache.set(key, { v, at: Date.now() });
    return v;
  }

  async all(): Promise<Record<string, unknown>> {
    const rows = await this.prisma.setting.findMany();
    const out: Record<string, unknown> = { ...DEFAULT_SETTINGS };
    for (const r of rows) out[r.key] = r.value;
    return out;
  }

  async set(key: SettingKey, value: unknown, by: string) {
    this.cache.delete(key);
    await this.prisma.setting.upsert({
      where: { key },
      create: { key, value: value as object, updatedBy: by },
      update: { value: value as object, updatedBy: by },
    });
  }

  clearCache() {
    this.cache.clear();
  }
}
