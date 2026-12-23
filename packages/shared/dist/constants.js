"use strict";
// Domain constants shared by the API and the web app.
Object.defineProperty(exports, "__esModule", { value: true });
exports.KIGALI_TZ = exports.PAYMENT_EXPIRY_MINUTES = exports.PAYMENT_STATUSES = exports.PAYMENT_METHODS = exports.CHANNELS = exports.TRANSACTIONAL_CATEGORIES = exports.NOTIFICATION_CATEGORIES = exports.INTRO_REASONS = exports.EVENT_TYPES = exports.RESOURCE_TYPES = exports.VERIFICATION_CHECKLIST = exports.TRUST_LEVEL_TARGET_HOURS = exports.TRUST_LEVELS = exports.OPPORTUNITY_LEVELS = exports.OPPORTUNITY_TYPES = exports.CAREER_STAGES = exports.TIER_KEYS = exports.ENTITLEMENTS = exports.ROLE_PERMISSIONS = exports.PERMISSIONS = exports.SCOPED_ROLES = exports.STAFF_ROLES = exports.ROLES = void 0;
exports.permissionsFor = permissionsFor;
exports.ROLES = [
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
];
/** Roles that must use two-factor authentication before reaching the admin area (SRS 3.1, IAM-06). */
exports.STAFF_ROLES = ['opportunities_editor', 'event_coordinator', 'moderator', 'instructor', 'administrator', 'super_admin'];
/** Roles that are scoped to one object (a pillar or a Circle). */
exports.SCOPED_ROLES = {
    pillar_lead: 'pillar',
    circle_lead: 'circle',
};
exports.PERMISSIONS = [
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
];
const ADMIN_PERMISSIONS = [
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
exports.ROLE_PERMISSIONS = {
    mentor: [],
    circle_lead: [],
    pillar_lead: ['admin.access', 'reports.read'],
    opportunities_editor: ['admin.access', 'opportunities.review', 'opportunities.publish'],
    event_coordinator: ['admin.access', 'events.manage', 'events.checkin', 'circles.manage'],
    moderator: ['admin.access', 'moderation.act', 'reports.read'],
    organisation_admin: [],
    instructor: ['admin.access', 'courses.teach'],
    administrator: ADMIN_PERMISSIONS,
    super_admin: [...exports.PERMISSIONS],
};
function permissionsFor(roles) {
    const out = new Set();
    for (const r of roles)
        for (const p of exports.ROLE_PERMISSIONS[r] ?? [])
            out.add(p);
    return out;
}
/** Entitlements granted by a membership tier. */
exports.ENTITLEMENTS = [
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
];
exports.TIER_KEYS = ['explorer', 'member', 'professional', 'organisation'];
exports.CAREER_STAGES = ['student', 'graduate', 'early_career', 'professional', 'senior'];
exports.OPPORTUNITY_TYPES = [
    'job',
    'internship',
    'scholarship',
    'fellowship',
    'grant',
    'competition',
    'consulting',
    'freelance',
    'certification',
];
exports.OPPORTUNITY_LEVELS = ['student', 'entry', 'mid', 'senior', 'any'];
exports.TRUST_LEVELS = [1, 2, 3];
exports.TRUST_LEVEL_TARGET_HOURS = { 1: 24, 2: 48, 3: 72 };
/** Verification checklist from build prompt Part 2.6. Stored per opportunity. */
exports.VERIFICATION_CHECKLIST = [
    { key: 'official_domain', label: "Official URL is on the organisation's own domain" },
    { key: 'organisation_exists', label: 'Organisation exists and is contactable' },
    { key: 'deadline_confirmed', label: 'Deadline confirmed on the official page' },
    { key: 'eligibility_confirmed', label: 'Eligibility confirmed' },
    { key: 'no_fee', label: 'No application fee' },
    { key: 'no_payment_details', label: 'No request for bank or mobile money details' },
    { key: 'proper_contact', label: 'Contact is not a personal email or a WhatsApp number only' },
];
exports.RESOURCE_TYPES = [
    'recording',
    'slide_deck',
    'article',
    'knowledge_brief',
    'report',
    'dataset_link',
    'template',
    'external_course',
];
exports.EVENT_TYPES = ['webinar', 'physical', 'hybrid', 'roundtable', 'circle_meeting', 'hackathon'];
exports.INTRO_REASONS = [
    'career_advice',
    'mentoring',
    'collaboration',
    'hiring',
    'research',
    'learn_about_role',
];
exports.NOTIFICATION_CATEGORIES = [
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
];
/** Categories members cannot switch off (NTF-02, SRS Appendix B). */
exports.TRANSACTIONAL_CATEGORIES = ['account', 'payments', 'membership'];
exports.CHANNELS = ['in_app', 'email', 'sms', 'whatsapp'];
exports.PAYMENT_METHODS = ['mtn_momo', 'airtel_money', 'card', 'offline'];
exports.PAYMENT_STATUSES = ['pending', 'successful', 'failed', 'expired', 'refunded', 'partially_refunded'];
exports.PAYMENT_EXPIRY_MINUTES = 15;
exports.KIGALI_TZ = 'Africa/Kigali';
//# sourceMappingURL=constants.js.map