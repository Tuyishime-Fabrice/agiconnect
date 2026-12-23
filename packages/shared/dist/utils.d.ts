import type { PaymentStatus } from './constants';
/** Whole RWF with comma grouping, for example "RWF 15,000". Never decimals (build prompt 3.4). */
export declare function formatRwf(amount: number): string;
/** Normalise a Rwandan mobile number to 2507XXXXXXXX. Returns null when it is not a valid mobile number. */
export declare function normaliseRwPhone(input: string): string | null;
/** Preselect the mobile money network from the number prefix (build prompt 3.4). The member can change it. */
export declare function detectNetwork(phone: string): 'mtn_momo' | 'airtel_money' | null;
export declare function maskPhone(phone: string): string;
export declare function slugify(input: string): string;
/** Allowed payment transitions (PAY-02). Only the server, after a verified webhook or status query, applies them. */
export declare const PAYMENT_TRANSITIONS: Record<PaymentStatus, PaymentStatus[]>;
export declare function canTransition(from: PaymentStatus, to: PaymentStatus): boolean;
export interface RedFlagRule {
    kind: 'keyword' | 'domain';
    pattern: string;
    description: string;
}
/** Built-in red-flag rules (build prompt Part 2.6). Admins can add more keywords and domains. */
export declare const DEFAULT_RED_FLAG_RULES: RedFlagRule[];
export interface RedFlagHit {
    rule: string;
    description: string;
}
/** Returns every red flag found in an opportunity. Any hit blocks publication (OPP-S05). */
export declare function findRedFlags(input: {
    title?: string | null;
    description?: string | null;
    eligibility?: string | null;
    officialUrl?: string | null;
    contact?: string | null;
}, rules?: RedFlagRule[]): RedFlagHit[];
/** Profile completeness out of 100 (PRF-02). */
export declare const PROFILE_FIELDS: readonly ["firstName", "lastName", "photoKey", "headline", "organisation", "jobTitle", "country", "city", "pillarIds", "skills", "goals", "education", "linkedinUrl", "bio", "languages", "careerStage"];
export declare function profileCompleteness(p: Record<string, unknown>): {
    score: number;
    missing: string[];
};
/** Start of the given day in Kigali (UTC+2, no daylight saving) as a UTC Date. */
export declare function kigaliMidnightAfter(date: Date): Date;
/** Calendar month in Kigali as "YYYY-MM", used to count a member's sessions per month. */
export declare function kigaliMonthKey(date: Date): string;
/** True when the time falls within quiet hours (21:00 to 07:00 Kigali). */
export declare function isQuietHours(at: Date): boolean;
/** Next 07:00 Kigali after the given time. */
export declare function nextQuietHoursEnd(at: Date): Date;
/**
 * The 11 character video ID from a YouTube link (watch, youtu.be, embed, shorts, live, youtube-nocookie) or a bare ID.
 * Returns null for anything else, so only the ID is ever stored.
 */
export declare function youtubeId(input: string | null | undefined): string | null;
/** A short answer as compared for marking: trimmed, lower case, single spaces, without a full stop at the end. */
export declare function normalizeShortAnswer(v: string): string;
/** True when a written answer matches one of the accepted answers (case, extra spaces and a final full stop ignored). */
export declare function shortAnswerMatches(answer: unknown, accepted: string[]): boolean;
