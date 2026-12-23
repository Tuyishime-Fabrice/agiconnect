"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const utils_1 = require("./utils");
const constants_1 = require("./constants");
(0, node_test_1.test)('formatRwf uses whole numbers with grouping', () => {
    strict_1.default.equal((0, utils_1.formatRwf)(15000), 'RWF 15,000');
    strict_1.default.equal((0, utils_1.formatRwf)(1500.6), 'RWF 1,501');
});
(0, node_test_1.test)('phone normalisation and network detection', () => {
    strict_1.default.equal((0, utils_1.normaliseRwPhone)('0788 123 456'), '250788123456');
    strict_1.default.equal((0, utils_1.normaliseRwPhone)('+250 722 123 456'), '250722123456');
    strict_1.default.equal((0, utils_1.normaliseRwPhone)('0612345678'), null);
    strict_1.default.equal((0, utils_1.detectNetwork)('0788123456'), 'mtn_momo');
    strict_1.default.equal((0, utils_1.detectNetwork)('0791234567'), 'mtn_momo');
    strict_1.default.equal((0, utils_1.detectNetwork)('0731234567'), 'airtel_money');
});
(0, node_test_1.test)('red flags block typical scams', () => {
    const scam = (0, utils_1.findRedFlags)({
        title: 'Canada scholarship, visa guaranteed',
        description: 'Pay the processing fee of 50,000 via MoMo. Send money to 0788123456 today.',
        officialUrl: 'https://bit.ly/abc',
    });
    const rules = scam.map((h) => h.rule);
    strict_1.default.ok(rules.includes('keyword:processing fee'));
    strict_1.default.ok(rules.includes('keyword:visa guaranteed'));
    strict_1.default.ok(rules.includes('domain:bit.ly'));
    strict_1.default.ok(rules.includes('momo_payment'));
    const clean = (0, utils_1.findRedFlags)({
        title: 'Data analyst internship',
        description: 'Apply on our careers page before the deadline. No fees are charged.',
        officialUrl: 'https://careers.bk.rw/jobs/123',
    });
    strict_1.default.deepEqual(clean, []);
    const lookalike = (0, utils_1.findRedFlags)({ title: 'x', description: 'y', officialUrl: 'https://worldbank-grants.net/apply' });
    strict_1.default.ok(lookalike.some((h) => h.rule === 'lookalike:worldbank'));
});
(0, node_test_1.test)('payment state machine', () => {
    strict_1.default.ok((0, utils_1.canTransition)('pending', 'successful'));
    strict_1.default.ok(!(0, utils_1.canTransition)('failed', 'successful'));
    strict_1.default.ok(!(0, utils_1.canTransition)('successful', 'pending'));
    strict_1.default.ok((0, utils_1.canTransition)('successful', 'refunded'));
});
(0, node_test_1.test)('profile completeness', () => {
    strict_1.default.equal((0, utils_1.profileCompleteness)({}).score, 0);
    strict_1.default.ok((0, utils_1.profileCompleteness)({ firstName: 'A', lastName: 'B' }).score > 0);
});
(0, node_test_1.test)('kigali midnight after deadline', () => {
    // 2027-01-10 15:00 UTC = 17:00 Kigali, so archive at 2027-01-10 22:00 UTC (00:00 Kigali 11 Jan)
    strict_1.default.equal((0, utils_1.kigaliMidnightAfter)(new Date('2027-01-10T15:00:00Z')).toISOString(), '2027-01-10T22:00:00.000Z');
    strict_1.default.ok((0, utils_1.isQuietHours)(new Date('2027-01-10T20:00:00Z')));
    strict_1.default.ok(!(0, utils_1.isQuietHours)(new Date('2027-01-10T08:00:00Z')));
});
(0, node_test_1.test)('permission matrix: only super admin manages roles', () => {
    strict_1.default.ok((0, constants_1.permissionsFor)(['super_admin']).has('roles.manage'));
    strict_1.default.ok(!(0, constants_1.permissionsFor)(['administrator']).has('roles.manage'));
    strict_1.default.ok(!(0, constants_1.permissionsFor)(['administrator']).has('settings.payments'));
    strict_1.default.ok(!(0, constants_1.permissionsFor)(['moderator']).has('members.manage'));
    strict_1.default.equal((0, constants_1.permissionsFor)([]).size, 0);
});
(0, node_test_1.test)('kigali month key rolls over at Kigali midnight', () => {
    // 2027-01-31 22:30 UTC is 00:30 on 1 February in Kigali
    strict_1.default.equal((0, utils_1.kigaliMonthKey)(new Date('2027-01-31T22:30:00Z')), '2027-02');
    strict_1.default.equal((0, utils_1.kigaliMonthKey)(new Date('2027-01-31T21:59:00Z')), '2027-01');
});
(0, node_test_1.test)('youtubeId keeps only the 11 character ID from the usual YouTube links', async () => {
    const { youtubeId } = await Promise.resolve().then(() => __importStar(require('./utils')));
    for (const link of [
        'https://www.youtube.com/watch?v=M7lc1UVf-VE',
        'https://youtube.com/watch?v=M7lc1UVf-VE&t=30s',
        'https://youtu.be/M7lc1UVf-VE?si=abc',
        'https://www.youtube.com/embed/M7lc1UVf-VE',
        'https://www.youtube-nocookie.com/embed/M7lc1UVf-VE',
        'https://www.youtube.com/shorts/M7lc1UVf-VE',
        'https://m.youtube.com/watch?v=M7lc1UVf-VE',
        'M7lc1UVf-VE',
    ])
        strict_1.default.equal(youtubeId(link), 'M7lc1UVf-VE', link);
    for (const bad of ['', 'https://vimeo.com/123', 'https://evil.example/watch?v=M7lc1UVf-VE', 'https://www.youtube.com/watch?v=short', 'javascript:alert(1)'])
        strict_1.default.equal(youtubeId(bad), null, bad);
});
(0, node_test_1.test)('short answers match accepted answers, ignoring case, spaces and a final full stop', async () => {
    const { shortAnswerMatches } = await Promise.resolve().then(() => __importStar(require('./utils')));
    strict_1.default.equal(shortAnswerMatches('  Mobile   Money. ', ['mobile money']), true);
    strict_1.default.equal(shortAnswerMatches('MoMo', ['mobile money', 'momo']), true);
    strict_1.default.equal(shortAnswerMatches('mobile', ['mobile money']), false);
    strict_1.default.equal(shortAnswerMatches('', ['']), false);
    strict_1.default.equal(shortAnswerMatches(2, ['2']), false);
});
(0, node_test_1.test)('assignment maximum points: rubric total, else the maximum, else 100', async () => {
    const { assignmentMaxPoints } = await Promise.resolve().then(() => __importStar(require('./schemas')));
    strict_1.default.equal(assignmentMaxPoints({ maxPoints: null, rubric: [] }), 100);
    strict_1.default.equal(assignmentMaxPoints({ maxPoints: 20, rubric: [] }), 20);
    strict_1.default.equal(assignmentMaxPoints({ maxPoints: 20, rubric: [{ points: 5 }, { points: 10 }] }), 15);
});
(0, node_test_1.test)('question types: choice needs two answers, the final quiz needs accepted short answers', async () => {
    const { questionSchema } = await Promise.resolve().then(() => __importStar(require('./schemas')));
    strict_1.default.equal(questionSchema.safeParse({ type: 'choice', prompt: 'Which one?', options: ['A'], correctAnswer: 1 }).success, false);
    strict_1.default.equal(questionSchema.safeParse({ type: 'true_false', prompt: 'Is it true?', correctAnswer: 2 }).success, true);
    strict_1.default.equal(questionSchema.safeParse({ type: 'true_false', prompt: 'Is it true?', correctAnswer: 3 }).success, false);
    strict_1.default.equal(questionSchema.safeParse({ type: 'short', prompt: 'Name one?', lessonId: null }).success, false);
    strict_1.default.equal(questionSchema.safeParse({ type: 'short', prompt: 'Name one?', lessonId: '0190c1a2-0000-7000-8000-000000000000' }).success, true);
});
//# sourceMappingURL=utils.test.js.map