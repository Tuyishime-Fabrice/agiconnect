import { z } from 'zod';
import {
  CAREER_STAGES,
  EVENT_TYPES,
  INTRO_REASONS,
  OPPORTUNITY_LEVELS,
  OPPORTUNITY_TYPES,
  RESOURCE_TYPES,
  NOTIFICATION_CATEGORIES,
  CHANNELS,
} from './constants';
import { youtubeId } from './utils';

const email = z.string().trim().toLowerCase().email().max(254);
const uuid = z.string().uuid();
const shortText = (max = 200) => z.string().trim().max(max);

export const passwordSchema = z
  .string()
  .min(10, 'Use at least 10 characters')
  .max(200, 'Use at most 200 characters');

export const registerSchema = z.object({
  email,
  password: passwordSchema,
  firstName: shortText(80).min(1),
  lastName: shortText(80).min(1),
  acceptTerms: z.literal(true),
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email,
  password: z.string().min(1).max(200),
  totp: z.string().regex(/^[0-9]{6}$|^[a-z0-9]{10}$/).optional(),
});

export const passwordResetRequestSchema = z.object({ email });
export const passwordResetSchema = z.object({ token: z.string().min(20), password: passwordSchema });
export const verifyEmailSchema = z.object({ token: z.string().min(20) });
export const otpSendSchema = z.object({ phone: z.string().min(9).max(20) });
export const otpVerifySchema = z.object({ phone: z.string().min(9).max(20), code: z.string().regex(/^[0-9]{6}$/) });
export const totpEnableSchema = z.object({ code: z.string().regex(/^[0-9]{6}$/) });

export const onboardingSchema = z.object({
  pillarIds: z.array(uuid).min(1, 'Choose at least one pillar').max(2, 'Choose at most two pillars'),
  goals: z.array(shortText(120)).max(6).default([]),
  careerStage: z.enum(CAREER_STAGES).optional(),
  skills: z.array(shortText(50)).max(20).default([]),
  country: shortText(80).optional(),
  city: shortText(80).optional(),
  openToIntros: z.boolean().default(false),
  introTopics: z.array(shortText(60)).max(10).default([]),
  whatsappOptIn: z.boolean().default(false),
  whatsappPhone: z.string().max(20).optional(),
  directoryVisible: z.boolean().default(false),
});
export type OnboardingInput = z.infer<typeof onboardingSchema>;

export const profileSchema = z.object({
  firstName: shortText(80).min(1),
  lastName: shortText(80).min(1),
  headline: shortText(140).optional().nullable(),
  organisation: shortText(120).optional().nullable(),
  jobTitle: shortText(120).optional().nullable(),
  country: shortText(80).optional().nullable(),
  city: shortText(80).optional().nullable(),
  bio: shortText(1200).optional().nullable(),
  skills: z.array(shortText(50)).max(20).default([]),
  goals: z.array(shortText(120)).max(6).default([]),
  pillarIds: z.array(uuid).min(1).max(2),
  education: shortText(200).optional().nullable(),
  linkedinUrl: z
    .string()
    .trim()
    .url()
    .refine((u) => /^https:\/\/([a-z]+\.)?linkedin\.com\//.test(u), 'Use a linkedin.com link')
    .optional()
    .nullable()
    .or(z.literal('')),
  languages: z.array(shortText(40)).max(10).default([]),
  careerStage: z.enum(CAREER_STAGES).optional().nullable(),
  graduationYear: z.number().int().min(1950).max(2100).optional().nullable(),
});

export const privacySchema = z.object({
  directoryVisible: z.boolean(),
  showOrganisation: z.boolean().default(true),
  openToIntros: z.boolean(),
  introTopics: z.array(shortText(60)).max(10).default([]),
  introContact: z.enum(['email', 'linkedin', 'phone']).default('email'),
  personalisation: z.boolean().default(true),
  lowDataMode: z.boolean().optional(),
});

export const preferencesSchema = z.object({
  items: z.array(z.object({ category: z.enum(NOTIFICATION_CATEGORIES), channel: z.enum(CHANNELS), enabled: z.boolean() })),
});

export const checkoutSchema = z.object({
  tierKey: z.string().min(1).max(40),
  method: z.enum(['mtn_momo', 'airtel_money', 'card']),
  phone: z.string().max(20).optional(),
  waiverCode: z.string().trim().toUpperCase().max(40).optional(),
});

export const opportunitySubmitSchema = z.object({
  title: shortText(200).min(3),
  organisationName: shortText(160).min(2),
  type: z.enum(OPPORTUNITY_TYPES),
  pillarIds: z.array(uuid).max(3).default([]),
  level: z.enum(OPPORTUNITY_LEVELS).default('any'),
  locationText: shortText(120).optional().nullable(),
  remote: z.boolean().default(false),
  hybrid: z.boolean().default(false),
  country: shortText(80).optional().nullable(),
  /** Countries whose residents can apply; empty when the listing does not say. */
  eligibleCountries: z.array(shortText(60).min(2)).max(60).default([]),
  salaryText: shortText(160).optional().nullable(),
  eligibility: shortText(2000).optional().nullable(),
  deadline: z.string().date().optional().nullable(),
  rolling: z.boolean().default(false),
  officialUrl: z.string().trim().url().max(500),
  description: shortText(5000).min(10),
  contact: shortText(200).optional().nullable(),
});
export type OpportunitySubmitInput = z.infer<typeof opportunitySubmitSchema>;

/** "paid" or "unpaid" is set by staff only, once confirmed with the organisation; members cannot set it. */
export const OPPORTUNITY_PAY = ['paid', 'unpaid', 'unknown'] as const;
export const opportunityEditSchema = opportunitySubmitSchema.extend({ pay: z.enum(OPPORTUNITY_PAY).default('unknown') });

export const outcomeSchema = z.object({ outcome: z.enum(['applied', 'shortlisted', 'won', 'not_selected']) });
export const reportSchema = z.object({ reason: shortText(80).min(2), details: shortText(1000).optional() });

export const eventSchema = z.object({
  title: shortText(200).min(3),
  summary: shortText(300).optional().nullable(),
  description: shortText(8000).default(''),
  type: z.enum(EVENT_TYPES),
  pillarIds: z.array(uuid).max(3).default([]),
  startsAt: z.string().datetime({ offset: true }),
  endsAt: z.string().datetime({ offset: true }),
  timeZone: z.string().default('Africa/Kigali'),
  venue: shortText(200).optional().nullable(),
  videoUrl: z.string().url().optional().nullable().or(z.literal('')),
  linkRevealMinutes: z.number().int().min(0).max(1440).default(30),
  capacity: z.number().int().min(1).max(100000).optional().nullable(),
  audience: z.enum(['public', 'members', 'tiers', 'invitation']).default('public'),
  audienceTierKeys: z.array(z.string()).default([]),
  priceRwf: z.number().int().min(0).default(0),
  cpdMinutes: z.number().int().min(0).max(6000).default(0),
  language: shortText(40).min(2).default('English'),
  // Hackathons only. Leave prizes empty until they are confirmed: nothing is shown then.
  prizes: shortText(2000).optional().nullable(),
  rules: shortText(8000).optional().nullable(),
  teamSizeMax: z.number().int().min(1).max(20).optional().nullable(),
  submissionClosesAt: z.string().datetime({ offset: true }).optional().nullable().or(z.literal('')),
  results: shortText(8000).optional().nullable(),
  sponsorOrganisationId: uuid.optional().nullable(),
  circleId: uuid.optional().nullable(),
  status: z.enum(['draft', 'published', 'cancelled', 'completed']).default('draft'),
});

/** A hackathon participant's project: a public link (repository, slides or video) and a short note. */
export const hackathonSubmissionSchema = z.object({
  teamName: shortText(80).optional().nullable(),
  projectUrl: z.string().trim().url().max(500).refine((u) => /^https:\/\//.test(u), { message: 'Use a link that starts with https://' }),
  projectNote: shortText(1000).optional().nullable(),
});

export const feedbackSchema = z.object({ rating: z.number().int().min(1).max(5), text: shortText(1000).optional() });

export const resourceSchema = z.object({
  title: shortText(200).min(3),
  type: z.enum(RESOURCE_TYPES),
  summary: shortText(1000).default(''),
  authors: z.array(shortText(100)).default([]),
  pillarIds: z.array(uuid).max(3).default([]),
  tags: z.array(shortText(40)).max(15).default([]),
  accessLevel: z.enum(['public', 'explorer', 'member']).default('member'),
  licence: shortText(120).min(2),
  url: z.string().url().optional().nullable().or(z.literal('')),
  publishedOn: z.string().date().optional().nullable(),
  status: z.enum(['draft', 'published']).default('draft'),
});

export const introRequestSchema = z.object({
  recipientId: uuid,
  reason: z.enum(INTRO_REASONS),
  note: shortText(300).min(10, 'Add a short note (at least 10 characters)'),
});

export const circleSchema = z.object({
  title: shortText(160).min(3),
  topic: shortText(200).min(3),
  description: shortText(4000).default(''),
  pillarId: uuid,
  leadUserId: uuid.optional().nullable(),
  capacity: z.number().int().min(8).max(15),
  joinMode: z.enum(['open', 'application']),
  startsOn: z.string().date(),
  endsOn: z.string().date(),
  schedule: shortText(200).default(''),
  whatsappLink: z
    .string()
    .url()
    .refine((u) => u.startsWith('https://chat.whatsapp.com/'), 'Use a chat.whatsapp.com invite link')
    .optional()
    .nullable()
    .or(z.literal('')),
  cpdMinutesPerSession: z.number().int().min(0).max(600).default(60),
  status: z.enum(['draft', 'open', 'running', 'closed']).default('draft'),
});

export const organisationSchema = z.object({
  name: shortText(160).min(2),
  types: z.array(z.enum(['employer', 'partner', 'sponsor', 'university', 'corporate_member'])).min(1),
  status: z.enum(['prospect', 'active', 'renewal', 'ended']).default('prospect'),
  website: z.string().url().optional().nullable().or(z.literal('')),
  country: shortText(80).optional().nullable(),
  logoPermission: z.boolean().default(false),
  agreementStart: z.string().date().optional().nullable(),
  agreementEnd: z.string().date().optional().nullable(),
  valueCashRwf: z.number().int().min(0).optional().nullable(),
  valueInKind: shortText(500).optional().nullable(),
  confirmedDomains: z.array(z.string().trim().toLowerCase().regex(/^[a-z0-9.-]+\.[a-z]{2,}$/)).default([]),
  seatLimit: z.number().int().min(0).max(10000).optional().nullable(),
  seatTierKey: z.string().optional().nullable(),
  notes: shortText(2000).optional().nullable(),
});

export const contactSchema = z.object({
  name: shortText(120).min(2),
  email,
  subject: shortText(160).min(2),
  message: shortText(4000).min(10),
  website: z.string().max(0).optional(), // honeypot: must stay empty
});

export const pageSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/).max(80),
  title: shortText(160).min(2),
  body: z.string().max(100000),
  status: z.enum(['draft', 'published']),
  publishAt: z.string().datetime({ offset: true }).optional().nullable(),
  seoDescription: shortText(300).optional().nullable(),
});

export const newsSchema = pageSchema.extend({
  summary: shortText(400).default(''),
  pillarIds: z.array(uuid).default([]),
  authorName: shortText(120).optional().nullable(),
});

export const waiverCodeSchema = z.object({
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9-]{4,40}$/),
  kind: z.enum(['percent', 'fixed']),
  value: z.number().int().min(1),
  maxUses: z.number().int().min(1).optional().nullable(),
  validFrom: z.string().datetime({ offset: true }).optional().nullable(),
  validTo: z.string().datetime({ offset: true }).optional().nullable(),
  tierKeys: z.array(z.string()).default([]),
  active: z.boolean().default(true),
});

export const announcementSchema = z.object({
  title: shortText(160).min(2),
  body: shortText(4000).min(2),
  channels: z.array(z.enum(['in_app', 'email', 'whatsapp'])).min(1),
  segment: z.object({
    tierKeys: z.array(z.string()).default([]),
    pillarIds: z.array(uuid).default([]),
    countries: z.array(z.string()).default([]),
    eventId: uuid.optional().nullable(),
  }),
  scheduledAt: z.string().datetime({ offset: true }).optional().nullable(),
});

export const pillarSchema = z.object({
  name: shortText(80).min(2),
  slug: z.string().regex(/^[a-z0-9-]+$/).max(60),
  kind: z.enum(['domain', 'service']),
  description: shortText(1000).default(''),
  colour: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  icon: z.string().max(40),
  order: z.number().int().default(0),
  sponsorOrganisationId: uuid.optional().nullable(),
});

export const tierSchema = z.object({
  key: z.string().regex(/^[a-z0-9_]+$/).max(40),
  name: shortText(80).min(2),
  description: shortText(500).default(''),
  eligibility: shortText(500).default(''),
  priceRwf: z.number().int().min(0),
  durationMonths: z.number().int().min(1).max(60),
  requiresVerification: z.boolean(),
  benefits: z.array(shortText(160)).default([]),
  entitlements: z.array(z.string()).default([]),
  active: z.boolean().default(true),
  selfCheckout: z.boolean().default(true),
  order: z.number().int().default(0),
  sessionsPerMonth: z.number().int().min(0).max(31).default(0),
});

// ---------------------------------------------------------------- site content (Phase 1)

/** Newsletter topics a visitor can choose. Labels live in the web locale files. */
export const NEWSLETTER_TOPICS = ['jobs', 'webinars', 'hackathons', 'courses'] as const;
export type NewsletterTopic = (typeof NEWSLETTER_TOPICS)[number];

export const newsletterSchema = z.object({
  email,
  topics: z.array(z.enum(NEWSLETTER_TOPICS)).min(1).max(NEWSLETTER_TOPICS.length),
  consent: z.literal(true),
  source: z.enum(['home', 'footer', 'listing']).default('home'),
  website: z.string().max(0).optional(), // honeypot: must stay empty
});

export const newsletterTokenSchema = z.object({ token: z.string().min(20).max(200) });

export const teamMemberSchema = z.object({
  name: shortText(120).min(2),
  role: shortText(160).min(2),
  bio: z.string().trim().max(600).default(''),
  order: z.coerce.number().int().min(0).max(999).default(0),
  published: z.boolean().default(false),
});

export const FAQ_PLACEMENTS = ['home', 'membership'] as const;
export const faqItemSchema = z.object({
  question: shortText(200).min(3),
  answer: z.string().trim().min(3).max(2000),
  placements: z.array(z.enum(FAQ_PLACEMENTS)).default([]),
  order: z.coerce.number().int().min(0).max(999).default(0),
  published: z.boolean().default(true),
});

// ---------------------------------------------------------------- Phase 2: alerts and sessions

/** Email alerts for new listings: fields are pillar ids, types are opportunity types. */
export const alertsSchema = z.object({
  alertsEnabled: z.boolean(),
  alertPillarIds: z.array(uuid).max(6).default([]),
  alertTypes: z.array(z.enum(OPPORTUNITY_TYPES)).max(OPPORTUNITY_TYPES.length).default([]),
});

/** One-to-one sessions included in Member and Professional (up to the tier's sessionsPerMonth). */
export const SESSION_KINDS = ['application_help', 'interview_practice', 'career_guidance'] as const;
export const SESSION_STATUSES = ['requested', 'scheduled', 'completed', 'cancelled', 'declined'] as const;
/** Statuses that use up one of the month's sessions. */
export const SESSION_COUNTED: readonly string[] = ['requested', 'scheduled', 'completed'];

export const sessionRequestSchema = z.object({
  kind: z.enum(SESSION_KINDS),
  topic: shortText(1000).min(10),
  preferredTimes: shortText(300).optional().nullable(),
});

export const sessionUpdateSchema = z
  .object({
    status: z.enum(SESSION_STATUSES),
    scheduledAt: z.string().datetime({ offset: true }).optional().nullable(),
    meetingUrl: z.string().trim().url().max(500).optional().nullable().or(z.literal('')),
    staffNote: shortText(1000).optional().nullable(),
    reason: shortText(500).optional().nullable(),
  })
  .refine((v) => v.status !== 'scheduled' || !!v.scheduledAt, { path: ['scheduledAt'], message: 'Choose a date and time.' })
  .refine((v) => !['declined', 'cancelled'].includes(v.status) || !!v.reason?.trim(), { path: ['reason'], message: 'Give a reason; the member sees it.' });

// Phase 3: success stories, published only with the member's recorded consent.
export const STORY_OUTCOMES = ['job', 'internship', 'scholarship', 'skills', 'network', 'business', 'other'] as const;
export const STORY_STATUSES = ['submitted', 'published', 'hidden', 'rejected', 'withdrawn'] as const;

/** A member sends their own story. The consent box must be ticked; it is recorded with the wording shown. */
export const storySubmitSchema = z.object({
  name: shortText(120).min(2),
  role: shortText(160).optional().nullable(),
  outcome: z.enum(STORY_OUTCOMES),
  quote: shortText(240).min(10),
  body: shortText(3000).default(''),
  pillarIds: z.array(uuid).max(3).default([]),
  useProfilePhoto: z.boolean().default(false),
  consent: z.literal(true, { errorMap: () => ({ message: 'Tick the box to agree, or we cannot publish your story.' }) }),
});

/** Staff add a story for which they hold the person's written consent, or edit and review one. */
export const storyStaffSchema = z.object({
  name: shortText(120).min(2),
  role: shortText(160).optional().nullable(),
  outcome: z.enum(STORY_OUTCOMES),
  quote: shortText(240).min(10),
  body: shortText(3000).default(''),
  pillarIds: z.array(uuid).max(3).default([]),
  featured: z.boolean().default(false),
  status: z.enum(['submitted', 'published', 'hidden', 'rejected']).default('submitted'),
  reviewNote: shortText(500).optional().nullable(),
});

export const storyStaffCreateSchema = storyStaffSchema.extend({
  consentConfirmed: z.literal(true, { errorMap: () => ({ message: 'Confirm that you hold the person’s written consent.' }) }),
  consentNote: shortText(500).min(10),
});

// Phase 4: courses, lessons, quizzes.
export const COURSE_LEVELS = ['beginner', 'intermediate', 'advanced'] as const;
/** When a course certificate is issued: on passing, on passing plus every optional lesson, or by staff by hand. */
export const CERTIFICATE_RULES = ['completion', 'completion_all', 'manual'] as const;
/** review: an instructor has sent the course to staff for publishing. */
export const COURSE_STATUSES = ['draft', 'review', 'published', 'retired'] as const;
/** Lessons stay small so they open quickly on a slow connection. */
export const LESSON_MAX_CHARS = 50_000;

export const courseSchema = z.object({
  title: shortText(200).min(3),
  summary: shortText(500).default(''),
  description: shortText(8000).default(''),
  pillarIds: z.array(uuid).max(3).default([]),
  level: z.enum(COURSE_LEVELS).default('beginner'),
  accessLevel: z.enum(['explorer', 'member']).default('explorer'),
  estimatedMinutes: z.number().int().min(5).max(6000).default(30),
  cpdMinutes: z.number().int().min(0).max(6000).default(0),
  passMark: z.number().int().min(50).max(100).default(70),
  status: z.enum(COURSE_STATUSES).default('draft'),
  // AGI Learn: what learners will be able to do, and who the course is for.
  outcomes: z.array(shortText(200).min(2)).max(12).default([]),
  audience: shortText(1000).default(''),
  certificateEnabled: z.boolean().default(true),
  certificateRule: z.enum(CERTIFICATE_RULES).default('completion'),
});

export const LESSON_KINDS = ['text', 'video', 'quiz', 'assignment'] as const;
export type LessonKind = (typeof LESSON_KINDS)[number];

export const moduleSchema = z.object({
  title: shortText(200).min(2),
  order: z.number().int().min(0).max(999).default(0),
});


export const RUBRIC_MAX_CRITERIA = 6;
/** One rubric criterion: what is assessed and the most points it can earn. */
export const rubricCriterionSchema = z.object({
  title: shortText(120).min(2),
  description: shortText(500).default(''),
  points: z.number().int().min(1).max(100),
});
export type RubricCriterion = z.infer<typeof rubricCriterionSchema>;

/** The most points an assignment can earn: the rubric's total when it has one, else its maximum, else 100. */
export function assignmentMaxPoints(l: { maxPoints?: number | null; rubric?: unknown }): number {
  const rubric = Array.isArray(l.rubric) ? (l.rubric as { points?: number }[]) : [];
  if (rubric.length) return rubric.reduce((sum, c) => sum + (Number(c.points) || 0), 0);
  return l.maxPoints ?? 100;
}

export const lessonSchema = z.object({
  title: shortText(200).min(2),
  order: z.number().int().min(0).max(999).default(0),
  body: z.string().max(LESSON_MAX_CHARS, { message: `Keep a lesson under ${LESSON_MAX_CHARS.toLocaleString('en-GB')} characters so it opens quickly on a slow connection. Split it into two lessons.` }).default(''),
  minutes: z.number().int().min(1).max(120).default(5),
  videoUrl: z.string().url().startsWith('https://').optional().nullable().or(z.literal('')),
  videoMb: z.number().int().min(1).max(2000).optional().nullable(),
  // AGI Learn
  moduleId: uuid.optional().nullable(),
  kind: z.enum(LESSON_KINDS).default('text'),
  required: z.boolean().default(true),
  /** A YouTube link or ID; only the ID is kept. */
  youtubeUrl: z
    .string()
    .trim()
    .max(300)
    .optional()
    .nullable()
    .refine((v) => !v || youtubeId(v) !== null, { message: 'Paste a YouTube link, for example https://www.youtube.com/watch?v=..., or leave it empty.' }),
  videoSummary: z.string().max(20_000).default(''),
  keyPoints: z.array(shortText(300).min(2)).max(12).default([]),
  // Quiz lessons (Phase 2). Empty pass mark: the course's; empty attempts: no limit; empty time limit: untimed.
  passMark: z.number().int().min(1).max(100).optional().nullable(),
  maxAttempts: z.number().int().min(1).max(20).optional().nullable(),
  timeLimitMinutes: z.number().int().min(1).max(240).optional().nullable(),
  // Assignment lessons (Phase 2).
  submissionTypes: z.array(z.enum(['file', 'link', 'text'])).max(3).default([]),
  dueAt: z.string().datetime({ offset: true }).optional().nullable().or(z.literal('')),
  /** Assignment marking: maximum points (empty: 100), an optional rubric that then sets the maximum, and resubmission. */
  maxPoints: z.number().int().min(1).max(1000).optional().nullable(),
  rubric: z.array(rubricCriterionSchema).max(RUBRIC_MAX_CRITERIA).default([]),
  allowResubmit: z.boolean().default(true),
});

export const SUBMISSION_TYPES = ['file', 'link', 'text'] as const;
export type SubmissionType = (typeof SUBMISSION_TYPES)[number];
/** replaced: a newer version was sent before this one was reviewed. */
export const SUBMISSION_STATUSES = ['draft', 'submitted', 'needs_changes', 'approved', 'replaced'] as const;
export type SubmissionStatus = (typeof SUBMISSION_STATUSES)[number];

/** Files a learner may send with an assignment, by extension. The server checks the content matches, not the name alone. */
export const ASSIGNMENT_FILE_TYPES: Record<string, { mime: string; label: string }> = {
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
export const ASSIGNMENT_MAX_BYTES = 20 * 1024 * 1024;
export const ASSIGNMENT_MAX_FILES = 5;
export const ASSIGNMENT_TEXT_MAX = 20_000;
/** The longest written answer to a short-answer question. */
export const SHORT_ANSWER_MAX = 1000;

/** The extension of a file name, lower case, or empty. */
export function fileExtension(name: string): string {
  const m = /\.([a-z0-9]{1,5})$/i.exec(name.trim());
  return m ? m[1].toLowerCase() : '';
}

/** One answer: the chosen option (counted from 0), or the text of a short answer. */
export const quizAnswerSchema = z.union([z.number().int().min(0).max(5), z.string().max(SHORT_ANSWER_MAX, { message: `Keep each written answer under ${SHORT_ANSWER_MAX} characters.` })]);

/** Answers saved so far in a quiz lesson: question ID to the answer. */
export const lessonQuizAnswersSchema = z.object({
  answers: z.record(uuid, quizAnswerSchema).refine((a) => Object.keys(a).length <= 100, 'Too many answers.'),
});

/** A written answer and a link, autosaved while the learner works. */
export const assignmentDraftSchema = z.object({
  text: z.string().max(ASSIGNMENT_TEXT_MAX, { message: `Keep the written answer under ${ASSIGNMENT_TEXT_MAX.toLocaleString('en-GB')} characters, or attach a file.` }).default(''),
  link: z.string().trim().url({ message: 'Paste a full link that starts with https://' }).startsWith('https://', { message: 'Paste a full link that starts with https://' }).max(500).optional().nullable().or(z.literal('')),
});

export const uploadStartSchema = z.object({
  name: shortText(200).min(1),
  size: z.number().int().min(1).max(ASSIGNMENT_MAX_BYTES, { message: 'The file is too large. The limit is 20 MB.' }),
});

export const uploadFinishSchema = z.object({
  key: z.string().min(10).max(200),
  token: z.string().min(10).max(200),
  name: shortText(200).min(1),
  size: z.number().int().min(1).max(ASSIGNMENT_MAX_BYTES),
});

/**
 * Staff review of a submitted version. Asking for changes needs a note the learner can act on. The grade is in points
 * (out of the assignment's maximum); with a rubric, the points for each criterion are sent and the grade is their sum.
 */
export const submissionReviewSchema = z
  .object({
    status: z.enum(['needs_changes', 'approved']),
    feedback: shortText(5000).default(''),
    grade: z.number().int().min(0).max(1000).optional().nullable(),
    rubricScores: z.array(z.number().int().min(0).max(100)).max(RUBRIC_MAX_CRITERIA).optional(),
  })
  .refine((r) => r.status === 'approved' || r.feedback.length >= 5, { path: ['feedback'], message: 'Say what needs to change, so the learner can fix it.' });

/** Course builder: the whole outline in its new order (modules, then each lesson with the module it now sits in). */
export const outlineOrderSchema = z.object({
  modules: z.array(uuid).max(200),
  lessons: z.array(z.object({ id: uuid, moduleId: uuid.nullable() })).max(500),
});

/** Course builder: the questions of one quiz (a quiz lesson, or the final quiz when lessonId is null) in their new order. */
export const questionOrderSchema = z.object({ lessonId: uuid.nullable(), ids: z.array(uuid).min(1).max(200) });

/** Staff issue a course certificate by hand. The reason is kept in the audit log. */
export const manualCertificateSchema = z.object({ userId: uuid, reason: shortText(500).min(3) });

export const LEARN_LENGTHS = ['short', 'medium', 'long'] as const;
/** Catalogue length filter in minutes: under 1 hour, 1 to 4 hours, over 4 hours. */
export function learnLength(minutes: number): (typeof LEARN_LENGTHS)[number] {
  return minutes < 60 ? 'short' : minutes <= 240 ? 'medium' : 'long';
}

export const learnCatalogueSchema = z.object({
  q: shortText(100).optional(),
  pillar: uuid.optional(),
  level: z.enum(COURSE_LEVELS).optional(),
  price: z.enum(['free', 'paid']).optional(),
  length: z.enum(LEARN_LENGTHS).optional(),
});

export const videoProgressSchema = z.object({
  position: z.number().min(0).max(86_400),
  duration: z.number().min(1).max(86_400),
});

/** choice: multiple choice; true_false: two fixed answers; short: a written answer. */
export const QUESTION_TYPES = ['choice', 'true_false', 'short'] as const;
export type QuestionType = (typeof QUESTION_TYPES)[number];

export const questionSchema = z
  .object({
    type: z.enum(QUESTION_TYPES).default('choice'),
    prompt: shortText(500).min(5),
    order: z.number().int().min(0).max(999).default(0),
    /** Multiple choice only; true or false questions always offer True and False. */
    options: z.array(shortText(300).min(1)).max(6).default([]),
    /** Counted from 1, as staff see the answers listed (true or false: 1 is True, 2 is False). */
    correctAnswer: z.number().int().min(1).max(6).default(1),
    /** Short answers: answers marked right automatically (case and extra spaces ignored). Empty: an instructor marks it. */
    acceptedAnswers: z.array(shortText(200).min(1)).max(10).default([]),
    explanation: shortText(1000).default(''),
    /** The quiz lesson the question belongs to; empty for the course's final quiz. */
    lessonId: uuid.optional().nullable().or(z.literal('')),
  })
  .superRefine((q, ctx) => {
    if (q.type === 'choice') {
      if (q.options.length < 2) ctx.addIssue({ code: 'custom', path: ['options'], message: 'Give at least two answers to choose from.' });
      else if (q.correctAnswer > q.options.length) ctx.addIssue({ code: 'custom', path: ['correctAnswer'], message: 'The right answer must be one of the answers listed (1 for the first line, 2 for the second, and so on).' });
    }
    if (q.type === 'true_false' && q.correctAnswer > 2) ctx.addIssue({ code: 'custom', path: ['correctAnswer'], message: 'Choose True or False as the right answer.' });
    // The final quiz is always marked straight away, so its short answers need at least one accepted answer.
    if (q.type === 'short' && !q.lessonId && !q.acceptedAnswers.length) {
      ctx.addIssue({ code: 'custom', path: ['acceptedAnswers'], message: 'The final quiz is marked straight away, so add at least one accepted answer.' });
    }
  });

/** The final quiz: one answer per question, in order (an option counted from 0, or the text of a short answer). */
export const quizAnswersSchema = z.object({ answers: z.array(quizAnswerSchema).min(1).max(100) });

/** Instructor marks for the short answers of a quiz attempt that wait for marking (true is right), with optional feedback. */
export const quizMarkingSchema = z.object({
  marks: z.record(uuid, z.boolean()).refine((m) => Object.keys(m).length <= 100, 'Too many marks.'),
  feedback: shortText(5000).default(''),
});
