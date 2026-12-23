import { z } from 'zod';
export declare const passwordSchema: z.ZodString;
export declare const registerSchema: z.ZodObject<{
    email: z.ZodString;
    password: z.ZodString;
    firstName: z.ZodString;
    lastName: z.ZodString;
    acceptTerms: z.ZodLiteral<true>;
}, "strip", z.ZodTypeAny, {
    email: string;
    firstName: string;
    lastName: string;
    password: string;
    acceptTerms: true;
}, {
    email: string;
    firstName: string;
    lastName: string;
    password: string;
    acceptTerms: true;
}>;
export type RegisterInput = z.infer<typeof registerSchema>;
export declare const loginSchema: z.ZodObject<{
    email: z.ZodString;
    password: z.ZodString;
    totp: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    email: string;
    password: string;
    totp?: string | undefined;
}, {
    email: string;
    password: string;
    totp?: string | undefined;
}>;
export declare const passwordResetRequestSchema: z.ZodObject<{
    email: z.ZodString;
}, "strip", z.ZodTypeAny, {
    email: string;
}, {
    email: string;
}>;
export declare const passwordResetSchema: z.ZodObject<{
    token: z.ZodString;
    password: z.ZodString;
}, "strip", z.ZodTypeAny, {
    password: string;
    token: string;
}, {
    password: string;
    token: string;
}>;
export declare const verifyEmailSchema: z.ZodObject<{
    token: z.ZodString;
}, "strip", z.ZodTypeAny, {
    token: string;
}, {
    token: string;
}>;
export declare const otpSendSchema: z.ZodObject<{
    phone: z.ZodString;
}, "strip", z.ZodTypeAny, {
    phone: string;
}, {
    phone: string;
}>;
export declare const otpVerifySchema: z.ZodObject<{
    phone: z.ZodString;
    code: z.ZodString;
}, "strip", z.ZodTypeAny, {
    code: string;
    phone: string;
}, {
    code: string;
    phone: string;
}>;
export declare const totpEnableSchema: z.ZodObject<{
    code: z.ZodString;
}, "strip", z.ZodTypeAny, {
    code: string;
}, {
    code: string;
}>;
export declare const onboardingSchema: z.ZodObject<{
    pillarIds: z.ZodArray<z.ZodString, "many">;
    goals: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    careerStage: z.ZodOptional<z.ZodEnum<["student", "graduate", "early_career", "professional", "senior"]>>;
    skills: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    country: z.ZodOptional<z.ZodString>;
    city: z.ZodOptional<z.ZodString>;
    openToIntros: z.ZodDefault<z.ZodBoolean>;
    introTopics: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    whatsappOptIn: z.ZodDefault<z.ZodBoolean>;
    whatsappPhone: z.ZodOptional<z.ZodString>;
    directoryVisible: z.ZodDefault<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    pillarIds: string[];
    skills: string[];
    goals: string[];
    openToIntros: boolean;
    introTopics: string[];
    whatsappOptIn: boolean;
    directoryVisible: boolean;
    country?: string | undefined;
    city?: string | undefined;
    careerStage?: "professional" | "student" | "graduate" | "early_career" | "senior" | undefined;
    whatsappPhone?: string | undefined;
}, {
    pillarIds: string[];
    country?: string | undefined;
    city?: string | undefined;
    skills?: string[] | undefined;
    goals?: string[] | undefined;
    careerStage?: "professional" | "student" | "graduate" | "early_career" | "senior" | undefined;
    openToIntros?: boolean | undefined;
    introTopics?: string[] | undefined;
    whatsappOptIn?: boolean | undefined;
    whatsappPhone?: string | undefined;
    directoryVisible?: boolean | undefined;
}>;
export type OnboardingInput = z.infer<typeof onboardingSchema>;
export declare const profileSchema: z.ZodObject<{
    firstName: z.ZodString;
    lastName: z.ZodString;
    headline: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    organisation: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    jobTitle: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    country: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    city: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    bio: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    skills: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    goals: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    pillarIds: z.ZodArray<z.ZodString, "many">;
    education: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    linkedinUrl: z.ZodUnion<[z.ZodNullable<z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>>, z.ZodLiteral<"">]>;
    languages: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    careerStage: z.ZodNullable<z.ZodOptional<z.ZodEnum<["student", "graduate", "early_career", "professional", "senior"]>>>;
    graduationYear: z.ZodNullable<z.ZodOptional<z.ZodNumber>>;
}, "strip", z.ZodTypeAny, {
    firstName: string;
    lastName: string;
    pillarIds: string[];
    skills: string[];
    goals: string[];
    languages: string[];
    organisation?: string | null | undefined;
    headline?: string | null | undefined;
    jobTitle?: string | null | undefined;
    country?: string | null | undefined;
    city?: string | null | undefined;
    education?: string | null | undefined;
    linkedinUrl?: string | null | undefined;
    bio?: string | null | undefined;
    careerStage?: "professional" | "student" | "graduate" | "early_career" | "senior" | null | undefined;
    graduationYear?: number | null | undefined;
}, {
    firstName: string;
    lastName: string;
    pillarIds: string[];
    organisation?: string | null | undefined;
    headline?: string | null | undefined;
    jobTitle?: string | null | undefined;
    country?: string | null | undefined;
    city?: string | null | undefined;
    skills?: string[] | undefined;
    goals?: string[] | undefined;
    education?: string | null | undefined;
    linkedinUrl?: string | null | undefined;
    bio?: string | null | undefined;
    languages?: string[] | undefined;
    careerStage?: "professional" | "student" | "graduate" | "early_career" | "senior" | null | undefined;
    graduationYear?: number | null | undefined;
}>;
export declare const privacySchema: z.ZodObject<{
    directoryVisible: z.ZodBoolean;
    showOrganisation: z.ZodDefault<z.ZodBoolean>;
    openToIntros: z.ZodBoolean;
    introTopics: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    introContact: z.ZodDefault<z.ZodEnum<["email", "linkedin", "phone"]>>;
    personalisation: z.ZodDefault<z.ZodBoolean>;
    lowDataMode: z.ZodOptional<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    openToIntros: boolean;
    introTopics: string[];
    directoryVisible: boolean;
    showOrganisation: boolean;
    introContact: "email" | "phone" | "linkedin";
    personalisation: boolean;
    lowDataMode?: boolean | undefined;
}, {
    openToIntros: boolean;
    directoryVisible: boolean;
    introTopics?: string[] | undefined;
    showOrganisation?: boolean | undefined;
    introContact?: "email" | "phone" | "linkedin" | undefined;
    personalisation?: boolean | undefined;
    lowDataMode?: boolean | undefined;
}>;
export declare const preferencesSchema: z.ZodObject<{
    items: z.ZodArray<z.ZodObject<{
        category: z.ZodEnum<["account", "payments", "membership", "events", "event_reminders", "opportunities", "opportunity_reminders", "introductions", "circles", "digest", "announcements"]>;
        channel: z.ZodEnum<["in_app", "email", "sms", "whatsapp"]>;
        enabled: z.ZodBoolean;
    }, "strip", z.ZodTypeAny, {
        category: "account" | "payments" | "membership" | "events" | "event_reminders" | "opportunities" | "opportunity_reminders" | "introductions" | "circles" | "digest" | "announcements";
        channel: "in_app" | "email" | "sms" | "whatsapp";
        enabled: boolean;
    }, {
        category: "account" | "payments" | "membership" | "events" | "event_reminders" | "opportunities" | "opportunity_reminders" | "introductions" | "circles" | "digest" | "announcements";
        channel: "in_app" | "email" | "sms" | "whatsapp";
        enabled: boolean;
    }>, "many">;
}, "strip", z.ZodTypeAny, {
    items: {
        category: "account" | "payments" | "membership" | "events" | "event_reminders" | "opportunities" | "opportunity_reminders" | "introductions" | "circles" | "digest" | "announcements";
        channel: "in_app" | "email" | "sms" | "whatsapp";
        enabled: boolean;
    }[];
}, {
    items: {
        category: "account" | "payments" | "membership" | "events" | "event_reminders" | "opportunities" | "opportunity_reminders" | "introductions" | "circles" | "digest" | "announcements";
        channel: "in_app" | "email" | "sms" | "whatsapp";
        enabled: boolean;
    }[];
}>;
export declare const checkoutSchema: z.ZodObject<{
    tierKey: z.ZodString;
    method: z.ZodEnum<["mtn_momo", "airtel_money", "card"]>;
    phone: z.ZodOptional<z.ZodString>;
    waiverCode: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    tierKey: string;
    method: "mtn_momo" | "airtel_money" | "card";
    phone?: string | undefined;
    waiverCode?: string | undefined;
}, {
    tierKey: string;
    method: "mtn_momo" | "airtel_money" | "card";
    phone?: string | undefined;
    waiverCode?: string | undefined;
}>;
export declare const opportunitySubmitSchema: z.ZodObject<{
    title: z.ZodString;
    organisationName: z.ZodString;
    type: z.ZodEnum<["job", "internship", "scholarship", "fellowship", "grant", "competition", "consulting", "freelance", "certification"]>;
    pillarIds: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    level: z.ZodDefault<z.ZodEnum<["student", "entry", "mid", "senior", "any"]>>;
    locationText: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    remote: z.ZodDefault<z.ZodBoolean>;
    hybrid: z.ZodDefault<z.ZodBoolean>;
    country: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    /** Countries whose residents can apply; empty when the listing does not say. */
    eligibleCountries: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    salaryText: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    eligibility: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    deadline: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    rolling: z.ZodDefault<z.ZodBoolean>;
    officialUrl: z.ZodString;
    description: z.ZodString;
    contact: z.ZodNullable<z.ZodOptional<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    hybrid: boolean;
    pillarIds: string[];
    type: "job" | "internship" | "scholarship" | "fellowship" | "grant" | "competition" | "consulting" | "freelance" | "certification";
    title: string;
    organisationName: string;
    level: "student" | "senior" | "entry" | "mid" | "any";
    remote: boolean;
    eligibleCountries: string[];
    rolling: boolean;
    officialUrl: string;
    description: string;
    country?: string | null | undefined;
    locationText?: string | null | undefined;
    salaryText?: string | null | undefined;
    eligibility?: string | null | undefined;
    deadline?: string | null | undefined;
    contact?: string | null | undefined;
}, {
    type: "job" | "internship" | "scholarship" | "fellowship" | "grant" | "competition" | "consulting" | "freelance" | "certification";
    title: string;
    organisationName: string;
    officialUrl: string;
    description: string;
    hybrid?: boolean | undefined;
    country?: string | null | undefined;
    pillarIds?: string[] | undefined;
    level?: "student" | "senior" | "entry" | "mid" | "any" | undefined;
    locationText?: string | null | undefined;
    remote?: boolean | undefined;
    eligibleCountries?: string[] | undefined;
    salaryText?: string | null | undefined;
    eligibility?: string | null | undefined;
    deadline?: string | null | undefined;
    rolling?: boolean | undefined;
    contact?: string | null | undefined;
}>;
export type OpportunitySubmitInput = z.infer<typeof opportunitySubmitSchema>;
/** "paid" or "unpaid" is set by staff only, once confirmed with the organisation; members cannot set it. */
export declare const OPPORTUNITY_PAY: readonly ["paid", "unpaid", "unknown"];
export declare const opportunityEditSchema: z.ZodObject<{
    title: z.ZodString;
    organisationName: z.ZodString;
    type: z.ZodEnum<["job", "internship", "scholarship", "fellowship", "grant", "competition", "consulting", "freelance", "certification"]>;
    pillarIds: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    level: z.ZodDefault<z.ZodEnum<["student", "entry", "mid", "senior", "any"]>>;
    locationText: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    remote: z.ZodDefault<z.ZodBoolean>;
    hybrid: z.ZodDefault<z.ZodBoolean>;
    country: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    /** Countries whose residents can apply; empty when the listing does not say. */
    eligibleCountries: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    salaryText: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    eligibility: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    deadline: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    rolling: z.ZodDefault<z.ZodBoolean>;
    officialUrl: z.ZodString;
    description: z.ZodString;
    contact: z.ZodNullable<z.ZodOptional<z.ZodString>>;
} & {
    pay: z.ZodDefault<z.ZodEnum<["paid", "unpaid", "unknown"]>>;
}, "strip", z.ZodTypeAny, {
    hybrid: boolean;
    pillarIds: string[];
    type: "job" | "internship" | "scholarship" | "fellowship" | "grant" | "competition" | "consulting" | "freelance" | "certification";
    title: string;
    organisationName: string;
    level: "student" | "senior" | "entry" | "mid" | "any";
    remote: boolean;
    eligibleCountries: string[];
    rolling: boolean;
    officialUrl: string;
    description: string;
    pay: "unknown" | "paid" | "unpaid";
    country?: string | null | undefined;
    locationText?: string | null | undefined;
    salaryText?: string | null | undefined;
    eligibility?: string | null | undefined;
    deadline?: string | null | undefined;
    contact?: string | null | undefined;
}, {
    type: "job" | "internship" | "scholarship" | "fellowship" | "grant" | "competition" | "consulting" | "freelance" | "certification";
    title: string;
    organisationName: string;
    officialUrl: string;
    description: string;
    hybrid?: boolean | undefined;
    country?: string | null | undefined;
    pillarIds?: string[] | undefined;
    level?: "student" | "senior" | "entry" | "mid" | "any" | undefined;
    locationText?: string | null | undefined;
    remote?: boolean | undefined;
    eligibleCountries?: string[] | undefined;
    salaryText?: string | null | undefined;
    eligibility?: string | null | undefined;
    deadline?: string | null | undefined;
    rolling?: boolean | undefined;
    contact?: string | null | undefined;
    pay?: "unknown" | "paid" | "unpaid" | undefined;
}>;
export declare const outcomeSchema: z.ZodObject<{
    outcome: z.ZodEnum<["applied", "shortlisted", "won", "not_selected"]>;
}, "strip", z.ZodTypeAny, {
    outcome: "applied" | "shortlisted" | "won" | "not_selected";
}, {
    outcome: "applied" | "shortlisted" | "won" | "not_selected";
}>;
export declare const reportSchema: z.ZodObject<{
    reason: z.ZodString;
    details: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    reason: string;
    details?: string | undefined;
}, {
    reason: string;
    details?: string | undefined;
}>;
export declare const eventSchema: z.ZodObject<{
    title: z.ZodString;
    summary: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    description: z.ZodDefault<z.ZodString>;
    type: z.ZodEnum<["webinar", "physical", "hybrid", "roundtable", "circle_meeting", "hackathon"]>;
    pillarIds: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    startsAt: z.ZodString;
    endsAt: z.ZodString;
    timeZone: z.ZodDefault<z.ZodString>;
    venue: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    videoUrl: z.ZodUnion<[z.ZodNullable<z.ZodOptional<z.ZodString>>, z.ZodLiteral<"">]>;
    linkRevealMinutes: z.ZodDefault<z.ZodNumber>;
    capacity: z.ZodNullable<z.ZodOptional<z.ZodNumber>>;
    audience: z.ZodDefault<z.ZodEnum<["public", "members", "tiers", "invitation"]>>;
    audienceTierKeys: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    priceRwf: z.ZodDefault<z.ZodNumber>;
    cpdMinutes: z.ZodDefault<z.ZodNumber>;
    language: z.ZodDefault<z.ZodString>;
    prizes: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    rules: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    teamSizeMax: z.ZodNullable<z.ZodOptional<z.ZodNumber>>;
    submissionClosesAt: z.ZodUnion<[z.ZodNullable<z.ZodOptional<z.ZodString>>, z.ZodLiteral<"">]>;
    results: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    sponsorOrganisationId: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    circleId: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    status: z.ZodDefault<z.ZodEnum<["draft", "published", "cancelled", "completed"]>>;
}, "strip", z.ZodTypeAny, {
    pillarIds: string[];
    status: "draft" | "published" | "cancelled" | "completed";
    type: "webinar" | "physical" | "hybrid" | "roundtable" | "circle_meeting" | "hackathon";
    title: string;
    description: string;
    startsAt: string;
    endsAt: string;
    timeZone: string;
    linkRevealMinutes: number;
    audience: "public" | "members" | "tiers" | "invitation";
    audienceTierKeys: string[];
    priceRwf: number;
    cpdMinutes: number;
    language: string;
    summary?: string | null | undefined;
    venue?: string | null | undefined;
    videoUrl?: string | null | undefined;
    capacity?: number | null | undefined;
    prizes?: string | null | undefined;
    rules?: string | null | undefined;
    teamSizeMax?: number | null | undefined;
    submissionClosesAt?: string | null | undefined;
    results?: string | null | undefined;
    sponsorOrganisationId?: string | null | undefined;
    circleId?: string | null | undefined;
}, {
    type: "webinar" | "physical" | "hybrid" | "roundtable" | "circle_meeting" | "hackathon";
    title: string;
    startsAt: string;
    endsAt: string;
    pillarIds?: string[] | undefined;
    status?: "draft" | "published" | "cancelled" | "completed" | undefined;
    description?: string | undefined;
    summary?: string | null | undefined;
    timeZone?: string | undefined;
    venue?: string | null | undefined;
    videoUrl?: string | null | undefined;
    linkRevealMinutes?: number | undefined;
    capacity?: number | null | undefined;
    audience?: "public" | "members" | "tiers" | "invitation" | undefined;
    audienceTierKeys?: string[] | undefined;
    priceRwf?: number | undefined;
    cpdMinutes?: number | undefined;
    language?: string | undefined;
    prizes?: string | null | undefined;
    rules?: string | null | undefined;
    teamSizeMax?: number | null | undefined;
    submissionClosesAt?: string | null | undefined;
    results?: string | null | undefined;
    sponsorOrganisationId?: string | null | undefined;
    circleId?: string | null | undefined;
}>;
/** A hackathon participant's project: a public link (repository, slides or video) and a short note. */
export declare const hackathonSubmissionSchema: z.ZodObject<{
    teamName: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    projectUrl: z.ZodEffects<z.ZodString, string, string>;
    projectNote: z.ZodNullable<z.ZodOptional<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    projectUrl: string;
    teamName?: string | null | undefined;
    projectNote?: string | null | undefined;
}, {
    projectUrl: string;
    teamName?: string | null | undefined;
    projectNote?: string | null | undefined;
}>;
export declare const feedbackSchema: z.ZodObject<{
    rating: z.ZodNumber;
    text: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    rating: number;
    text?: string | undefined;
}, {
    rating: number;
    text?: string | undefined;
}>;
export declare const resourceSchema: z.ZodObject<{
    title: z.ZodString;
    type: z.ZodEnum<["recording", "slide_deck", "article", "knowledge_brief", "report", "dataset_link", "template", "external_course"]>;
    summary: z.ZodDefault<z.ZodString>;
    authors: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    pillarIds: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    tags: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    accessLevel: z.ZodDefault<z.ZodEnum<["public", "explorer", "member"]>>;
    licence: z.ZodString;
    url: z.ZodUnion<[z.ZodNullable<z.ZodOptional<z.ZodString>>, z.ZodLiteral<"">]>;
    publishedOn: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    status: z.ZodDefault<z.ZodEnum<["draft", "published"]>>;
}, "strip", z.ZodTypeAny, {
    pillarIds: string[];
    status: "draft" | "published";
    type: "recording" | "slide_deck" | "article" | "knowledge_brief" | "report" | "dataset_link" | "template" | "external_course";
    title: string;
    summary: string;
    authors: string[];
    tags: string[];
    accessLevel: "explorer" | "member" | "public";
    licence: string;
    url?: string | null | undefined;
    publishedOn?: string | null | undefined;
}, {
    type: "recording" | "slide_deck" | "article" | "knowledge_brief" | "report" | "dataset_link" | "template" | "external_course";
    title: string;
    licence: string;
    pillarIds?: string[] | undefined;
    status?: "draft" | "published" | undefined;
    summary?: string | undefined;
    authors?: string[] | undefined;
    tags?: string[] | undefined;
    accessLevel?: "explorer" | "member" | "public" | undefined;
    url?: string | null | undefined;
    publishedOn?: string | null | undefined;
}>;
export declare const introRequestSchema: z.ZodObject<{
    recipientId: z.ZodString;
    reason: z.ZodEnum<["career_advice", "mentoring", "collaboration", "hiring", "research", "learn_about_role"]>;
    note: z.ZodString;
}, "strip", z.ZodTypeAny, {
    reason: "career_advice" | "mentoring" | "collaboration" | "hiring" | "research" | "learn_about_role";
    recipientId: string;
    note: string;
}, {
    reason: "career_advice" | "mentoring" | "collaboration" | "hiring" | "research" | "learn_about_role";
    recipientId: string;
    note: string;
}>;
export declare const circleSchema: z.ZodObject<{
    title: z.ZodString;
    topic: z.ZodString;
    description: z.ZodDefault<z.ZodString>;
    pillarId: z.ZodString;
    leadUserId: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    capacity: z.ZodNumber;
    joinMode: z.ZodEnum<["open", "application"]>;
    startsOn: z.ZodString;
    endsOn: z.ZodString;
    schedule: z.ZodDefault<z.ZodString>;
    whatsappLink: z.ZodUnion<[z.ZodNullable<z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>>, z.ZodLiteral<"">]>;
    cpdMinutesPerSession: z.ZodDefault<z.ZodNumber>;
    status: z.ZodDefault<z.ZodEnum<["draft", "open", "running", "closed"]>>;
}, "strip", z.ZodTypeAny, {
    status: "draft" | "open" | "running" | "closed";
    title: string;
    description: string;
    capacity: number;
    topic: string;
    pillarId: string;
    joinMode: "open" | "application";
    startsOn: string;
    endsOn: string;
    schedule: string;
    cpdMinutesPerSession: number;
    leadUserId?: string | null | undefined;
    whatsappLink?: string | null | undefined;
}, {
    title: string;
    capacity: number;
    topic: string;
    pillarId: string;
    joinMode: "open" | "application";
    startsOn: string;
    endsOn: string;
    status?: "draft" | "open" | "running" | "closed" | undefined;
    description?: string | undefined;
    leadUserId?: string | null | undefined;
    schedule?: string | undefined;
    whatsappLink?: string | null | undefined;
    cpdMinutesPerSession?: number | undefined;
}>;
export declare const organisationSchema: z.ZodObject<{
    name: z.ZodString;
    types: z.ZodArray<z.ZodEnum<["employer", "partner", "sponsor", "university", "corporate_member"]>, "many">;
    status: z.ZodDefault<z.ZodEnum<["prospect", "active", "renewal", "ended"]>>;
    website: z.ZodUnion<[z.ZodNullable<z.ZodOptional<z.ZodString>>, z.ZodLiteral<"">]>;
    country: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    logoPermission: z.ZodDefault<z.ZodBoolean>;
    agreementStart: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    agreementEnd: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    valueCashRwf: z.ZodNullable<z.ZodOptional<z.ZodNumber>>;
    valueInKind: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    confirmedDomains: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    seatLimit: z.ZodNullable<z.ZodOptional<z.ZodNumber>>;
    seatTierKey: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    notes: z.ZodNullable<z.ZodOptional<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    status: "prospect" | "active" | "renewal" | "ended";
    name: string;
    types: ("employer" | "partner" | "sponsor" | "university" | "corporate_member")[];
    logoPermission: boolean;
    confirmedDomains: string[];
    country?: string | null | undefined;
    website?: string | null | undefined;
    agreementStart?: string | null | undefined;
    agreementEnd?: string | null | undefined;
    valueCashRwf?: number | null | undefined;
    valueInKind?: string | null | undefined;
    seatLimit?: number | null | undefined;
    seatTierKey?: string | null | undefined;
    notes?: string | null | undefined;
}, {
    name: string;
    types: ("employer" | "partner" | "sponsor" | "university" | "corporate_member")[];
    country?: string | null | undefined;
    status?: "prospect" | "active" | "renewal" | "ended" | undefined;
    website?: string | null | undefined;
    logoPermission?: boolean | undefined;
    agreementStart?: string | null | undefined;
    agreementEnd?: string | null | undefined;
    valueCashRwf?: number | null | undefined;
    valueInKind?: string | null | undefined;
    confirmedDomains?: string[] | undefined;
    seatLimit?: number | null | undefined;
    seatTierKey?: string | null | undefined;
    notes?: string | null | undefined;
}>;
export declare const contactSchema: z.ZodObject<{
    name: z.ZodString;
    email: z.ZodString;
    subject: z.ZodString;
    message: z.ZodString;
    website: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    email: string;
    message: string;
    name: string;
    subject: string;
    website?: string | undefined;
}, {
    email: string;
    message: string;
    name: string;
    subject: string;
    website?: string | undefined;
}>;
export declare const pageSchema: z.ZodObject<{
    slug: z.ZodString;
    title: z.ZodString;
    body: z.ZodString;
    status: z.ZodEnum<["draft", "published"]>;
    publishAt: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    seoDescription: z.ZodNullable<z.ZodOptional<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    status: "draft" | "published";
    title: string;
    slug: string;
    body: string;
    publishAt?: string | null | undefined;
    seoDescription?: string | null | undefined;
}, {
    status: "draft" | "published";
    title: string;
    slug: string;
    body: string;
    publishAt?: string | null | undefined;
    seoDescription?: string | null | undefined;
}>;
export declare const newsSchema: z.ZodObject<{
    slug: z.ZodString;
    title: z.ZodString;
    body: z.ZodString;
    status: z.ZodEnum<["draft", "published"]>;
    publishAt: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    seoDescription: z.ZodNullable<z.ZodOptional<z.ZodString>>;
} & {
    summary: z.ZodDefault<z.ZodString>;
    pillarIds: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    authorName: z.ZodNullable<z.ZodOptional<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    pillarIds: string[];
    status: "draft" | "published";
    title: string;
    summary: string;
    slug: string;
    body: string;
    publishAt?: string | null | undefined;
    seoDescription?: string | null | undefined;
    authorName?: string | null | undefined;
}, {
    status: "draft" | "published";
    title: string;
    slug: string;
    body: string;
    pillarIds?: string[] | undefined;
    summary?: string | undefined;
    publishAt?: string | null | undefined;
    seoDescription?: string | null | undefined;
    authorName?: string | null | undefined;
}>;
export declare const waiverCodeSchema: z.ZodObject<{
    code: z.ZodString;
    kind: z.ZodEnum<["percent", "fixed"]>;
    value: z.ZodNumber;
    maxUses: z.ZodNullable<z.ZodOptional<z.ZodNumber>>;
    validFrom: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    validTo: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    tierKeys: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    active: z.ZodDefault<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    value: number;
    code: string;
    active: boolean;
    kind: "percent" | "fixed";
    tierKeys: string[];
    maxUses?: number | null | undefined;
    validFrom?: string | null | undefined;
    validTo?: string | null | undefined;
}, {
    value: number;
    code: string;
    kind: "percent" | "fixed";
    active?: boolean | undefined;
    maxUses?: number | null | undefined;
    validFrom?: string | null | undefined;
    validTo?: string | null | undefined;
    tierKeys?: string[] | undefined;
}>;
export declare const announcementSchema: z.ZodObject<{
    title: z.ZodString;
    body: z.ZodString;
    channels: z.ZodArray<z.ZodEnum<["in_app", "email", "whatsapp"]>, "many">;
    segment: z.ZodObject<{
        tierKeys: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
        pillarIds: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
        countries: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
        eventId: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    }, "strip", z.ZodTypeAny, {
        pillarIds: string[];
        tierKeys: string[];
        countries: string[];
        eventId?: string | null | undefined;
    }, {
        pillarIds?: string[] | undefined;
        tierKeys?: string[] | undefined;
        countries?: string[] | undefined;
        eventId?: string | null | undefined;
    }>;
    scheduledAt: z.ZodNullable<z.ZodOptional<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    title: string;
    body: string;
    channels: ("in_app" | "email" | "whatsapp")[];
    segment: {
        pillarIds: string[];
        tierKeys: string[];
        countries: string[];
        eventId?: string | null | undefined;
    };
    scheduledAt?: string | null | undefined;
}, {
    title: string;
    body: string;
    channels: ("in_app" | "email" | "whatsapp")[];
    segment: {
        pillarIds?: string[] | undefined;
        tierKeys?: string[] | undefined;
        countries?: string[] | undefined;
        eventId?: string | null | undefined;
    };
    scheduledAt?: string | null | undefined;
}>;
export declare const pillarSchema: z.ZodObject<{
    name: z.ZodString;
    slug: z.ZodString;
    kind: z.ZodEnum<["domain", "service"]>;
    description: z.ZodDefault<z.ZodString>;
    colour: z.ZodString;
    icon: z.ZodString;
    order: z.ZodDefault<z.ZodNumber>;
    sponsorOrganisationId: z.ZodNullable<z.ZodOptional<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    description: string;
    name: string;
    slug: string;
    kind: "domain" | "service";
    colour: string;
    icon: string;
    order: number;
    sponsorOrganisationId?: string | null | undefined;
}, {
    name: string;
    slug: string;
    kind: "domain" | "service";
    colour: string;
    icon: string;
    description?: string | undefined;
    sponsorOrganisationId?: string | null | undefined;
    order?: number | undefined;
}>;
export declare const tierSchema: z.ZodObject<{
    key: z.ZodString;
    name: z.ZodString;
    description: z.ZodDefault<z.ZodString>;
    eligibility: z.ZodDefault<z.ZodString>;
    priceRwf: z.ZodNumber;
    durationMonths: z.ZodNumber;
    requiresVerification: z.ZodBoolean;
    benefits: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    entitlements: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    active: z.ZodDefault<z.ZodBoolean>;
    selfCheckout: z.ZodDefault<z.ZodBoolean>;
    order: z.ZodDefault<z.ZodNumber>;
    sessionsPerMonth: z.ZodDefault<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    key: string;
    eligibility: string;
    description: string;
    priceRwf: number;
    name: string;
    active: boolean;
    order: number;
    durationMonths: number;
    requiresVerification: boolean;
    benefits: string[];
    entitlements: string[];
    selfCheckout: boolean;
    sessionsPerMonth: number;
}, {
    key: string;
    priceRwf: number;
    name: string;
    durationMonths: number;
    requiresVerification: boolean;
    eligibility?: string | undefined;
    description?: string | undefined;
    active?: boolean | undefined;
    order?: number | undefined;
    benefits?: string[] | undefined;
    entitlements?: string[] | undefined;
    selfCheckout?: boolean | undefined;
    sessionsPerMonth?: number | undefined;
}>;
/** Newsletter topics a visitor can choose. Labels live in the web locale files. */
export declare const NEWSLETTER_TOPICS: readonly ["jobs", "webinars", "hackathons", "courses"];
export type NewsletterTopic = (typeof NEWSLETTER_TOPICS)[number];
export declare const newsletterSchema: z.ZodObject<{
    email: z.ZodString;
    topics: z.ZodArray<z.ZodEnum<["jobs", "webinars", "hackathons", "courses"]>, "many">;
    consent: z.ZodLiteral<true>;
    source: z.ZodDefault<z.ZodEnum<["home", "footer", "listing"]>>;
    website: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    email: string;
    topics: ("jobs" | "webinars" | "hackathons" | "courses")[];
    consent: true;
    source: "home" | "footer" | "listing";
    website?: string | undefined;
}, {
    email: string;
    topics: ("jobs" | "webinars" | "hackathons" | "courses")[];
    consent: true;
    website?: string | undefined;
    source?: "home" | "footer" | "listing" | undefined;
}>;
export declare const newsletterTokenSchema: z.ZodObject<{
    token: z.ZodString;
}, "strip", z.ZodTypeAny, {
    token: string;
}, {
    token: string;
}>;
export declare const teamMemberSchema: z.ZodObject<{
    name: z.ZodString;
    role: z.ZodString;
    bio: z.ZodDefault<z.ZodString>;
    order: z.ZodDefault<z.ZodNumber>;
    published: z.ZodDefault<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    bio: string;
    published: boolean;
    name: string;
    order: number;
    role: string;
}, {
    name: string;
    role: string;
    bio?: string | undefined;
    published?: boolean | undefined;
    order?: number | undefined;
}>;
export declare const FAQ_PLACEMENTS: readonly ["home", "membership"];
export declare const faqItemSchema: z.ZodObject<{
    question: z.ZodString;
    answer: z.ZodString;
    placements: z.ZodDefault<z.ZodArray<z.ZodEnum<["home", "membership"]>, "many">>;
    order: z.ZodDefault<z.ZodNumber>;
    published: z.ZodDefault<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    published: boolean;
    order: number;
    question: string;
    answer: string;
    placements: ("membership" | "home")[];
}, {
    question: string;
    answer: string;
    published?: boolean | undefined;
    order?: number | undefined;
    placements?: ("membership" | "home")[] | undefined;
}>;
/** Email alerts for new listings: fields are pillar ids, types are opportunity types. */
export declare const alertsSchema: z.ZodObject<{
    alertsEnabled: z.ZodBoolean;
    alertPillarIds: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    alertTypes: z.ZodDefault<z.ZodArray<z.ZodEnum<["job", "internship", "scholarship", "fellowship", "grant", "competition", "consulting", "freelance", "certification"]>, "many">>;
}, "strip", z.ZodTypeAny, {
    alertsEnabled: boolean;
    alertPillarIds: string[];
    alertTypes: ("job" | "internship" | "scholarship" | "fellowship" | "grant" | "competition" | "consulting" | "freelance" | "certification")[];
}, {
    alertsEnabled: boolean;
    alertPillarIds?: string[] | undefined;
    alertTypes?: ("job" | "internship" | "scholarship" | "fellowship" | "grant" | "competition" | "consulting" | "freelance" | "certification")[] | undefined;
}>;
/** One-to-one sessions included in Member and Professional (up to the tier's sessionsPerMonth). */
export declare const SESSION_KINDS: readonly ["application_help", "interview_practice", "career_guidance"];
export declare const SESSION_STATUSES: readonly ["requested", "scheduled", "completed", "cancelled", "declined"];
/** Statuses that use up one of the month's sessions. */
export declare const SESSION_COUNTED: readonly string[];
export declare const sessionRequestSchema: z.ZodObject<{
    kind: z.ZodEnum<["application_help", "interview_practice", "career_guidance"]>;
    topic: z.ZodString;
    preferredTimes: z.ZodNullable<z.ZodOptional<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    topic: string;
    kind: "application_help" | "interview_practice" | "career_guidance";
    preferredTimes?: string | null | undefined;
}, {
    topic: string;
    kind: "application_help" | "interview_practice" | "career_guidance";
    preferredTimes?: string | null | undefined;
}>;
export declare const sessionUpdateSchema: z.ZodEffects<z.ZodEffects<z.ZodObject<{
    status: z.ZodEnum<["requested", "scheduled", "completed", "cancelled", "declined"]>;
    scheduledAt: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    meetingUrl: z.ZodUnion<[z.ZodNullable<z.ZodOptional<z.ZodString>>, z.ZodLiteral<"">]>;
    staffNote: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    reason: z.ZodNullable<z.ZodOptional<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    status: "cancelled" | "completed" | "requested" | "scheduled" | "declined";
    reason?: string | null | undefined;
    scheduledAt?: string | null | undefined;
    meetingUrl?: string | null | undefined;
    staffNote?: string | null | undefined;
}, {
    status: "cancelled" | "completed" | "requested" | "scheduled" | "declined";
    reason?: string | null | undefined;
    scheduledAt?: string | null | undefined;
    meetingUrl?: string | null | undefined;
    staffNote?: string | null | undefined;
}>, {
    status: "cancelled" | "completed" | "requested" | "scheduled" | "declined";
    reason?: string | null | undefined;
    scheduledAt?: string | null | undefined;
    meetingUrl?: string | null | undefined;
    staffNote?: string | null | undefined;
}, {
    status: "cancelled" | "completed" | "requested" | "scheduled" | "declined";
    reason?: string | null | undefined;
    scheduledAt?: string | null | undefined;
    meetingUrl?: string | null | undefined;
    staffNote?: string | null | undefined;
}>, {
    status: "cancelled" | "completed" | "requested" | "scheduled" | "declined";
    reason?: string | null | undefined;
    scheduledAt?: string | null | undefined;
    meetingUrl?: string | null | undefined;
    staffNote?: string | null | undefined;
}, {
    status: "cancelled" | "completed" | "requested" | "scheduled" | "declined";
    reason?: string | null | undefined;
    scheduledAt?: string | null | undefined;
    meetingUrl?: string | null | undefined;
    staffNote?: string | null | undefined;
}>;
export declare const STORY_OUTCOMES: readonly ["job", "internship", "scholarship", "skills", "network", "business", "other"];
export declare const STORY_STATUSES: readonly ["submitted", "published", "hidden", "rejected", "withdrawn"];
/** A member sends their own story. The consent box must be ticked; it is recorded with the wording shown. */
export declare const storySubmitSchema: z.ZodObject<{
    name: z.ZodString;
    role: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    outcome: z.ZodEnum<["job", "internship", "scholarship", "skills", "network", "business", "other"]>;
    quote: z.ZodString;
    body: z.ZodDefault<z.ZodString>;
    pillarIds: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    useProfilePhoto: z.ZodDefault<z.ZodBoolean>;
    consent: z.ZodLiteral<true>;
}, "strip", z.ZodTypeAny, {
    pillarIds: string[];
    outcome: "job" | "internship" | "scholarship" | "skills" | "network" | "business" | "other";
    name: string;
    body: string;
    consent: true;
    quote: string;
    useProfilePhoto: boolean;
    role?: string | null | undefined;
}, {
    outcome: "job" | "internship" | "scholarship" | "skills" | "network" | "business" | "other";
    name: string;
    consent: true;
    quote: string;
    pillarIds?: string[] | undefined;
    body?: string | undefined;
    role?: string | null | undefined;
    useProfilePhoto?: boolean | undefined;
}>;
/** Staff add a story for which they hold the person's written consent, or edit and review one. */
export declare const storyStaffSchema: z.ZodObject<{
    name: z.ZodString;
    role: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    outcome: z.ZodEnum<["job", "internship", "scholarship", "skills", "network", "business", "other"]>;
    quote: z.ZodString;
    body: z.ZodDefault<z.ZodString>;
    pillarIds: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    featured: z.ZodDefault<z.ZodBoolean>;
    status: z.ZodDefault<z.ZodEnum<["submitted", "published", "hidden", "rejected"]>>;
    reviewNote: z.ZodNullable<z.ZodOptional<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    pillarIds: string[];
    status: "published" | "submitted" | "hidden" | "rejected";
    outcome: "job" | "internship" | "scholarship" | "skills" | "network" | "business" | "other";
    name: string;
    body: string;
    quote: string;
    featured: boolean;
    role?: string | null | undefined;
    reviewNote?: string | null | undefined;
}, {
    outcome: "job" | "internship" | "scholarship" | "skills" | "network" | "business" | "other";
    name: string;
    quote: string;
    pillarIds?: string[] | undefined;
    status?: "published" | "submitted" | "hidden" | "rejected" | undefined;
    body?: string | undefined;
    role?: string | null | undefined;
    featured?: boolean | undefined;
    reviewNote?: string | null | undefined;
}>;
export declare const storyStaffCreateSchema: z.ZodObject<{
    name: z.ZodString;
    role: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    outcome: z.ZodEnum<["job", "internship", "scholarship", "skills", "network", "business", "other"]>;
    quote: z.ZodString;
    body: z.ZodDefault<z.ZodString>;
    pillarIds: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    featured: z.ZodDefault<z.ZodBoolean>;
    status: z.ZodDefault<z.ZodEnum<["submitted", "published", "hidden", "rejected"]>>;
    reviewNote: z.ZodNullable<z.ZodOptional<z.ZodString>>;
} & {
    consentConfirmed: z.ZodLiteral<true>;
    consentNote: z.ZodString;
}, "strip", z.ZodTypeAny, {
    pillarIds: string[];
    status: "published" | "submitted" | "hidden" | "rejected";
    outcome: "job" | "internship" | "scholarship" | "skills" | "network" | "business" | "other";
    name: string;
    body: string;
    quote: string;
    featured: boolean;
    consentConfirmed: true;
    consentNote: string;
    role?: string | null | undefined;
    reviewNote?: string | null | undefined;
}, {
    outcome: "job" | "internship" | "scholarship" | "skills" | "network" | "business" | "other";
    name: string;
    quote: string;
    consentConfirmed: true;
    consentNote: string;
    pillarIds?: string[] | undefined;
    status?: "published" | "submitted" | "hidden" | "rejected" | undefined;
    body?: string | undefined;
    role?: string | null | undefined;
    featured?: boolean | undefined;
    reviewNote?: string | null | undefined;
}>;
export declare const COURSE_LEVELS: readonly ["beginner", "intermediate", "advanced"];
/** When a course certificate is issued: on passing, on passing plus every optional lesson, or by staff by hand. */
export declare const CERTIFICATE_RULES: readonly ["completion", "completion_all", "manual"];
/** review: an instructor has sent the course to staff for publishing. */
export declare const COURSE_STATUSES: readonly ["draft", "review", "published", "retired"];
/** Lessons stay small so they open quickly on a slow connection. */
export declare const LESSON_MAX_CHARS = 50000;
export declare const courseSchema: z.ZodObject<{
    title: z.ZodString;
    summary: z.ZodDefault<z.ZodString>;
    description: z.ZodDefault<z.ZodString>;
    pillarIds: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    level: z.ZodDefault<z.ZodEnum<["beginner", "intermediate", "advanced"]>>;
    accessLevel: z.ZodDefault<z.ZodEnum<["explorer", "member"]>>;
    estimatedMinutes: z.ZodDefault<z.ZodNumber>;
    cpdMinutes: z.ZodDefault<z.ZodNumber>;
    passMark: z.ZodDefault<z.ZodNumber>;
    status: z.ZodDefault<z.ZodEnum<["draft", "review", "published", "retired"]>>;
    outcomes: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    audience: z.ZodDefault<z.ZodString>;
    certificateEnabled: z.ZodDefault<z.ZodBoolean>;
    certificateRule: z.ZodDefault<z.ZodEnum<["completion", "completion_all", "manual"]>>;
}, "strip", z.ZodTypeAny, {
    pillarIds: string[];
    status: "draft" | "published" | "review" | "retired";
    title: string;
    level: "beginner" | "intermediate" | "advanced";
    description: string;
    summary: string;
    audience: string;
    cpdMinutes: number;
    accessLevel: "explorer" | "member";
    estimatedMinutes: number;
    passMark: number;
    outcomes: string[];
    certificateEnabled: boolean;
    certificateRule: "completion" | "completion_all" | "manual";
}, {
    title: string;
    pillarIds?: string[] | undefined;
    status?: "draft" | "published" | "review" | "retired" | undefined;
    level?: "beginner" | "intermediate" | "advanced" | undefined;
    description?: string | undefined;
    summary?: string | undefined;
    audience?: string | undefined;
    cpdMinutes?: number | undefined;
    accessLevel?: "explorer" | "member" | undefined;
    estimatedMinutes?: number | undefined;
    passMark?: number | undefined;
    outcomes?: string[] | undefined;
    certificateEnabled?: boolean | undefined;
    certificateRule?: "completion" | "completion_all" | "manual" | undefined;
}>;
export declare const LESSON_KINDS: readonly ["text", "video", "quiz", "assignment"];
export type LessonKind = (typeof LESSON_KINDS)[number];
export declare const moduleSchema: z.ZodObject<{
    title: z.ZodString;
    order: z.ZodDefault<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    title: string;
    order: number;
}, {
    title: string;
    order?: number | undefined;
}>;
export declare const RUBRIC_MAX_CRITERIA = 6;
/** One rubric criterion: what is assessed and the most points it can earn. */
export declare const rubricCriterionSchema: z.ZodObject<{
    title: z.ZodString;
    description: z.ZodDefault<z.ZodString>;
    points: z.ZodNumber;
}, "strip", z.ZodTypeAny, {
    title: string;
    description: string;
    points: number;
}, {
    title: string;
    points: number;
    description?: string | undefined;
}>;
export type RubricCriterion = z.infer<typeof rubricCriterionSchema>;
/** The most points an assignment can earn: the rubric's total when it has one, else its maximum, else 100. */
export declare function assignmentMaxPoints(l: {
    maxPoints?: number | null;
    rubric?: unknown;
}): number;
export declare const lessonSchema: z.ZodObject<{
    title: z.ZodString;
    order: z.ZodDefault<z.ZodNumber>;
    body: z.ZodDefault<z.ZodString>;
    minutes: z.ZodDefault<z.ZodNumber>;
    videoUrl: z.ZodUnion<[z.ZodNullable<z.ZodOptional<z.ZodString>>, z.ZodLiteral<"">]>;
    videoMb: z.ZodNullable<z.ZodOptional<z.ZodNumber>>;
    moduleId: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    kind: z.ZodDefault<z.ZodEnum<["text", "video", "quiz", "assignment"]>>;
    required: z.ZodDefault<z.ZodBoolean>;
    /** A YouTube link or ID; only the ID is kept. */
    youtubeUrl: z.ZodEffects<z.ZodNullable<z.ZodOptional<z.ZodString>>, string | null | undefined, string | null | undefined>;
    videoSummary: z.ZodDefault<z.ZodString>;
    keyPoints: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    passMark: z.ZodNullable<z.ZodOptional<z.ZodNumber>>;
    maxAttempts: z.ZodNullable<z.ZodOptional<z.ZodNumber>>;
    timeLimitMinutes: z.ZodNullable<z.ZodOptional<z.ZodNumber>>;
    submissionTypes: z.ZodDefault<z.ZodArray<z.ZodEnum<["file", "link", "text"]>, "many">>;
    dueAt: z.ZodUnion<[z.ZodNullable<z.ZodOptional<z.ZodString>>, z.ZodLiteral<"">]>;
    /** Assignment marking: maximum points (empty: 100), an optional rubric that then sets the maximum, and resubmission. */
    maxPoints: z.ZodNullable<z.ZodOptional<z.ZodNumber>>;
    rubric: z.ZodDefault<z.ZodArray<z.ZodObject<{
        title: z.ZodString;
        description: z.ZodDefault<z.ZodString>;
        points: z.ZodNumber;
    }, "strip", z.ZodTypeAny, {
        title: string;
        description: string;
        points: number;
    }, {
        title: string;
        points: number;
        description?: string | undefined;
    }>, "many">>;
    allowResubmit: z.ZodDefault<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    title: string;
    body: string;
    kind: "text" | "video" | "quiz" | "assignment";
    order: number;
    minutes: number;
    required: boolean;
    videoSummary: string;
    keyPoints: string[];
    submissionTypes: ("text" | "file" | "link")[];
    rubric: {
        title: string;
        description: string;
        points: number;
    }[];
    allowResubmit: boolean;
    videoUrl?: string | null | undefined;
    passMark?: number | null | undefined;
    videoMb?: number | null | undefined;
    moduleId?: string | null | undefined;
    youtubeUrl?: string | null | undefined;
    maxAttempts?: number | null | undefined;
    timeLimitMinutes?: number | null | undefined;
    dueAt?: string | null | undefined;
    maxPoints?: number | null | undefined;
}, {
    title: string;
    videoUrl?: string | null | undefined;
    body?: string | undefined;
    kind?: "text" | "video" | "quiz" | "assignment" | undefined;
    order?: number | undefined;
    passMark?: number | null | undefined;
    minutes?: number | undefined;
    videoMb?: number | null | undefined;
    moduleId?: string | null | undefined;
    required?: boolean | undefined;
    youtubeUrl?: string | null | undefined;
    videoSummary?: string | undefined;
    keyPoints?: string[] | undefined;
    maxAttempts?: number | null | undefined;
    timeLimitMinutes?: number | null | undefined;
    submissionTypes?: ("text" | "file" | "link")[] | undefined;
    dueAt?: string | null | undefined;
    maxPoints?: number | null | undefined;
    rubric?: {
        title: string;
        points: number;
        description?: string | undefined;
    }[] | undefined;
    allowResubmit?: boolean | undefined;
}>;
export declare const SUBMISSION_TYPES: readonly ["file", "link", "text"];
export type SubmissionType = (typeof SUBMISSION_TYPES)[number];
/** replaced: a newer version was sent before this one was reviewed. */
export declare const SUBMISSION_STATUSES: readonly ["draft", "submitted", "needs_changes", "approved", "replaced"];
export type SubmissionStatus = (typeof SUBMISSION_STATUSES)[number];
/** Files a learner may send with an assignment, by extension. The server checks the content matches, not the name alone. */
export declare const ASSIGNMENT_FILE_TYPES: Record<string, {
    mime: string;
    label: string;
}>;
export declare const ASSIGNMENT_MAX_BYTES: number;
export declare const ASSIGNMENT_MAX_FILES = 5;
export declare const ASSIGNMENT_TEXT_MAX = 20000;
/** The longest written answer to a short-answer question. */
export declare const SHORT_ANSWER_MAX = 1000;
/** The extension of a file name, lower case, or empty. */
export declare function fileExtension(name: string): string;
/** One answer: the chosen option (counted from 0), or the text of a short answer. */
export declare const quizAnswerSchema: z.ZodUnion<[z.ZodNumber, z.ZodString]>;
/** Answers saved so far in a quiz lesson: question ID to the answer. */
export declare const lessonQuizAnswersSchema: z.ZodObject<{
    answers: z.ZodEffects<z.ZodRecord<z.ZodString, z.ZodUnion<[z.ZodNumber, z.ZodString]>>, Record<string, string | number>, Record<string, string | number>>;
}, "strip", z.ZodTypeAny, {
    answers: Record<string, string | number>;
}, {
    answers: Record<string, string | number>;
}>;
/** A written answer and a link, autosaved while the learner works. */
export declare const assignmentDraftSchema: z.ZodObject<{
    text: z.ZodDefault<z.ZodString>;
    link: z.ZodUnion<[z.ZodNullable<z.ZodOptional<z.ZodString>>, z.ZodLiteral<"">]>;
}, "strip", z.ZodTypeAny, {
    text: string;
    link?: string | null | undefined;
}, {
    text?: string | undefined;
    link?: string | null | undefined;
}>;
export declare const uploadStartSchema: z.ZodObject<{
    name: z.ZodString;
    size: z.ZodNumber;
}, "strip", z.ZodTypeAny, {
    name: string;
    size: number;
}, {
    name: string;
    size: number;
}>;
export declare const uploadFinishSchema: z.ZodObject<{
    key: z.ZodString;
    token: z.ZodString;
    name: z.ZodString;
    size: z.ZodNumber;
}, "strip", z.ZodTypeAny, {
    key: string;
    token: string;
    name: string;
    size: number;
}, {
    key: string;
    token: string;
    name: string;
    size: number;
}>;
/**
 * Staff review of a submitted version. Asking for changes needs a note the learner can act on. The grade is in points
 * (out of the assignment's maximum); with a rubric, the points for each criterion are sent and the grade is their sum.
 */
export declare const submissionReviewSchema: z.ZodEffects<z.ZodObject<{
    status: z.ZodEnum<["needs_changes", "approved"]>;
    feedback: z.ZodDefault<z.ZodString>;
    grade: z.ZodNullable<z.ZodOptional<z.ZodNumber>>;
    rubricScores: z.ZodOptional<z.ZodArray<z.ZodNumber, "many">>;
}, "strip", z.ZodTypeAny, {
    status: "needs_changes" | "approved";
    feedback: string;
    grade?: number | null | undefined;
    rubricScores?: number[] | undefined;
}, {
    status: "needs_changes" | "approved";
    feedback?: string | undefined;
    grade?: number | null | undefined;
    rubricScores?: number[] | undefined;
}>, {
    status: "needs_changes" | "approved";
    feedback: string;
    grade?: number | null | undefined;
    rubricScores?: number[] | undefined;
}, {
    status: "needs_changes" | "approved";
    feedback?: string | undefined;
    grade?: number | null | undefined;
    rubricScores?: number[] | undefined;
}>;
/** Course builder: the whole outline in its new order (modules, then each lesson with the module it now sits in). */
export declare const outlineOrderSchema: z.ZodObject<{
    modules: z.ZodArray<z.ZodString, "many">;
    lessons: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        moduleId: z.ZodNullable<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        moduleId: string | null;
        id: string;
    }, {
        moduleId: string | null;
        id: string;
    }>, "many">;
}, "strip", z.ZodTypeAny, {
    modules: string[];
    lessons: {
        moduleId: string | null;
        id: string;
    }[];
}, {
    modules: string[];
    lessons: {
        moduleId: string | null;
        id: string;
    }[];
}>;
/** Course builder: the questions of one quiz (a quiz lesson, or the final quiz when lessonId is null) in their new order. */
export declare const questionOrderSchema: z.ZodObject<{
    lessonId: z.ZodNullable<z.ZodString>;
    ids: z.ZodArray<z.ZodString, "many">;
}, "strip", z.ZodTypeAny, {
    lessonId: string | null;
    ids: string[];
}, {
    lessonId: string | null;
    ids: string[];
}>;
/** Staff issue a course certificate by hand. The reason is kept in the audit log. */
export declare const manualCertificateSchema: z.ZodObject<{
    userId: z.ZodString;
    reason: z.ZodString;
}, "strip", z.ZodTypeAny, {
    reason: string;
    userId: string;
}, {
    reason: string;
    userId: string;
}>;
export declare const LEARN_LENGTHS: readonly ["short", "medium", "long"];
/** Catalogue length filter in minutes: under 1 hour, 1 to 4 hours, over 4 hours. */
export declare function learnLength(minutes: number): (typeof LEARN_LENGTHS)[number];
export declare const learnCatalogueSchema: z.ZodObject<{
    q: z.ZodOptional<z.ZodString>;
    pillar: z.ZodOptional<z.ZodString>;
    level: z.ZodOptional<z.ZodEnum<["beginner", "intermediate", "advanced"]>>;
    price: z.ZodOptional<z.ZodEnum<["free", "paid"]>>;
    length: z.ZodOptional<z.ZodEnum<["short", "medium", "long"]>>;
}, "strip", z.ZodTypeAny, {
    pillar?: string | undefined;
    length?: "short" | "medium" | "long" | undefined;
    level?: "beginner" | "intermediate" | "advanced" | undefined;
    q?: string | undefined;
    price?: "paid" | "free" | undefined;
}, {
    pillar?: string | undefined;
    length?: "short" | "medium" | "long" | undefined;
    level?: "beginner" | "intermediate" | "advanced" | undefined;
    q?: string | undefined;
    price?: "paid" | "free" | undefined;
}>;
export declare const videoProgressSchema: z.ZodObject<{
    position: z.ZodNumber;
    duration: z.ZodNumber;
}, "strip", z.ZodTypeAny, {
    position: number;
    duration: number;
}, {
    position: number;
    duration: number;
}>;
/** choice: multiple choice; true_false: two fixed answers; short: a written answer. */
export declare const QUESTION_TYPES: readonly ["choice", "true_false", "short"];
export type QuestionType = (typeof QUESTION_TYPES)[number];
export declare const questionSchema: z.ZodEffects<z.ZodObject<{
    type: z.ZodDefault<z.ZodEnum<["choice", "true_false", "short"]>>;
    prompt: z.ZodString;
    order: z.ZodDefault<z.ZodNumber>;
    /** Multiple choice only; true or false questions always offer True and False. */
    options: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    /** Counted from 1, as staff see the answers listed (true or false: 1 is True, 2 is False). */
    correctAnswer: z.ZodDefault<z.ZodNumber>;
    /** Short answers: answers marked right automatically (case and extra spaces ignored). Empty: an instructor marks it. */
    acceptedAnswers: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    explanation: z.ZodDefault<z.ZodString>;
    /** The quiz lesson the question belongs to; empty for the course's final quiz. */
    lessonId: z.ZodUnion<[z.ZodNullable<z.ZodOptional<z.ZodString>>, z.ZodLiteral<"">]>;
}, "strip", z.ZodTypeAny, {
    options: string[];
    type: "short" | "choice" | "true_false";
    order: number;
    prompt: string;
    correctAnswer: number;
    acceptedAnswers: string[];
    explanation: string;
    lessonId?: string | null | undefined;
}, {
    prompt: string;
    options?: string[] | undefined;
    type?: "short" | "choice" | "true_false" | undefined;
    order?: number | undefined;
    lessonId?: string | null | undefined;
    correctAnswer?: number | undefined;
    acceptedAnswers?: string[] | undefined;
    explanation?: string | undefined;
}>, {
    options: string[];
    type: "short" | "choice" | "true_false";
    order: number;
    prompt: string;
    correctAnswer: number;
    acceptedAnswers: string[];
    explanation: string;
    lessonId?: string | null | undefined;
}, {
    prompt: string;
    options?: string[] | undefined;
    type?: "short" | "choice" | "true_false" | undefined;
    order?: number | undefined;
    lessonId?: string | null | undefined;
    correctAnswer?: number | undefined;
    acceptedAnswers?: string[] | undefined;
    explanation?: string | undefined;
}>;
/** The final quiz: one answer per question, in order (an option counted from 0, or the text of a short answer). */
export declare const quizAnswersSchema: z.ZodObject<{
    answers: z.ZodArray<z.ZodUnion<[z.ZodNumber, z.ZodString]>, "many">;
}, "strip", z.ZodTypeAny, {
    answers: (string | number)[];
}, {
    answers: (string | number)[];
}>;
/** Instructor marks for the short answers of a quiz attempt that wait for marking (true is right), with optional feedback. */
export declare const quizMarkingSchema: z.ZodObject<{
    marks: z.ZodEffects<z.ZodRecord<z.ZodString, z.ZodBoolean>, Record<string, boolean>, Record<string, boolean>>;
    feedback: z.ZodDefault<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    feedback: string;
    marks: Record<string, boolean>;
}, {
    marks: Record<string, boolean>;
    feedback?: string | undefined;
}>;
