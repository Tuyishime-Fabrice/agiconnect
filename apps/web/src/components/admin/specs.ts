import { t } from '@/i18n';
import type { FieldSpec } from './kit';

const f = t.admin.f;
const opts = (o: Record<string, string>) => Object.entries(o).map(([value, label]) => ({ value, label }));
const statusOpts = (keys: string[]) => keys.map((k) => ({ value: k, label: t.labels.contentStatus[k] ?? k }));
type P = { id: string; name: string }[];

export const eventFields = (pillars: P): FieldSpec[] => [
  { name: 'title', label: f.title, required: true },
  { name: 'type', label: f.type, type: 'select', options: opts(t.labels.eventType) },
  { name: 'startsAt', label: f.startsAt, type: 'datetime', required: true },
  { name: 'endsAt', label: f.endsAt, type: 'datetime', required: true },
  { name: 'venue', label: f.venue, nullable: true },
  { name: 'videoUrl', label: f.videoUrl, type: 'url', nullable: true },
  { name: 'capacity', label: f.capacity, type: 'number', nullable: true },
  { name: 'priceRwf', label: f.price, type: 'number' },
  { name: 'cpdMinutes', label: f.cpd, type: 'number' },
  { name: 'audience', label: f.audience, type: 'select', options: opts(t.admin.misc.audience) },
  { name: 'language', label: t.benefits.admin.language, required: true },
  { name: 'status', label: f.status, type: 'select', options: statusOpts(['draft', 'published']) },
  { name: 'summary', label: f.summary, nullable: true },
  { name: 'pillarIds', label: f.pillars, type: 'multi', options: pillars.map((p) => ({ value: p.id, label: p.name })) },
  { name: 'description', label: f.description, type: 'textarea' },
  // Hackathons only: ignored for other event types.
  { name: 'teamSizeMax', label: t.community.admin.teamSizeMax, type: 'number', nullable: true, hint: t.community.admin.hackathonOnly },
  { name: 'submissionClosesAt', label: t.community.admin.submissionClosesAt, type: 'datetime', nullable: true, hint: t.community.admin.submissionHint },
  { name: 'prizes', label: t.community.admin.prizes, type: 'textarea', nullable: true, hint: t.community.admin.prizesHint },
  { name: 'rules', label: t.community.admin.rules, type: 'textarea', nullable: true, hint: t.community.admin.hackathonOnly },
  { name: 'results', label: t.community.admin.results, type: 'textarea', nullable: true, hint: t.community.admin.resultsHint },
];

export const circleFields = (pillars: P): FieldSpec[] => [
  { name: 'title', label: f.title, required: true },
  { name: 'topic', label: f.topic, required: true },
  { name: 'pillarId', label: f.pillar, type: 'select', options: pillars.map((p) => ({ value: p.id, label: p.name })) },
  { name: 'capacity', label: f.capacity, type: 'number', required: true, hint: '8 to 15' },
  { name: 'joinMode', label: f.joinMode, type: 'select', options: opts(t.admin.misc.joinMode) },
  { name: 'status', label: f.status, type: 'select', options: statusOpts(['draft', 'open', 'running', 'closed']) },
  { name: 'startsOn', label: f.startsOn, type: 'date', required: true },
  { name: 'endsOn', label: f.endsOn, type: 'date', required: true },
  { name: 'schedule', label: f.schedule },
  { name: 'cpdMinutesPerSession', label: f.cpdPerSession, type: 'number' },
  { name: 'whatsappLink', label: f.whatsappLink, type: 'url', nullable: true },
  { name: 'leadUserId', label: t.admin.misc.leadId, nullable: true },
  { name: 'description', label: f.description, type: 'textarea' },
];

export const resourceFields = (pillars: P): FieldSpec[] => [
  { name: 'title', label: f.title, required: true },
  { name: 'type', label: f.type, type: 'select', options: opts(t.labels.resourceType) },
  { name: 'accessLevel', label: f.access, type: 'select', options: opts(t.admin.misc.access) },
  { name: 'status', label: f.status, type: 'select', options: statusOpts(['draft', 'published']) },
  { name: 'licence', label: f.licence, required: true },
  { name: 'url', label: f.url, type: 'url', nullable: true },
  { name: 'publishedOn', label: f.publishedOn, type: 'date' },
  { name: 'authors', label: f.authors, type: 'list' },
  { name: 'tags', label: f.tags, type: 'list' },
  { name: 'pillarIds', label: f.pillars, type: 'multi', options: pillars.map((p) => ({ value: p.id, label: p.name })) },
  { name: 'summary', label: f.summary, type: 'textarea' },
];

export const orgFields: FieldSpec[] = [
  { name: 'name', label: f.name, required: true },
  { name: 'status', label: f.status, type: 'select', options: statusOpts(['prospect', 'active', 'renewal', 'ended']) },
  { name: 'website', label: f.website, type: 'url', nullable: true },
  { name: 'country', label: f.country, nullable: true },
  { name: 'agreementStart', label: f.agreementStart, type: 'date' },
  { name: 'agreementEnd', label: f.agreementEnd, type: 'date' },
  { name: 'valueCashRwf', label: f.valueCash, type: 'number', nullable: true },
  { name: 'valueInKind', label: f.valueInKind, nullable: true },
  { name: 'seatLimit', label: f.seatLimit, type: 'number', nullable: true },
  { name: 'seatTierKey', label: f.seatTier, nullable: true },
  { name: 'confirmedDomains', label: f.domains, type: 'list' },
  { name: 'logoPermission', label: f.logoPermission, type: 'checkbox' },
  { name: 'types', label: f.types, type: 'multi', options: opts(t.admin.misc.orgType) },
  { name: 'notes', label: f.notes, type: 'textarea', nullable: true },
];

export const contactFields: FieldSpec[] = [
  { name: 'name', label: f.name, required: true },
  { name: 'title', label: f.title, nullable: true },
  { name: 'email', label: f.email, type: 'email', nullable: true },
  { name: 'phone', label: f.phone, nullable: true },
  { name: 'tags', label: f.tags, type: 'list' },
  { name: 'consentToPublish', label: f.consentToPublish, type: 'checkbox' },
  { name: 'bio', label: f.bio, type: 'textarea', nullable: true },
];

export const tierFields: FieldSpec[] = [
  { name: 'key', label: f.key, required: true },
  { name: 'name', label: f.name, required: true },
  { name: 'priceRwf', label: f.price, type: 'number', required: true },
  { name: 'durationMonths', label: f.duration, type: 'number', required: true },
  { name: 'order', label: f.order, type: 'number' },
  { name: 'eligibility', label: f.eligibility },
  { name: 'requiresVerification', label: f.requiresVerification, type: 'checkbox' },
  { name: 'selfCheckout', label: f.selfCheckout, type: 'checkbox' },
  { name: 'active', label: f.active, type: 'checkbox' },
  { name: 'sessionsPerMonth', label: t.benefits.admin.sessionsPerMonth, type: 'number', hint: '0 to 31' },
  { name: 'entitlements', label: f.entitlements, type: 'list' },
  { name: 'description', label: f.description, type: 'textarea' },
  { name: 'benefits', label: f.benefits, type: 'lines' },
];

export const waiverFields = (tiers: { key: string; name: string }[]): FieldSpec[] => [
  { name: 'code', label: t.admin.payments.code, required: true },
  { name: 'kind', label: t.admin.payments.kind, type: 'select', options: [{ value: 'percent', label: t.admin.payments.percentOff }, { value: 'fixed', label: t.admin.payments.fixedOff }] },
  { name: 'value', label: t.admin.payments.value, type: 'number', required: true },
  { name: 'maxUses', label: t.admin.payments.maxUses, type: 'number', nullable: true },
  { name: 'validFrom', label: t.admin.f.startsAt, type: 'datetime' },
  { name: 'validTo', label: t.admin.payments.validTo, type: 'datetime' },
  { name: 'active', label: f.active, type: 'checkbox' },
  { name: 'tierKeys', label: t.admin.members.tier, type: 'multi', options: tiers.map((x) => ({ value: x.key, label: x.name })) },
];

export const pageFields: FieldSpec[] = [
  { name: 'title', label: f.title, required: true },
  { name: 'slug', label: f.slug, required: true },
  { name: 'status', label: f.status, type: 'select', options: statusOpts(['draft', 'published']) },
  { name: 'publishAt', label: f.publishAt, type: 'datetime' },
  { name: 'seoDescription', label: t.admin.misc.searchDescription, nullable: true },
  { name: 'body', label: f.body, type: 'textarea', hint: t.admin.content.bodyHint },
];

export const newsFields = (pillars: P): FieldSpec[] => [
  ...pageFields.slice(0, 5),
  { name: 'authorName', label: f.author, nullable: true },
  { name: 'summary', label: f.summary, type: 'textarea' },
  { name: 'pillarIds', label: f.pillars, type: 'multi', options: pillars.map((p) => ({ value: p.id, label: p.name })) },
  pageFields[5],
];

export const pillarFields: FieldSpec[] = [
  { name: 'name', label: t.admin.pillars.name, required: true },
  { name: 'slug', label: t.admin.pillars.slug, required: true },
  { name: 'kind', label: t.admin.pillars.kind, type: 'select', options: opts(t.admin.misc.pillarKind) },
  { name: 'colour', label: t.admin.pillars.colour, type: 'colour' },
  { name: 'icon', label: t.admin.pillars.icon },
  { name: 'order', label: t.admin.pillars.order, type: 'number' },
  { name: 'description', label: f.description, type: 'textarea' },
];

export const teamFields: FieldSpec[] = [
  { name: 'name', label: t.admin.team.name, required: true },
  { name: 'role', label: t.admin.team.role, required: true },
  { name: 'bio', label: t.admin.team.bio, type: 'textarea' },
  { name: 'order', label: t.admin.team.order, type: 'number' },
  { name: 'published', label: t.admin.team.published, type: 'checkbox' },
];

export const faqFields: FieldSpec[] = [
  { name: 'question', label: t.admin.faq.question, required: true },
  { name: 'answer', label: t.admin.faq.answer, type: 'textarea', required: true },
  { name: 'placements', label: t.admin.faq.placements, type: 'multi', options: opts(t.admin.faq.places) },
  { name: 'order', label: t.admin.faq.order, type: 'number' },
  { name: 'published', label: t.admin.faq.published, type: 'checkbox' },
];

const ca = t.community.admin;

/** Member stories. The consent fields are needed only when staff add a story themselves; they are ignored on edit. */
export const storyFields = (pillars: P, creating: boolean): FieldSpec[] => [
  { name: 'name', label: ca.name, required: true },
  { name: 'role', label: ca.role, nullable: true },
  { name: 'outcome', label: ca.outcome, type: 'select', options: opts(t.community.stories.outcomes) },
  { name: 'quote', label: ca.quote, type: 'textarea', required: true },
  { name: 'body', label: ca.body, type: 'textarea' },
  { name: 'pillarIds', label: ca.pillars, type: 'multi', options: pillars.map((p) => ({ value: p.id, label: p.name })) },
  { name: 'status', label: ca.status, type: 'select', options: ['submitted', 'published', 'hidden', 'rejected'].map((k) => ({ value: k, label: ca.statuses[k] })) },
  { name: 'featured', label: ca.featured, type: 'checkbox' },
  { name: 'reviewNote', label: ca.reviewNote, type: 'textarea', nullable: true, hint: ca.reviewNoteHint },
  ...(creating
    ? ([
        { name: 'consentConfirmed', label: ca.consentConfirmed, type: 'checkbox', required: true },
        { name: 'consentNote', label: ca.consentNote, type: 'textarea', required: true, hint: ca.consentNoteHint },
      ] as FieldSpec[])
    : []),
];

const c = t.learn.admin.f;

export const courseFields = (pillars: P): FieldSpec[] => [
  { name: 'title', label: f.title, required: true },
  { name: 'status', label: f.status, type: 'select', options: opts(c.statuses) },
  { name: 'level', label: c.level, type: 'select', options: opts(t.learn.courses.levels) },
  { name: 'accessLevel', label: c.access, type: 'select', options: opts(c.accessOpts) },
  { name: 'estimatedMinutes', label: c.estimatedMinutes, type: 'number' },
  { name: 'cpdMinutes', label: c.cpdMinutes, type: 'number' },
  { name: 'passMark', label: c.passMark, type: 'number', hint: c.passMarkHint },
  { name: 'pillarIds', label: f.pillars, type: 'multi', options: pillars.map((p) => ({ value: p.id, label: p.name })) },
  { name: 'summary', label: c.summary, type: 'textarea' },
  { name: 'description', label: c.description, type: 'textarea', hint: c.descriptionHint },
  { name: 'outcomes', label: c.outcomes, type: 'lines', hint: c.outcomesHint },
  { name: 'audience', label: c.audience, type: 'textarea' },
  { name: 'certificateEnabled', label: c.certificateEnabled, type: 'checkbox' },
];

export const moduleFields: FieldSpec[] = [
  { name: 'title', label: f.title, required: true },
  { name: 'order', label: c.order, type: 'number', hint: c.orderHint },
];

export const lessonFields = (modules: { id: string; title: string }[]): FieldSpec[] => [
  { name: 'title', label: f.title, required: true },
  { name: 'moduleId', label: c.module, type: 'select', options: modules.map((m) => ({ value: m.id, label: m.title })) },
  { name: 'kind', label: c.kind, type: 'select', options: opts(c.kinds) },
  { name: 'order', label: c.order, type: 'number', hint: c.orderHint },
  { name: 'minutes', label: c.minutes, type: 'number' },
  { name: 'required', label: c.required, type: 'checkbox', hint: c.requiredHint },
  { name: 'youtubeUrl', label: c.youtubeUrl, nullable: true, hint: c.youtubeUrlHint },
  { name: 'videoSummary', label: c.videoSummary, type: 'textarea', hint: c.videoSummaryHint },
  { name: 'keyPoints', label: c.keyPoints, type: 'lines', hint: c.keyPointsHint },
  { name: 'videoUrl', label: c.videoUrl, type: 'url', nullable: true, hint: c.videoUrlHint },
  { name: 'videoMb', label: c.videoMb, type: 'number', nullable: true },
  { name: 'body', label: c.body, type: 'textarea', hint: c.bodyHint },
];

export const questionFields: FieldSpec[] = [
  { name: 'prompt', label: c.prompt, required: true },
  { name: 'order', label: c.order, type: 'number', hint: c.orderHint },
  { name: 'options', label: c.options, type: 'lines', hint: c.optionsHint },
  { name: 'correctAnswer', label: c.correctAnswer, type: 'number', required: true, hint: c.correctAnswerHint },
  { name: 'explanation', label: c.explanation, type: 'textarea', hint: c.explanationHint },
];
