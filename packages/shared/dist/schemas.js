"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.storyStaffCreateSchema = exports.storyStaffSchema = exports.storySubmitSchema = exports.STORY_STATUSES = exports.STORY_OUTCOMES = exports.sessionUpdateSchema = exports.sessionRequestSchema = exports.SESSION_COUNTED = exports.SESSION_STATUSES = exports.SESSION_KINDS = exports.alertsSchema = exports.faqItemSchema = exports.FAQ_PLACEMENTS = exports.teamMemberSchema = exports.newsletterTokenSchema = exports.newsletterSchema = exports.NEWSLETTER_TOPICS = exports.tierSchema = exports.pillarSchema = exports.announcementSchema = exports.waiverCodeSchema = exports.newsSchema = exports.pageSchema = exports.contactSchema = exports.organisationSchema = exports.circleSchema = exports.introRequestSchema = exports.resourceSchema = exports.feedbackSchema = exports.hackathonSubmissionSchema = exports.eventSchema = exports.reportSchema = exports.outcomeSchema = exports.opportunityEditSchema = exports.OPPORTUNITY_PAY = exports.opportunitySubmitSchema = exports.checkoutSchema = exports.preferencesSchema = exports.privacySchema = exports.profileSchema = exports.onboardingSchema = exports.totpEnableSchema = exports.otpVerifySchema = exports.otpSendSchema = exports.verifyEmailSchema = exports.passwordResetSchema = exports.passwordResetRequestSchema = exports.loginSchema = exports.registerSchema = exports.passwordSchema = void 0;
exports.quizMarkingSchema = exports.quizAnswersSchema = exports.questionSchema = exports.QUESTION_TYPES = exports.videoProgressSchema = exports.learnCatalogueSchema = exports.LEARN_LENGTHS = exports.manualCertificateSchema = exports.questionOrderSchema = exports.outlineOrderSchema = exports.submissionReviewSchema = exports.uploadFinishSchema = exports.uploadStartSchema = exports.assignmentDraftSchema = exports.lessonQuizAnswersSchema = exports.quizAnswerSchema = exports.SHORT_ANSWER_MAX = exports.ASSIGNMENT_TEXT_MAX = exports.ASSIGNMENT_MAX_FILES = exports.ASSIGNMENT_MAX_BYTES = exports.ASSIGNMENT_FILE_TYPES = exports.SUBMISSION_STATUSES = exports.SUBMISSION_TYPES = exports.lessonSchema = exports.rubricCriterionSchema = exports.RUBRIC_MAX_CRITERIA = exports.moduleSchema = exports.LESSON_KINDS = exports.courseSchema = exports.LESSON_MAX_CHARS = exports.COURSE_STATUSES = exports.CERTIFICATE_RULES = exports.COURSE_LEVELS = void 0;
exports.assignmentMaxPoints = assignmentMaxPoints;
exports.fileExtension = fileExtension;
exports.learnLength = learnLength;
const zod_1 = require("zod");
const constants_1 = require("./constants");
const utils_1 = require("./utils");
const email = zod_1.z.string().trim().toLowerCase().email().max(254);
const uuid = zod_1.z.string().uuid();
const shortText = (max = 200) => zod_1.z.string().trim().max(max);
exports.passwordSchema = zod_1.z
    .string()
    .min(10, 'Use at least 10 characters')
    .max(200, 'Use at most 200 characters');
exports.registerSchema = zod_1.z.object({
    email,
    password: exports.passwordSchema,
    firstName: shortText(80).min(1),
    lastName: shortText(80).min(1),
    acceptTerms: zod_1.z.literal(true),
});
exports.loginSchema = zod_1.z.object({
    email,
    password: zod_1.z.string().min(1).max(200),
    totp: zod_1.z.string().regex(/^[0-9]{6}$|^[a-z0-9]{10}$/).optional(),
});
exports.passwordResetRequestSchema = zod_1.z.object({ email });
exports.passwordResetSchema = zod_1.z.object({ token: zod_1.z.string().min(20), password: exports.passwordSchema });
exports.verifyEmailSchema = zod_1.z.object({ token: zod_1.z.string().min(20) });
exports.otpSendSchema = zod_1.z.object({ phone: zod_1.z.string().min(9).max(20) });
exports.otpVerifySchema = zod_1.z.object({ phone: zod_1.z.string().min(9).max(20), code: zod_1.z.string().regex(/^[0-9]{6}$/) });
exports.totpEnableSchema = zod_1.z.object({ code: zod_1.z.string().regex(/^[0-9]{6}$/) });
exports.onboardingSchema = zod_1.z.object({
    pillarIds: zod_1.z.array(uuid).min(1, 'Choose at least one pillar').max(2, 'Choose at most two pillars'),
    goals: zod_1.z.array(shortText(120)).max(6).default([]),
    careerStage: zod_1.z.enum(constants_1.CAREER_STAGES).optional(),
    skills: zod_1.z.array(shortText(50)).max(20).default([]),
    country: shortText(80).optional(),
    city: shortText(80).optional(),
    openToIntros: zod_1.z.boolean().default(false),
    introTopics: zod_1.z.array(shortText(60)).max(10).default([]),
    whatsappOptIn: zod_1.z.boolean().default(false),
    whatsappPhone: zod_1.z.string().max(20).optional(),
    directoryVisible: zod_1.z.boolean().default(false),
});
exports.profileSchema = zod_1.z.object({
    firstName: shortText(80).min(1),
    lastName: shortText(80).min(1),
    headline: shortText(140).optional().nullable(),
    organisation: shortText(120).optional().nullable(),
    jobTitle: shortText(120).optional().nullable(),
    country: shortText(80).optional().nullable(),
    city: shortText(80).optional().nullable(),
    bio: shortText(1200).optional().nullable(),
    skills: zod_1.z.array(shortText(50)).max(20).default([]),
    goals: zod_1.z.array(shortText(120)).max(6).default([]),
    pillarIds: zod_1.z.array(uuid).min(1).max(2),
    education: shortText(200).optional().nullable(),
    linkedinUrl: zod_1.z
        .string()
        .trim()
        .url()
        .refine((u) => /^https:\/\/([a-z]+\.)?linkedin\.com\//.test(u), 'Use a linkedin.com link')
        .optional()
        .nullable()
        .or(zod_1.z.literal('')),
    languages: zod_1.z.array(shortText(40)).max(10).default([]),
    careerStage: zod_1.z.enum(constants_1.CAREER_STAGES).optional().nullable(),
    graduationYear: zod_1.z.number().int().min(1950).max(2100).optional().nullable(),
});
exports.privacySchema = zod_1.z.object({
    directoryVisible: zod_1.z.boolean(),
    showOrganisation: zod_1.z.boolean().default(true),
    openToIntros: zod_1.z.boolean(),
    introTopics: zod_1.z.array(shortText(60)).max(10).default([]),
    introContact: zod_1.z.enum(['email', 'linkedin', 'phone']).default('email'),
    personalisation: zod_1.z.boolean().default(true),
    lowDataMode: zod_1.z.boolean().optional(),
});
exports.preferencesSchema = zod_1.z.object({
    items: zod_1.z.array(zod_1.z.object({ category: zod_1.z.enum(constants_1.NOTIFICATION_CATEGORIES), channel: zod_1.z.enum(constants_1.CHANNELS), enabled: zod_1.z.boolean() })),
});
exports.checkoutSchema = zod_1.z.object({
    tierKey: zod_1.z.string().min(1).max(40),
    method: zod_1.z.enum(['mtn_momo', 'airtel_money', 'card']),
    phone: zod_1.z.string().max(20).optional(),
    waiverCode: zod_1.z.string().trim().toUpperCase().max(40).optional(),
});
exports.opportunitySubmitSchema = zod_1.z.object({
    title: shortText(200).min(3),
    organisationName: shortText(160).min(2),
    type: zod_1.z.enum(constants_1.OPPORTUNITY_TYPES),
    pillarIds: zod_1.z.array(uuid).max(3).default([]),
    level: zod_1.z.enum(constants_1.OPPORTUNITY_LEVELS).default('any'),
    locationText: shortText(120).optional().nullable(),
    remote: zod_1.z.boolean().default(false),
    hybrid: zod_1.z.boolean().default(false),
    country: shortText(80).optional().nullable(),
    /** Countries whose residents can apply; empty when the listing does not say. */
    eligibleCountries: zod_1.z.array(shortText(60).min(2)).max(60).default([]),
    salaryText: shortText(160).optional().nullable(),
    eligibility: shortText(2000).optional().nullable(),
    deadline: zod_1.z.string().date().optional().nullable(),
    rolling: zod_1.z.boolean().default(false),
    officialUrl: zod_1.z.string().trim().url().max(500),
    description: shortText(5000).min(10),
    contact: shortText(200).optional().nullable(),
});
/** "paid" or "unpaid" is set by staff only, once confirmed with the organisation; members cannot set it. */
exports.OPPORTUNITY_PAY = ['paid', 'unpaid', 'unknown'];
exports.opportunityEditSchema = exports.opportunitySubmitSchema.extend({ pay: zod_1.z.enum(exports.OPPORTUNITY_PAY).default('unknown') });
exports.outcomeSchema = zod_1.z.object({ outcome: zod_1.z.enum(['applied', 'shortlisted', 'won', 'not_selected']) });
exports.reportSchema = zod_1.z.object({ reason: shortText(80).min(2), details: shortText(1000).optional() });
exports.eventSchema = zod_1.z.object({
    title: shortText(200).min(3),
    summary: shortText(300).optional().nullable(),
    description: shortText(8000).default(''),
    type: zod_1.z.enum(constants_1.EVENT_TYPES),
    pillarIds: zod_1.z.array(uuid).max(3).default([]),
    startsAt: zod_1.z.string().datetime({ offset: true }),
    endsAt: zod_1.z.string().datetime({ offset: true }),
    timeZone: zod_1.z.string().default('Africa/Kigali'),
    venue: shortText(200).optional().nullable(),
    videoUrl: zod_1.z.string().url().optional().nullable().or(zod_1.z.literal('')),
    linkRevealMinutes: zod_1.z.number().int().min(0).max(1440).default(30),
    capacity: zod_1.z.number().int().min(1).max(100000).optional().nullable(),
    audience: zod_1.z.enum(['public', 'members', 'tiers', 'invitation']).default('public'),
    audienceTierKeys: zod_1.z.array(zod_1.z.string()).default([]),
    priceRwf: zod_1.z.number().int().min(0).default(0),
    cpdMinutes: zod_1.z.number().int().min(0).max(6000).default(0),
    language: shortText(40).min(2).default('English'),
    // Hackathons only. Leave prizes empty until they are confirmed: nothing is shown then.
    prizes: shortText(2000).optional().nullable(),
    rules: shortText(8000).optional().nullable(),
    teamSizeMax: zod_1.z.number().int().min(1).max(20).optional().nullable(),
    submissionClosesAt: zod_1.z.string().datetime({ offset: true }).optional().nullable().or(zod_1.z.literal('')),
    results: shortText(8000).optional().nullable(),
    sponsorOrganisationId: uuid.optional().nullable(),
    circleId: uuid.optional().nullable(),
    status: zod_1.z.enum(['draft', 'published', 'cancelled', 'completed']).default('draft'),
});
/** A hackathon participant's project: a public link (repository, slides or video) and a short note. */
exports.hackathonSubmissionSchema = zod_1.z.object({
    teamName: shortText(80).optional().nullable(),
    projectUrl: zod_1.z.string().trim().url().max(500).refine((u) => /^https:\/\//.test(u), { message: 'Use a link that starts with https://' }),
    projectNote: shortText(1000).optional().nullable(),
});
exports.feedbackSchema = zod_1.z.object({ rating: zod_1.z.number().int().min(1).max(5), text: shortText(1000).optional() });
exports.resourceSchema = zod_1.z.object({
    title: shortText(200).min(3),
    type: zod_1.z.enum(constants_1.RESOURCE_TYPES),
    summary: shortText(1000).default(''),
    authors: zod_1.z.array(shortText(100)).default([]),
    pillarIds: zod_1.z.array(uuid).max(3).default([]),
    tags: zod_1.z.array(shortText(40)).max(15).default([]),
    accessLevel: zod_1.z.enum(['public', 'explorer', 'member']).default('member'),
    licence: shortText(120).min(2),
    url: zod_1.z.string().url().optional().nullable().or(zod_1.z.literal('')),
    publishedOn: zod_1.z.string().date().optional().nullable(),
    status: zod_1.z.enum(['draft', 'published']).default('draft'),
});
exports.introRequestSchema = zod_1.z.object({
    recipientId: uuid,
    reason: zod_1.z.enum(constants_1.INTRO_REASONS),
    note: shortText(300).min(10, 'Add a short note (at least 10 characters)'),
});
exports.circleSchema = zod_1.z.object({
    title: shortText(160).min(3),
    topic: shortText(200).min(3),
    description: shortText(4000).default(''),
    pillarId: uuid,
    leadUserId: uuid.optional().nullable(),
    capacity: zod_1.z.number().int().min(8).max(15),
    joinMode: zod_1.z.enum(['open', 'application']),
    startsOn: zod_1.z.string().date(),
    endsOn: zod_1.z.string().date(),
    schedule: shortText(200).default(''),
    whatsappLink: zod_1.z
        .string()
        .url()
        .refine((u) => u.startsWith('https://chat.whatsapp.com/'), 'Use a chat.whatsapp.com invite link')
        .optional()
        .nullable()
        .or(zod_1.z.literal('')),
    cpdMinutesPerSession: zod_1.z.number().int().min(0).max(600).default(60),
    status: zod_1.z.enum(['draft', 'open', 'running', 'closed']).default('draft'),
});
exports.organisationSchema = zod_1.z.object({
    name: shortText(160).min(2),
    types: zod_1.z.array(zod_1.z.enum(['employer', 'partner', 'sponsor', 'university', 'corporate_member'])).min(1),
    status: zod_1.z.enum(['prospect', 'active', 'renewal', 'ended']).default('prospect'),
    website: zod_1.z.string().url().optional().nullable().or(zod_1.z.literal('')),
    country: shortText(80).optional().nullable(),
    logoPermission: zod_1.z.boolean().default(false),
    agreementStart: zod_1.z.string().date().optional().nullable(),
    agreementEnd: zod_1.z.string().date().optional().nullable(),
    valueCashRwf: zod_1.z.number().int().min(0).optional().nullable(),
    valueInKind: shortText(500).optional().nullable(),
    confirmedDomains: zod_1.z.array(zod_1.z.string().trim().toLowerCase().regex(/^[a-z0-9.-]+\.[a-z]{2,}$/)).default([]),
    seatLimit: zod_1.z.number().int().min(0).max(10000).optional().nullable(),
    seatTierKey: zod_1.z.string().optional().nullable(),
    notes: shortText(2000).optional().nullable(),
});
exports.contactSchema = zod_1.z.object({
    name: shortText(120).min(2),
    email,
    subject: shortText(160).min(2),
    message: shortText(4000).min(10),
    website: zod_1.z.string().max(0).optional(), // honeypot: must stay empty
});
exports.pageSchema = zod_1.z.object({
    slug: zod_1.z.string().regex(/^[a-z0-9-]+$/).max(80),
    title: shortText(160).min(2),
    body: zod_1.z.string().max(100000),
    status: zod_1.z.enum(['draft', 'published']),
    publishAt: zod_1.z.string().datetime({ offset: true }).optional().nullable(),
    seoDescription: shortText(300).optional().nullable(),
});
exports.newsSchema = exports.pageSchema.extend({
    summary: shortText(400).default(''),
    pillarIds: zod_1.z.array(uuid).default([]),
    authorName: shortText(120).optional().nullable(),
});
exports.waiverCodeSchema = zod_1.z.object({
    code: zod_1.z.string().trim().toUpperCase().regex(/^[A-Z0-9-]{4,40}$/),
    kind: zod_1.z.enum(['percent', 'fixed']),
    value: zod_1.z.number().int().min(1),
    maxUses: zod_1.z.number().int().min(1).optional().nullable(),
    validFrom: zod_1.z.string().datetime({ offset: true }).optional().nullable(),
    validTo: zod_1.z.string().datetime({ offset: true }).optional().nullable(),
    tierKeys: zod_1.z.array(zod_1.z.string()).default([]),
    active: zod_1.z.boolean().default(true),
});
exports.announcementSchema = zod_1.z.object({
    title: shortText(160).min(2),
    body: shortText(4000).min(2),
    channels: zod_1.z.array(zod_1.z.enum(['in_app', 'email', 'whatsapp'])).min(1),
    segment: zod_1.z.object({
        tierKeys: zod_1.z.array(zod_1.z.string()).default([]),
        pillarIds: zod_1.z.array(uuid).default([]),
        countries: zod_1.z.array(zod_1.z.string()).default([]),
        eventId: uuid.optional().nullable(),
    }),
    scheduledAt: zod_1.z.string().datetime({ offset: true }).optional().nullable(),
});
exports.pillarSchema = zod_1.z.object({
    name: shortText(80).min(2),
    slug: zod_1.z.string().regex(/^[a-z0-9-]+$/).max(60),
    kind: zod_1.z.enum(['domain', 'service']),
    description: shortText(1000).default(''),
    colour: zod_1.z.string().regex(/^#[0-9A-Fa-f]{6}$/),
    icon: zod_1.z.string().max(40),
    order: zod_1.z.number().int().default(0),
    sponsorOrganisationId: uuid.optional().nullable(),
});
exports.tierSchema = zod_1.z.object({
    key: zod_1.z.string().regex(/^[a-z0-9_]+$/).max(40),
    name: shortText(80).min(2),
    description: shortText(500).default(''),
    eligibility: shortText(500).default(''),
    priceRwf: zod_1.z.number().int().min(0),
    durationMonths: zod_1.z.number().int().min(1).max(60),
    requiresVerification: zod_1.z.boolean(),
    benefits: zod_1.z.array(shortText(160)).default([]),
    entitlements: zod_1.z.array(zod_1.z.string()).default([]),
    active: zod_1.z.boolean().default(true),
    selfCheckout: zod_1.z.boolean().default(true),
    order: zod_1.z.number().int().default(0),
    sessionsPerMonth: zod_1.z.number().int().min(0).max(31).default(0),
});
// ---------------------------------------------------------------- site content (Phase 1)
/** Newsletter topics a visitor can choose. Labels live in the web locale files. */
exports.NEWSLETTER_TOPICS = ['jobs', 'webinars', 'hackathons', 'courses'];
exports.newsletterSchema = zod_1.z.object({
    email,
    topics: zod_1.z.array(zod_1.z.enum(exports.NEWSLETTER_TOPICS)).min(1).max(exports.NEWSLETTER_TOPICS.length),
    consent: zod_1.z.literal(true),
    source: zod_1.z.enum(['home', 'footer', 'listing']).default('home'),
    website: zod_1.z.string().max(0).optional(), // honeypot: must stay empty
});
exports.newsletterTokenSchema = zod_1.z.object({ token: zod_1.z.string().min(20).max(200) });
exports.teamMemberSchema = zod_1.z.object({
    name: shortText(120).min(2),
    role: shortText(160).min(2),
    bio: zod_1.z.string().trim().max(600).default(''),
    order: zod_1.z.coerce.number().int().min(0).max(999).default(0),
    published: zod_1.z.boolean().default(false),
});
exports.FAQ_PLACEMENTS = ['home', 'membership'];
exports.faqItemSchema = zod_1.z.object({
    question: shortText(200).min(3),
    answer: zod_1.z.string().trim().min(3).max(2000),
    placements: zod_1.z.array(zod_1.z.enum(exports.FAQ_PLACEMENTS)).default([]),
    order: zod_1.z.coerce.number().int().min(0).max(999).default(0),
    published: zod_1.z.boolean().default(true),
});
// ---------------------------------------------------------------- Phase 2: alerts and sessions
/** Email alerts for new listings: fields are pillar ids, types are opportunity types. */
exports.alertsSchema = zod_1.z.object({
    alertsEnabled: zod_1.z.boolean(),
    alertPillarIds: zod_1.z.array(uuid).max(6).default([]),
    alertTypes: zod_1.z.array(zod_1.z.enum(constants_1.OPPORTUNITY_TYPES)).max(constants_1.OPPORTUNITY_TYPES.length).default([]),
});
/** One-to-one sessions included in Member and Professional (up to the tier's sessionsPerMonth). */
exports.SESSION_KINDS = ['application_help', 'interview_practice', 'career_guidance'];
exports.SESSION_STATUSES = ['requested', 'scheduled', 'completed', 'cancelled', 'declined'];
/** Statuses that use up one of the month's sessions. */
exports.SESSION_COUNTED = ['requested', 'scheduled', 'completed'];
exports.sessionRequestSchema = zod_1.z.object({
    kind: zod_1.z.enum(exports.SESSION_KINDS),
    topic: shortText(1000).min(10),
    preferredTimes: shortText(300).optional().nullable(),
});
exports.sessionUpdateSchema = zod_1.z
    .object({
    status: zod_1.z.enum(exports.SESSION_STATUSES),
    scheduledAt: zod_1.z.string().datetime({ offset: true }).optional().nullable(),
    meetingUrl: zod_1.z.string().trim().url().max(500).optional().nullable().or(zod_1.z.literal('')),
    staffNote: shortText(1000).optional().nullable(),
    reason: shortText(500).optional().nullable(),
})
    .refine((v) => v.status !== 'scheduled' || !!v.scheduledAt, { path: ['scheduledAt'], message: 'Choose a date and time.' })
    .refine((v) => !['declined', 'cancelled'].includes(v.status) || !!v.reason?.trim(), { path: ['reason'], message: 'Give a reason; the member sees it.' });
// Phase 3: success stories, published only with the member's recorded consent.
exports.STORY_OUTCOMES = ['job', 'internship', 'scholarship', 'skills', 'network', 'business', 'other'];
exports.STORY_STATUSES = ['submitted', 'published', 'hidden', 'rejected', 'withdrawn'];
/** A member sends their own story. The consent box must be ticked; it is recorded with the wording shown. */
exports.storySubmitSchema = zod_1.z.object({
    name: shortText(120).min(2),
    role: shortText(160).optional().nullable(),
    outcome: zod_1.z.enum(exports.STORY_OUTCOMES),
    quote: shortText(240).min(10),
    body: shortText(3000).default(''),
    pillarIds: zod_1.z.array(uuid).max(3).default([]),
    useProfilePhoto: zod_1.z.boolean().default(false),
    consent: zod_1.z.literal(true, { errorMap: () => ({ message: 'Tick the box to agree, or we cannot publish your story.' }) }),
});
/** Staff add a story for which they hold the person's written consent, or edit and review one. */
exports.storyStaffSchema = zod_1.z.object({
    name: shortText(120).min(2),
    role: shortText(160).optional().nullable(),
    outcome: zod_1.z.enum(exports.STORY_OUTCOMES),
    quote: shortText(240).min(10),
    body: shortText(3000).default(''),
    pillarIds: zod_1.z.array(uuid).max(3).default([]),
    featured: zod_1.z.boolean().default(false),
    status: zod_1.z.enum(['submitted', 'published', 'hidden', 'rejected']).default('submitted'),
    reviewNote: shortText(500).optional().nullable(),
});
exports.storyStaffCreateSchema = exports.storyStaffSchema.extend({
    consentConfirmed: zod_1.z.literal(true, { errorMap: () => ({ message: 'Confirm that you hold the person’s written consent.' }) }),
    consentNote: shortText(500).min(10),
});
// Phase 4: courses, lessons, quizzes.
exports.COURSE_LEVELS = ['beginner', 'intermediate', 'advanced'];
/** When a course certificate is issued: on passing, on passing plus every optional lesson, or by staff by hand. */
exports.CERTIFICATE_RULES = ['completion', 'completion_all', 'manual'];
/** review: an instructor has sent the course to staff for publishing. */
exports.COURSE_STATUSES = ['draft', 'review', 'published', 'retired'];
/** Lessons stay small so they open quickly on a slow connection. */
exports.LESSON_MAX_CHARS = 50_000;
exports.courseSchema = zod_1.z.object({
    title: shortText(200).min(3),
    summary: shortText(500).default(''),
    description: shortText(8000).default(''),
    pillarIds: zod_1.z.array(uuid).max(3).default([]),
    level: zod_1.z.enum(exports.COURSE_LEVELS).default('beginner'),
    accessLevel: zod_1.z.enum(['explorer', 'member']).default('explorer'),
    estimatedMinutes: zod_1.z.number().int().min(5).max(6000).default(30),
    cpdMinutes: zod_1.z.number().int().min(0).max(6000).default(0),
    passMark: zod_1.z.number().int().min(50).max(100).default(70),
    status: zod_1.z.enum(exports.COURSE_STATUSES).default('draft'),
    // AGI Learn: what learners will be able to do, and who the course is for.
    outcomes: zod_1.z.array(shortText(200).min(2)).max(12).default([]),
    audience: shortText(1000).default(''),
    certificateEnabled: zod_1.z.boolean().default(true),
    certificateRule: zod_1.z.enum(exports.CERTIFICATE_RULES).default('completion'),
});
exports.LESSON_KINDS = ['text', 'video', 'quiz', 'assignment'];
exports.moduleSchema = zod_1.z.object({
    title: shortText(200).min(2),
    order: zod_1.z.number().int().min(0).max(999).default(0),
});
exports.RUBRIC_MAX_CRITERIA = 6;
/** One rubric criterion: what is assessed and the most points it can earn. */
exports.rubricCriterionSchema = zod_1.z.object({
    title: shortText(120).min(2),
    description: shortText(500).default(''),
    points: zod_1.z.number().int().min(1).max(100),
});
/** The most points an assignment can earn: the rubric's total when it has one, else its maximum, else 100. */
function assignmentMaxPoints(l) {
    const rubric = Array.isArray(l.rubric) ? l.rubric : [];
    if (rubric.length)
        return rubric.reduce((sum, c) => sum + (Number(c.points) || 0), 0);
    return l.maxPoints ?? 100;
}
exports.lessonSchema = zod_1.z.object({
    title: shortText(200).min(2),
    order: zod_1.z.number().int().min(0).max(999).default(0),
    body: zod_1.z.string().max(exports.LESSON_MAX_CHARS, { message: `Keep a lesson under ${exports.LESSON_MAX_CHARS.toLocaleString('en-GB')} characters so it opens quickly on a slow connection. Split it into two lessons.` }).default(''),
    minutes: zod_1.z.number().int().min(1).max(120).default(5),
    videoUrl: zod_1.z.string().url().startsWith('https://').optional().nullable().or(zod_1.z.literal('')),
    videoMb: zod_1.z.number().int().min(1).max(2000).optional().nullable(),
    // AGI Learn
    moduleId: uuid.optional().nullable(),
    kind: zod_1.z.enum(exports.LESSON_KINDS).default('text'),
    required: zod_1.z.boolean().default(true),
    /** A YouTube link or ID; only the ID is kept. */
    youtubeUrl: zod_1.z
        .string()
        .trim()
        .max(300)
        .optional()
        .nullable()
        .refine((v) => !v || (0, utils_1.youtubeId)(v) !== null, { message: 'Paste a YouTube link, for example https://www.youtube.com/watch?v=..., or leave it empty.' }),
    videoSummary: zod_1.z.string().max(20_000).default(''),
    keyPoints: zod_1.z.array(shortText(300).min(2)).max(12).default([]),
    // Quiz lessons (Phase 2). Empty pass mark: the course's; empty attempts: no limit; empty time limit: untimed.
    passMark: zod_1.z.number().int().min(1).max(100).optional().nullable(),
    maxAttempts: zod_1.z.number().int().min(1).max(20).optional().nullable(),
    timeLimitMinutes: zod_1.z.number().int().min(1).max(240).optional().nullable(),
    // Assignment lessons (Phase 2).
    submissionTypes: zod_1.z.array(zod_1.z.enum(['file', 'link', 'text'])).max(3).default([]),
    dueAt: zod_1.z.string().datetime({ offset: true }).optional().nullable().or(zod_1.z.literal('')),
    /** Assignment marking: maximum points (empty: 100), an optional rubric that then sets the maximum, and resubmission. */
    maxPoints: zod_1.z.number().int().min(1).max(1000).optional().nullable(),
    rubric: zod_1.z.array(exports.rubricCriterionSchema).max(exports.RUBRIC_MAX_CRITERIA).default([]),
    allowResubmit: zod_1.z.boolean().default(true),
});
exports.SUBMISSION_TYPES = ['file', 'link', 'text'];
/** replaced: a newer version was sent before this one was reviewed. */
exports.SUBMISSION_STATUSES = ['draft', 'submitted', 'needs_changes', 'approved', 'replaced'];
/** Files a learner may send with an assignment, by extension. The server checks the content matches, not the name alone. */
exports.ASSIGNMENT_FILE_TYPES = {
    pdf: { mime: 'application/pdf', label: 'PDF' },
    docx: { mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', label: 'Word' },
    xlsx: { mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', label: 'Excel' },
    pptx: { mime: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', label: 'PowerPoint' },
    jpg: { mime: 'image/jpeg', label: 'JPEG' },
    jpeg: { mime: 'image/jpeg', label: 'JPEG' },
    png: { mime: 'image/png', label: 'PNG' },
    webp: { mime: 'image/webp', label: 'WebP' },
    zip: { mime: 'application/zip', label: 'ZIP' },
};
exports.ASSIGNMENT_MAX_BYTES = 20 * 1024 * 1024;
exports.ASSIGNMENT_MAX_FILES = 5;
exports.ASSIGNMENT_TEXT_MAX = 20_000;
/** The longest written answer to a short-answer question. */
exports.SHORT_ANSWER_MAX = 1000;
/** The extension of a file name, lower case, or empty. */
function fileExtension(name) {
    const m = /\.([a-z0-9]{1,5})$/i.exec(name.trim());
    return m ? m[1].toLowerCase() : '';
}
/** One answer: the chosen option (counted from 0), or the text of a short answer. */
exports.quizAnswerSchema = zod_1.z.union([zod_1.z.number().int().min(0).max(5), zod_1.z.string().max(exports.SHORT_ANSWER_MAX, { message: `Keep each written answer under ${exports.SHORT_ANSWER_MAX} characters.` })]);
/** Answers saved so far in a quiz lesson: question ID to the answer. */
exports.lessonQuizAnswersSchema = zod_1.z.object({
    answers: zod_1.z.record(uuid, exports.quizAnswerSchema).refine((a) => Object.keys(a).length <= 100, 'Too many answers.'),
});
/** A written answer and a link, autosaved while the learner works. */
exports.assignmentDraftSchema = zod_1.z.object({
    text: zod_1.z.string().max(exports.ASSIGNMENT_TEXT_MAX, { message: `Keep the written answer under ${exports.ASSIGNMENT_TEXT_MAX.toLocaleString('en-GB')} characters, or attach a file.` }).default(''),
    link: zod_1.z.string().trim().url({ message: 'Paste a full link that starts with https://' }).startsWith('https://', { message: 'Paste a full link that starts with https://' }).max(500).optional().nullable().or(zod_1.z.literal('')),
});
exports.uploadStartSchema = zod_1.z.object({
    name: shortText(200).min(1),
    size: zod_1.z.number().int().min(1).max(exports.ASSIGNMENT_MAX_BYTES, { message: 'The file is too large. The limit is 20 MB.' }),
});
exports.uploadFinishSchema = zod_1.z.object({
    key: zod_1.z.string().min(10).max(200),
    token: zod_1.z.string().min(10).max(200),
    name: shortText(200).min(1),
    size: zod_1.z.number().int().min(1).max(exports.ASSIGNMENT_MAX_BYTES),
});
/**
 * Staff review of a submitted version. Asking for changes needs a note the learner can act on. The grade is in points
 * (out of the assignment's maximum); with a rubric, the points for each criterion are sent and the grade is their sum.
 */
exports.submissionReviewSchema = zod_1.z
    .object({
    status: zod_1.z.enum(['needs_changes', 'approved']),
    feedback: shortText(5000).default(''),
    grade: zod_1.z.number().int().min(0).max(1000).optional().nullable(),
    rubricScores: zod_1.z.array(zod_1.z.number().int().min(0).max(100)).max(exports.RUBRIC_MAX_CRITERIA).optional(),
})
    .refine((r) => r.status === 'approved' || r.feedback.length >= 5, { path: ['feedback'], message: 'Say what needs to change, so the learner can fix it.' });
/** Course builder: the whole outline in its new order (modules, then each lesson with the module it now sits in). */
exports.outlineOrderSchema = zod_1.z.object({
    modules: zod_1.z.array(uuid).max(200),
    lessons: zod_1.z.array(zod_1.z.object({ id: uuid, moduleId: uuid.nullable() })).max(500),
});
/** Course builder: the questions of one quiz (a quiz lesson, or the final quiz when lessonId is null) in their new order. */
exports.questionOrderSchema = zod_1.z.object({ lessonId: uuid.nullable(), ids: zod_1.z.array(uuid).min(1).max(200) });
/** Staff issue a course certificate by hand. The reason is kept in the audit log. */
exports.manualCertificateSchema = zod_1.z.object({ userId: uuid, reason: shortText(500).min(3) });
exports.LEARN_LENGTHS = ['short', 'medium', 'long'];
/** Catalogue length filter in minutes: under 1 hour, 1 to 4 hours, over 4 hours. */
function learnLength(minutes) {
    return minutes < 60 ? 'short' : minutes <= 240 ? 'medium' : 'long';
}
exports.learnCatalogueSchema = zod_1.z.object({
    q: shortText(100).optional(),
    pillar: uuid.optional(),
    level: zod_1.z.enum(exports.COURSE_LEVELS).optional(),
    price: zod_1.z.enum(['free', 'paid']).optional(),
    length: zod_1.z.enum(exports.LEARN_LENGTHS).optional(),
});
exports.videoProgressSchema = zod_1.z.object({
    position: zod_1.z.number().min(0).max(86_400),
    duration: zod_1.z.number().min(1).max(86_400),
});
/** choice: multiple choice; true_false: two fixed answers; short: a written answer. */
exports.QUESTION_TYPES = ['choice', 'true_false', 'short'];
exports.questionSchema = zod_1.z
    .object({
    type: zod_1.z.enum(exports.QUESTION_TYPES).default('choice'),
    prompt: shortText(500).min(5),
    order: zod_1.z.number().int().min(0).max(999).default(0),
    /** Multiple choice only; true or false questions always offer True and False. */
    options: zod_1.z.array(shortText(300).min(1)).max(6).default([]),
    /** Counted from 1, as staff see the answers listed (true or false: 1 is True, 2 is False). */
    correctAnswer: zod_1.z.number().int().min(1).max(6).default(1),
    /** Short answers: answers marked right automatically (case and extra spaces ignored). Empty: an instructor marks it. */
    acceptedAnswers: zod_1.z.array(shortText(200).min(1)).max(10).default([]),
    explanation: shortText(1000).default(''),
    /** The quiz lesson the question belongs to; empty for the course's final quiz. */
    lessonId: uuid.optional().nullable().or(zod_1.z.literal('')),
})
    .superRefine((q, ctx) => {
    if (q.type === 'choice') {
        if (q.options.length < 2)
            ctx.addIssue({ code: 'custom', path: ['options'], message: 'Give at least two answers to choose from.' });
        else if (q.correctAnswer > q.options.length)
            ctx.addIssue({ code: 'custom', path: ['correctAnswer'], message: 'The right answer must be one of the answers listed (1 for the first line, 2 for the second, and so on).' });
    }
    if (q.type === 'true_false' && q.correctAnswer > 2)
        ctx.addIssue({ code: 'custom', path: ['correctAnswer'], message: 'Choose True or False as the right answer.' });
    // The final quiz is always marked straight away, so its short answers need at least one accepted answer.
    if (q.type === 'short' && !q.lessonId && !q.acceptedAnswers.length) {
        ctx.addIssue({ code: 'custom', path: ['acceptedAnswers'], message: 'The final quiz is marked straight away, so add at least one accepted answer.' });
    }
});
/** The final quiz: one answer per question, in order (an option counted from 0, or the text of a short answer). */
exports.quizAnswersSchema = zod_1.z.object({ answers: zod_1.z.array(exports.quizAnswerSchema).min(1).max(100) });
/** Instructor marks for the short answers of a quiz attempt that wait for marking (true is right), with optional feedback. */
exports.quizMarkingSchema = zod_1.z.object({
    marks: zod_1.z.record(uuid, zod_1.z.boolean()).refine((m) => Object.keys(m).length <= 100, 'Too many marks.'),
    feedback: shortText(5000).default(''),
});
//# sourceMappingURL=schemas.js.map