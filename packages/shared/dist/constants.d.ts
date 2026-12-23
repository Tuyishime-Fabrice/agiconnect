export declare const ROLES: readonly ["mentor", "circle_lead", "pillar_lead", "opportunities_editor", "event_coordinator", "moderator", "organisation_admin", "instructor", "administrator", "super_admin"];
export type Role = (typeof ROLES)[number];
/** Roles that must use two-factor authentication before reaching the admin area (SRS 3.1, IAM-06). */
export declare const STAFF_ROLES: Role[];
/** Roles that are scoped to one object (a pillar or a Circle). */
export declare const SCOPED_ROLES: Partial<Record<Role, 'pillar' | 'circle'>>;
export declare const PERMISSIONS: readonly ["admin.access", "members.read", "members.manage", "members.export", "verification.review", "opportunities.review", "opportunities.publish", "events.manage", "events.checkin", "circles.manage", "library.manage", "courses.teach", "organisations.manage", "payments.read", "payments.refund", "payments.refund.unlimited", "payments.offline", "announcements.send", "reports.read", "reports.financial", "pages.manage", "imports.run", "settings.manage", "settings.payments", "roles.manage", "tiers.manage", "pillars.manage", "audit.read", "moderation.act", "privacy.requests", "data.export.all", "points.rules"];
export type Permission = (typeof PERMISSIONS)[number];
/**
 * Permission matrix (replaces SRS section 3; see docs/CHANGELOG-SCOPE.md section 3).
 * Only the Super Administrator can change roles, tiers, payment and integration settings,
 * export all data or refund above the configured limit (SRS 3.1).
 */
export declare const ROLE_PERMISSIONS: Record<Role, Permission[]>;
export declare function permissionsFor(roles: Role[]): Set<Permission>;
/** Entitlements granted by a membership tier. */
export declare const ENTITLEMENTS: readonly ["library.full", "events.member", "circles.join", "circles.priority", "directory.search", "introductions.send", "certificates", "cpd", "mentor.apply", "alerts.early", "sessions.book"];
export type Entitlement = (typeof ENTITLEMENTS)[number];
export declare const TIER_KEYS: readonly ["explorer", "member", "professional", "organisation"];
export type TierKey = (typeof TIER_KEYS)[number];
export declare const CAREER_STAGES: readonly ["student", "graduate", "early_career", "professional", "senior"];
export type CareerStage = (typeof CAREER_STAGES)[number];
export declare const OPPORTUNITY_TYPES: readonly ["job", "internship", "scholarship", "fellowship", "grant", "competition", "consulting", "freelance", "certification"];
export type OpportunityType = (typeof OPPORTUNITY_TYPES)[number];
export declare const OPPORTUNITY_LEVELS: readonly ["student", "entry", "mid", "senior", "any"];
export declare const TRUST_LEVELS: readonly [1, 2, 3];
export type TrustLevel = (typeof TRUST_LEVELS)[number];
export declare const TRUST_LEVEL_TARGET_HOURS: Record<TrustLevel, number>;
/** Verification checklist from build prompt Part 2.6. Stored per opportunity. */
export declare const VERIFICATION_CHECKLIST: readonly [{
    readonly key: "official_domain";
    readonly label: "Official URL is on the organisation's own domain";
}, {
    readonly key: "organisation_exists";
    readonly label: "Organisation exists and is contactable";
}, {
    readonly key: "deadline_confirmed";
    readonly label: "Deadline confirmed on the official page";
}, {
    readonly key: "eligibility_confirmed";
    readonly label: "Eligibility confirmed";
}, {
    readonly key: "no_fee";
    readonly label: "No application fee";
}, {
    readonly key: "no_payment_details";
    readonly label: "No request for bank or mobile money details";
}, {
    readonly key: "proper_contact";
    readonly label: "Contact is not a personal email or a WhatsApp number only";
}];
export type ChecklistKey = (typeof VERIFICATION_CHECKLIST)[number]['key'];
export declare const RESOURCE_TYPES: readonly ["recording", "slide_deck", "article", "knowledge_brief", "report", "dataset_link", "template", "external_course"];
export declare const EVENT_TYPES: readonly ["webinar", "physical", "hybrid", "roundtable", "circle_meeting", "hackathon"];
export declare const INTRO_REASONS: readonly ["career_advice", "mentoring", "collaboration", "hiring", "research", "learn_about_role"];
export declare const NOTIFICATION_CATEGORIES: readonly ["account", "payments", "membership", "events", "event_reminders", "opportunities", "opportunity_reminders", "introductions", "circles", "digest", "announcements"];
export type NotificationCategory = (typeof NOTIFICATION_CATEGORIES)[number];
/** Categories members cannot switch off (NTF-02, SRS Appendix B). */
export declare const TRANSACTIONAL_CATEGORIES: NotificationCategory[];
export declare const CHANNELS: readonly ["in_app", "email", "sms", "whatsapp"];
export type Channel = (typeof CHANNELS)[number];
export declare const PAYMENT_METHODS: readonly ["mtn_momo", "airtel_money", "card", "offline"];
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];
export declare const PAYMENT_STATUSES: readonly ["pending", "successful", "failed", "expired", "refunded", "partially_refunded"];
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];
export declare const PAYMENT_EXPIRY_MINUTES = 15;
export declare const KIGALI_TZ = "Africa/Kigali";
