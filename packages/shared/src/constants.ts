// Domain constants shared by the API and the web app.

export const ROLES = [
  'mentor',
  'circle_lead',
  'pillar_lead',
  'opportunities_editor',
  'event_coordinator',
  'moderator',
  'organisation_admin',
  /** AGI Learn: builds and grades only the courses they are assigned to (course_instructor). */
  'instructor',
  'administrator',
  'super_admin',
] as const;
export type Role = (typeof ROLES)[number];

/** Roles that must use two-factor authentication before reaching the admin area (SRS 3.1, IAM-06). */
export const STAFF_ROLES: Role[] = ['opportunities_editor', 'event_coordinator', 'moderator', 'instructor', 'administrator', 'super_admin'];

/** Roles that are scoped to one object (a pillar or a Circle). */
export const SCOPED_ROLES: Partial<Record<Role, 'pillar' | 'circle'>> = {
  pillar_lead: 'pillar',
  circle_lead: 'circle',
};

export const PERMISSIONS = [
  'admin.access',
  'members.read',
  'members.manage',
  'members.export',
  'verification.review',
  'opportunities.review',
  'opportunities.publish',
  'events.manage',
  'events.checkin',
  'circles.manage',
  'library.manage',
  /** Build, preview and grade the courses one is an instructor of (never other courses). */
  'courses.teach',
  'organisations.manage',
  'payments.read',
  'payments.refund',
  'payments.refund.unlimited',
  'payments.offline',
  'announcements.send',
  'reports.read',
  'reports.financial',
  'pages.manage',
  'imports.run',
  'settings.manage',
  'settings.payments',
  'roles.manage',
  'tiers.manage',
  'pillars.manage',
  'audit.read',
  'moderation.act',
  'privacy.requests',
  'data.export.all',
  'points.rules',
] as const;
export type Permission = (typeof PERMISSIONS)[number];

const ADMIN_PERMISSIONS: Permission[] = [
  'admin.access',
  'members.read',
  'members.manage',
  'members.export',
  'verification.review',
  'opportunities.review',
  'opportunities.publish',
  'events.manage',
  'events.checkin',
  'circles.manage',
  'library.manage',
  'organisations.manage',
  'payments.read',
  'payments.refund',
  'payments.offline',
  'announcements.send',
  'reports.read',
  'reports.financial',
  'pages.manage',
  'imports.run',
  'settings.manage',
  'audit.read',
  'moderation.act',
  'privacy.requests',
];

/**
 * Permission matrix (replaces SRS section 3; see docs/CHANGELOG-SCOPE.md section 3).
 * Only the Super Administrator can change roles, tiers, payment and integration settings,
 * export all data or refund above the configured limit (SRS 3.1).
 */
export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  mentor: [],
  circle_lead: [],
  pillar_lead: ['admin.access', 'reports.read'],
  opportunities_editor: ['admin.access', 'opportunities.review', 'opportunities.publish'],
  event_coordinator: ['admin.access', 'events.manage', 'events.checkin', 'circles.manage'],
  moderator: ['admin.access', 'moderation.act', 'reports.read'],
  organisation_admin: [],
  instructor: ['admin.access', 'courses.teach'],
  administrator: ADMIN_PERMISSIONS,
  super_admin: [...PERMISSIONS],
};

export function permissionsFor(roles: Role[]): Set<Permission> {
  const out = new Set<Permission>();
  for (const r of roles) for (const p of ROLE_PERMISSIONS[r] ?? []) out.add(p);
  return out;
}

/** Entitlements granted by a membership tier. */
export const ENTITLEMENTS = [
  'library.full',
  'events.member',
  'circles.join',
  'circles.priority',
  'directory.search',
  'introductions.send',
  'certificates',
  'cpd',
  'mentor.apply',
  'alerts.early',
  'sessions.book',
] as const;
export type Entitlement = (typeof ENTITLEMENTS)[number];

export const TIER_KEYS = ['explorer', 'member', 'professional', 'organisation'] as const;
export type TierKey = (typeof TIER_KEYS)[number];

export const CAREER_STAGES = ['student', 'graduate', 'early_career', 'professional', 'senior'] as const;
export type CareerStage = (typeof CAREER_STAGES)[number];

export const OPPORTUNITY_TYPES = [
  'job',
  'internship',
  'scholarship',
  'fellowship',
  'grant',
  'competition',
  'consulting',
  'freelance',
  'certification',
] as const;
export type OpportunityType = (typeof OPPORTUNITY_TYPES)[number];

export const OPPORTUNITY_LEVELS = ['student', 'entry', 'mid', 'senior', 'any'] as const;

export const TRUST_LEVELS = [1, 2, 3] as const;
export type TrustLevel = (typeof TRUST_LEVELS)[number];
export const TRUST_LEVEL_TARGET_HOURS: Record<TrustLevel, number> = { 1: 24, 2: 48, 3: 72 };

/** Verification checklist from build prompt Part 2.6. Stored per opportunity. */
export const VERIFICATION_CHECKLIST = [
  { key: 'official_domain', label: "Official URL is on the organisation's own domain" },
  { key: 'organisation_exists', label: 'Organisation exists and is contactable' },
  { key: 'deadline_confirmed', label: 'Deadline confirmed on the official page' },
  { key: 'eligibility_confirmed', label: 'Eligibility confirmed' },
  { key: 'no_fee', label: 'No application fee' },
  { key: 'no_payment_details', label: 'No request for bank or mobile money details' },
  { key: 'proper_contact', label: 'Contact is not a personal email or a WhatsApp number only' },
] as const;
export type ChecklistKey = (typeof VERIFICATION_CHECKLIST)[number]['key'];

export const RESOURCE_TYPES = [
  'recording',
  'slide_deck',
  'article',
  'knowledge_brief',
  'report',
  'dataset_link',
  'template',
  'external_course',
] as const;

export const EVENT_TYPES = ['webinar', 'physical', 'hybrid', 'roundtable', 'circle_meeting', 'hackathon'] as const;

export const INTRO_REASONS = [
  'career_advice',
  'mentoring',
  'collaboration',
  'hiring',
  'research',
  'learn_about_role',
] as const;

export const NOTIFICATION_CATEGORIES = [
  'account',
  'payments',
  'membership',
  'events',
  'event_reminders',
  'opportunities',
  'opportunity_reminders',
  'introductions',
  'circles',
  'digest',
  'announcements',
] as const;
export type NotificationCategory = (typeof NOTIFICATION_CATEGORIES)[number];

/** Categories members cannot switch off (NTF-02, SRS Appendix B). */
export const TRANSACTIONAL_CATEGORIES: NotificationCategory[] = ['account', 'payments', 'membership'];

export const CHANNELS = ['in_app', 'email', 'sms', 'whatsapp'] as const;
export type Channel = (typeof CHANNELS)[number];

export const PAYMENT_METHODS = ['mtn_momo', 'airtel_money', 'card', 'offline'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const PAYMENT_STATUSES = ['pending', 'successful', 'failed', 'expired', 'refunded', 'partially_refunded'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const PAYMENT_EXPIRY_MINUTES = 15;

export const KIGALI_TZ = 'Africa/Kigali';
