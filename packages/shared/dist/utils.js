"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PROFILE_FIELDS = exports.DEFAULT_RED_FLAG_RULES = exports.PAYMENT_TRANSITIONS = void 0;
exports.formatRwf = formatRwf;
exports.normaliseRwPhone = normaliseRwPhone;
exports.detectNetwork = detectNetwork;
exports.maskPhone = maskPhone;
exports.slugify = slugify;
exports.canTransition = canTransition;
exports.findRedFlags = findRedFlags;
exports.profileCompleteness = profileCompleteness;
exports.kigaliMidnightAfter = kigaliMidnightAfter;
exports.kigaliMonthKey = kigaliMonthKey;
exports.isQuietHours = isQuietHours;
exports.nextQuietHoursEnd = nextQuietHoursEnd;
exports.youtubeId = youtubeId;
exports.normalizeShortAnswer = normalizeShortAnswer;
exports.shortAnswerMatches = shortAnswerMatches;
/** Whole RWF with comma grouping, for example "RWF 15,000". Never decimals (build prompt 3.4). */
function formatRwf(amount) {
    const n = Math.round(amount);
    return `RWF ${n.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
}
/** Normalise a Rwandan mobile number to 2507XXXXXXXX. Returns null when it is not a valid mobile number. */
function normaliseRwPhone(input) {
    const digits = input.replace(/[^0-9]/g, '');
    let local;
    if (digits.startsWith('250') && digits.length === 12)
        local = digits.slice(3);
    else if (digits.startsWith('0') && digits.length === 10)
        local = digits.slice(1);
    else if (digits.length === 9 && digits.startsWith('7'))
        local = digits;
    else
        return null;
    if (!/^7[2389][0-9]{7}$/.test(local))
        return null;
    return `250${local}`;
}
/** Preselect the mobile money network from the number prefix (build prompt 3.4). The member can change it. */
function detectNetwork(phone) {
    const n = normaliseRwPhone(phone);
    if (!n)
        return null;
    const prefix = n.slice(3, 5);
    if (prefix === '78' || prefix === '79')
        return 'mtn_momo';
    if (prefix === '72' || prefix === '73')
        return 'airtel_money';
    return null;
}
function maskPhone(phone) {
    if (phone.length < 6)
        return '***';
    return phone.slice(0, 5) + '****' + phone.slice(-3);
}
function slugify(input) {
    return input
        .normalize('NFKD')
        .replace(/[̀-ͯ]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 80);
}
/** Allowed payment transitions (PAY-02). Only the server, after a verified webhook or status query, applies them. */
exports.PAYMENT_TRANSITIONS = {
    pending: ['successful', 'failed', 'expired'],
    successful: ['refunded', 'partially_refunded'],
    partially_refunded: ['refunded', 'partially_refunded'],
    failed: [],
    expired: [],
    refunded: [],
};
function canTransition(from, to) {
    return exports.PAYMENT_TRANSITIONS[from].includes(to);
}
/** Built-in red-flag rules (build prompt Part 2.6). Admins can add more keywords and domains. */
exports.DEFAULT_RED_FLAG_RULES = [
    { kind: 'keyword', pattern: 'application fee', description: 'Asks for an application fee' },
    { kind: 'keyword', pattern: 'processing fee', description: 'Asks for a processing fee' },
    { kind: 'keyword', pattern: 'registration fee', description: 'Asks for a registration fee' },
    { kind: 'keyword', pattern: 'guaranteed visa', description: 'Promises a guaranteed visa' },
    { kind: 'keyword', pattern: 'visa guaranteed', description: 'Promises a guaranteed visa' },
    { kind: 'keyword', pattern: 'guaranteed job', description: 'Promises a guaranteed job' },
    { kind: 'keyword', pattern: 'job guaranteed', description: 'Promises a guaranteed job' },
    { kind: 'keyword', pattern: '100% guaranteed', description: 'Promises guaranteed results' },
    { kind: 'keyword', pattern: 'send money to', description: 'Asks for money to be sent' },
    { kind: 'keyword', pattern: 'pay via momo', description: 'Asks for payment by mobile money' },
    { kind: 'keyword', pattern: 'momo number', description: 'Asks for payment to a mobile money number' },
    { kind: 'domain', pattern: 'bit.ly', description: 'Shortened link' },
    { kind: 'domain', pattern: 'tinyurl.com', description: 'Shortened link' },
    { kind: 'domain', pattern: 'shorturl.at', description: 'Shortened link' },
    { kind: 'domain', pattern: 't.ly', description: 'Shortened link' },
    { kind: 'domain', pattern: 'cutt.ly', description: 'Shortened link' },
    { kind: 'domain', pattern: 'rb.gy', description: 'Shortened link' },
    { kind: 'domain', pattern: 'is.gd', description: 'Shortened link' },
    { kind: 'domain', pattern: 'goo.gl', description: 'Shortened link' },
    { kind: 'domain', pattern: 'wa.me', description: 'WhatsApp number as the only contact' },
];
const LOOKALIKE_BRANDS = ['google', 'microsoft', 'worldbank', 'undp', 'unicef', 'mastercardfdn', 'afdb', 'irembo'];
/** Returns every red flag found in an opportunity. Any hit blocks publication (OPP-S05). */
function findRedFlags(input, rules = exports.DEFAULT_RED_FLAG_RULES) {
    const text = [input.title, input.description, input.eligibility, input.contact].filter(Boolean).join(' \n ').toLowerCase();
    const hits = [];
    let host = '';
    try {
        if (input.officialUrl)
            host = new URL(input.officialUrl).hostname.toLowerCase().replace(/^www\./, '');
    }
    catch {
        hits.push({ rule: 'invalid_url', description: 'Official link is not a valid URL' });
    }
    for (const r of rules) {
        const p = r.pattern.toLowerCase();
        if (r.kind === 'keyword' && text.includes(p))
            hits.push({ rule: `keyword:${p}`, description: r.description });
        if (r.kind === 'domain' && (host === p || host.endsWith('.' + p) || text.includes(p + '/'))) {
            hits.push({ rule: `domain:${p}`, description: r.description });
        }
    }
    // A Rwandan mobile number next to payment words suggests payment to an individual.
    if (/(pay|send|transfer|deposit)[^.\n]{0,60}(\+?250|0)7[2389][0-9 ]{7,9}/.test(text)) {
        hits.push({ rule: 'momo_payment', description: 'Payment to a personal mobile money number' });
    }
    if (host) {
        if (/^\d+\.\d+\.\d+\.\d+$/.test(host))
            hits.push({ rule: 'ip_host', description: 'Link points to a bare IP address' });
        if (host.startsWith('xn--') || host.includes('.xn--'))
            hits.push({ rule: 'punycode', description: 'Lookalike (punycode) link' });
        for (const brand of LOOKALIKE_BRANDS) {
            const label = host.split('.').slice(0, -1).join('.');
            if (label.includes(brand) && !host.endsWith(`${brand}.org`) && !host.endsWith(`${brand}.com`) && !host.endsWith(`${brand}.int`) && !host.endsWith(`${brand}.rw`) && /[-0-9]/.test(label)) {
                hits.push({ rule: `lookalike:${brand}`, description: 'Link looks like a well-known organisation but is not its domain' });
            }
        }
    }
    const seen = new Set();
    return hits.filter((h) => (seen.has(h.rule) ? false : (seen.add(h.rule), true)));
}
/** Profile completeness out of 100 (PRF-02). */
exports.PROFILE_FIELDS = [
    'firstName',
    'lastName',
    'photoKey',
    'headline',
    'organisation',
    'jobTitle',
    'country',
    'city',
    'pillarIds',
    'skills',
    'goals',
    'education',
    'linkedinUrl',
    'bio',
    'languages',
    'careerStage',
];
function profileCompleteness(p) {
    const missing = [];
    for (const f of exports.PROFILE_FIELDS) {
        const v = p[f];
        const empty = v == null || v === '' || (Array.isArray(v) && v.length === 0);
        if (empty)
            missing.push(f);
    }
    const score = Math.round(((exports.PROFILE_FIELDS.length - missing.length) / exports.PROFILE_FIELDS.length) * 100);
    return { score, missing };
}
/** Start of the given day in Kigali (UTC+2, no daylight saving) as a UTC Date. */
function kigaliMidnightAfter(date) {
    const kigaliOffsetMs = 2 * 60 * 60 * 1000;
    const local = new Date(date.getTime() + kigaliOffsetMs);
    const next = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() + 1);
    return new Date(next - kigaliOffsetMs);
}
/** Calendar month in Kigali as "YYYY-MM", used to count a member's sessions per month. */
function kigaliMonthKey(date) {
    const local = new Date(date.getTime() + 2 * 60 * 60 * 1000);
    return `${local.getUTCFullYear()}-${String(local.getUTCMonth() + 1).padStart(2, '0')}`;
}
/** True when the time falls within quiet hours (21:00 to 07:00 Kigali). */
function isQuietHours(at) {
    const h = (at.getUTCHours() + 2) % 24;
    return h >= 21 || h < 7;
}
/** Next 07:00 Kigali after the given time. */
function nextQuietHoursEnd(at) {
    const kigali = new Date(at.getTime() + 2 * 3600_000);
    let d = Date.UTC(kigali.getUTCFullYear(), kigali.getUTCMonth(), kigali.getUTCDate(), 7);
    if (kigali.getUTCHours() >= 7)
        d += 24 * 3600_000;
    return new Date(d - 2 * 3600_000);
}
const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;
/**
 * The 11 character video ID from a YouTube link (watch, youtu.be, embed, shorts, live, youtube-nocookie) or a bare ID.
 * Returns null for anything else, so only the ID is ever stored.
 */
function youtubeId(input) {
    const v = (input ?? '').trim();
    if (!v)
        return null;
    if (YOUTUBE_ID.test(v))
        return v;
    let u;
    try {
        u = new URL(v);
    }
    catch {
        return null;
    }
    const host = u.hostname.replace(/^(www|m|music)\./, '');
    let id = null;
    if (host === 'youtu.be')
        id = u.pathname.split('/')[1] ?? null;
    else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
        if (u.pathname === '/watch')
            id = u.searchParams.get('v');
        else {
            const m = u.pathname.match(/^\/(?:embed|shorts|live|v)\/([^/?#]+)/);
            id = m?.[1] ?? null;
        }
    }
    return id && YOUTUBE_ID.test(id) ? id : null;
}
/** A short answer as compared for marking: trimmed, lower case, single spaces, without a full stop at the end. */
function normalizeShortAnswer(v) {
    return v.trim().toLowerCase().replace(/\s+/g, ' ').replace(/[.!]+$/, '').trim();
}
/** True when a written answer matches one of the accepted answers (case, extra spaces and a final full stop ignored). */
function shortAnswerMatches(answer, accepted) {
    if (typeof answer !== 'string' || !answer.trim())
        return false;
    const a = normalizeShortAnswer(answer);
    return accepted.some((x) => normalizeShortAnswer(x) === a);
}
//# sourceMappingURL=utils.js.map