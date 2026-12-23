import 'reflect-metadata';
import { PrismaClient } from '@prisma/client';
import { hash } from '@node-rs/argon2';
import { randomBytes } from 'node:crypto';
import { encrypt } from '../common/crypto';
import { config } from '../config';
import { PILOT_COURSE } from './pilot-course';
import { createDemoCourse } from './learn-demo-course';

const prisma = new PrismaClient();

const MEMBER_ENTITLEMENTS = ['library.full', 'events.member', 'circles.join', 'directory.search', 'introductions.send', 'certificates', 'cpd'];

/** Tier prices are placeholders from the research report (decision D-03) until the founder confirms them. */
const TIERS = [
  { key: 'explorer', name: 'Explorer', priceRwf: 0, isFree: true, selfCheckout: false, order: 0, requiresVerification: false, eligibility: 'Anyone', description: 'Free account: public events, opportunities, open resources and your profile.', benefits: ['Verified opportunities board', 'Public events', 'Open library resources', 'Be listed in the directory if you choose'], entitlements: [] as string[] },
  { key: 'member', name: 'Member', priceRwf: 10000, isFree: false, selfCheckout: true, order: 1, requiresVerification: true, eligibility: 'Students and graduates in their first two years of work', description: 'For students and early-career members.', benefits: ['Everything in Explorer', 'Full library and recordings', 'Member events and Circles', 'Search the directory and request introductions', 'Certificates and CPD record'], sessionsPerMonth: 4, entitlements: [...MEMBER_ENTITLEMENTS, 'alerts.early', 'sessions.book'] },
  { key: 'professional', name: 'Professional', priceRwf: 50000, isFree: false, selfCheckout: true, order: 2, requiresVerification: false, eligibility: 'Working professionals', description: 'For working professionals who want the full network.', benefits: ['Everything in Member', 'Priority places in Circles', 'Apply to mentor'], sessionsPerMonth: 4, entitlements: [...MEMBER_ENTITLEMENTS, 'alerts.early', 'sessions.book', 'circles.priority', 'mentor.apply'] },
  { key: 'organisation', name: 'Organisation', priceRwf: 0, isFree: false, selfCheckout: false, order: 3, requiresVerification: false, eligibility: 'Employers, universities and partners', description: 'Seats for your team, invoiced. Price agreed with our team.', benefits: ['Professional membership seats for staff', 'Seat management', 'Invoice and bank transfer'], entitlements: [...MEMBER_ENTITLEMENTS, 'alerts.early', 'circles.priority'] },
];

const PILLARS = [
  { slug: 'finance-banking', name: 'Finance & Banking', kind: 'domain', colour: '#1E7F5C', icon: 'landmark', order: 1, description: 'Careers, skills and research in finance, banking, insurance and fintech.' },
  { slug: 'data-science-ai', name: 'Data Science & AI', kind: 'domain', colour: '#0F2E25', icon: 'cpu', order: 2, description: 'Data, analytics and artificial intelligence for African economies.' },
  { slug: 'entrepreneurship-innovation', name: 'Entrepreneurship & Innovation', kind: 'domain', colour: '#B0452A', icon: 'rocket', order: 3, description: 'Starting, growing and funding ventures.' },
  { slug: 'leadership-professional-excellence', name: 'Leadership & Professional Excellence', kind: 'domain', colour: '#4A5F57', icon: 'award', order: 4, description: 'Leadership, ethics and professional growth.' },
  { slug: 'opportunities', name: 'Opportunities', kind: 'service', colour: '#155A42', icon: 'briefcase', order: 5, description: 'Verified jobs, scholarships, fellowships and grants across every pillar.' },
  { slug: 'knowledge-research', name: 'Knowledge & Research', kind: 'service', colour: '#8A3520', icon: 'book-open', order: 6, description: 'Briefs, reports and research across every pillar.' },
];

const POINTS = [
  { action: 'event_attended', points: 10, description: 'Attended an event' },
  { action: 'circle_completed', points: 30, description: 'Completed a Circle' },
  { action: 'opportunity_submitted', points: 5, description: 'Shared an opportunity that was published' },
  { action: 'outcome_reported', points: 3, description: 'Reported an application outcome' },
  { action: 'profile_completed', points: 5, description: 'Completed your profile' },
  { action: 'feedback_given', points: 2, description: 'Gave event feedback' },
];

const PAGES = [
  { slug: 'about', title: 'About AGI Community', body: '<h2>Who we are</h2><p>AGI Community is the professional community of African Growth Insight Ltd., based in Kigali. We connect students and professionals with verified opportunities, practical learning and each other.</p><h2>Our vision</h2><p>An Africa where every young professional can find trusted opportunities and the skills to take them.</p><h2>Our mission</h2><p>We connect students and professionals in Africa with verified opportunities, practical learning and people who help them grow.</p>' },
  { slug: 'privacy', title: 'Privacy notice', body: '<p>This notice explains what personal data AGI Connect collects, why, how long we keep it and your rights under Rwanda\'s Law No. 058/2021 on the protection of personal data and privacy.</p><h2>Data controller</h2><p>African Growth Insight Ltd., Kigali. Registration and contact details: [FOUNDER TO CONFIRM]</p><h2>What we collect</h2><ul><li>Account details: name, email, password (stored only as a secure hash), phone if you add it.</li><li>Profile details you choose to add.</li><li>Payments: amount, method and reference. We never see or store your mobile money PIN or card number.</li><li>How you use the platform, to improve it and measure our goals.</li></ul><h2>Your rights</h2><p>You can download your data, correct it, object to processing and delete your account from Settings, Privacy.</p><h2>Retention</h2><p>See the retention schedule: [FOUNDER TO CONFIRM after legal review]</p><h2>Cross-border transfers</h2><p>[FOUNDER TO CONFIRM: hosting region and NCSA authorisation status]</p>' },
  { slug: 'terms', title: 'Terms of use', body: '<p>[FOUNDER TO CONFIRM: terms reviewed by a Rwandan lawyer]</p>' },
  { slug: 'code-of-conduct', title: 'Code of conduct', body: '<p>Be respectful and professional. Do not harass, spam or sell to members without consent. Do not share fraudulent opportunities. Report anything that feels wrong; our moderators review every report.</p><p>[FOUNDER TO CONFIRM final wording]</p>' },
  { slug: 'refunds', title: 'Refund policy', body: '<p>[FOUNDER TO CONFIRM: refund window and conditions]</p>' },
];

/**
 * Team section (About page). Roles come from the owner; names and photos are added in admin, Team.
 * Benjamin's card is prepared but hidden until the owner confirms his details. Created only when the table is empty.
 */
const TEAM = [
  { name: '[FOUNDER TO CONFIRM: name]', role: 'CEO and Economic Specialist', order: 1, published: true },
  { name: '[FOUNDER TO CONFIRM: name]', role: 'Tech Lead and AI Specialist', order: 2, published: true },
  { name: 'Benjamin [FOUNDER TO CONFIRM: full name]', role: '[FOUNDER TO CONFIRM: job title]', order: 3, published: false },
];

/** FAQ answers taken from the site's existing rules (tiers, payments, refunds, opportunity checks). Created only when empty. */
const FAQ = [
  { question: 'Is it free?', answer: 'Yes. Joining is free on the Explorer plan: the verified opportunities board, public events, open library resources and your own profile. Paid membership adds member events and Circles, the full library and recordings, introductions, certificates and a CPD record.', placements: ['home', 'membership'], order: 1 },
  { question: 'Who can join?', answer: 'Anyone can join for free. The Member plan is for students and graduates in their first two years of work, and we check eligibility before it starts. The Professional plan is for working professionals. Organisation membership is for employers, universities and partners.', placements: ['home', 'membership'], order: 2 },
  { question: 'How do I pay?', answer: 'With MTN MoMo or Airtel Money. You get a prompt on your phone, enter your PIN, and your membership starts straight away. A receipt arrives by email and in the app.', placements: ['home', 'membership'], order: 3 },
  { question: 'Can I get a refund?', answer: 'Yes, within the period set out in the refund policy (linked at the bottom of every page). Contact us and we will help.', placements: ['home', 'membership'], order: 4 },
  { question: 'How do you check opportunities?', answer: "A person on our team checks every listing before it appears: the link is on the organisation's own website, the organisation exists and can be contacted, the deadline and eligibility are confirmed on the official page, there is no application fee and nobody asks for bank or mobile money details. Listings from sources we know less well need a second check by another person. Each listing shows when it was checked, and you can report one that looks wrong.", placements: ['home', 'membership'], order: 5 },
  { question: 'What happens when my membership ends?', answer: 'We remind you 30, 7 and 1 days before. If you do not renew, your account stays open on the free Explorer plan and you keep your certificates.', placements: ['membership'], order: 6 },
  { question: 'Can my employer pay?', answer: 'Yes. Organisation membership covers several staff and is invoiced. Use the contact form.', placements: ['membership'], order: 7 },
];

async function reference() {
  for (const t of TIERS) await prisma.membershipTier.upsert({ where: { key: t.key }, create: t, update: {} });
  for (const p of PILLARS) await prisma.pillar.upsert({ where: { slug: p.slug }, create: p, update: {} });
  for (const r of POINTS) await prisma.pointsRule.upsert({ where: { action: r.action }, create: r, update: {} });
  for (const p of PAGES) await prisma.page.upsert({ where: { slug: p.slug }, create: { ...p, status: 'published' }, update: {} });
  if ((await prisma.teamMember.count()) === 0) await prisma.teamMember.createMany({ data: TEAM });
  if ((await prisma.faqItem.count()) === 0) await prisma.faqItem.createMany({ data: FAQ });
  console.log('Reference data ready: tiers, pillars, points rules, legal pages, team roles and FAQ.');
}

/**
 * The first Super Administrators, from SEED_SUPER_ADMIN_EMAIL (one address, or several separated by commas).
 * An address that already has an account (the person signed up on the site) gets the role. An unknown address gets
 * a new account with a one-time password printed here, except on Vercel, where build logs are shared: there the
 * person signs up first and the next deploy grants the role. Safe to repeat: a role is only added once.
 */
async function superAdmin() {
  const emails = (process.env.SEED_SUPER_ADMIN_EMAIL ?? '').split(',').map((e) => e.trim().toLowerCase()).filter(Boolean);
  for (const email of emails) {
    const exists = await prisma.user.findUnique({ where: { email }, include: { roles: true } });
    if (exists) {
      if (exists.roles.some((r) => r.role === 'super_admin' && !r.scopeId)) continue;
      await prisma.userRole.create({ data: { userId: exists.id, role: 'super_admin', reason: 'Initial setup (SEED_SUPER_ADMIN_EMAIL)' } });
      await prisma.auditLog.create({ data: { actorId: null, action: 'role.grant', entity: 'user', entityId: exists.id, after: { role: 'super_admin', reason: 'Initial setup (SEED_SUPER_ADMIN_EMAIL)' } } });
      console.log(`Super Administrator role given to the account ${email}. Sign in and set up two-factor authentication to open the admin area.`);
      continue;
    }
    if (process.env.VERCEL) {
      console.log(`No account yet for ${email}: sign up on the site with this address, then redeploy to give it the Super Administrator role.`);
      continue;
    }
    const password = randomBytes(12).toString('base64url');
    const u = await prisma.user.create({
      data: {
        email,
        emailVerifiedAt: new Date(),
        passwordHash: await hash(password),
        profile: { create: { firstName: 'Super', lastName: 'Administrator', onboardingCompletedAt: new Date() } },
        roles: { create: { role: 'super_admin', reason: 'Initial setup' } },
      },
    });
    console.log(`Super Administrator ${u.email} created. One-time password: ${password}`);
    console.log('Sign in, set up two-factor authentication at once, and change this password.');
  }
}

async function demo() {
  if (config().NODE_ENV === 'production' && !config().DEMO_MODE) throw new Error('Demo data is never loaded in production (only in a DEMO_MODE deployment)');
  const pass = await hash('demo-password-2026');
  const pillars = await prisma.pillar.findMany();
  const pid = (slug: string) => pillars.find((p) => p.slug === slug)!.id;
  const tier = async (key: string) => (await prisma.membershipTier.findUniqueOrThrow({ where: { key } })).id;
  const year = new Date();
  year.setUTCFullYear(year.getUTCFullYear() + 1);

  const mk = async (email: string, firstName: string, lastName: string, extra: Record<string, unknown> = {}, tierKey = 'explorer', roles: string[] = []) => {
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) return existing;
    return prisma.user.create({
      data: {
        email,
        emailVerifiedAt: new Date(),
        passwordHash: pass,
        profile: { create: { firstName, lastName, onboardingCompletedAt: new Date(), cocAcceptedAt: new Date(), pillarIds: [pid('data-science-ai')], country: 'Rwanda', city: 'Kigali', ...extra } },
        memberships: { create: [{ tierId: await tier('explorer'), source: 'signup', startAt: new Date() }, ...(tierKey !== 'explorer' ? [{ tierId: await tier(tierKey), source: 'grant', grantReason: 'Demo data', startAt: new Date(), endAt: year }] : [])] },
        roles: { create: roles.map((role) => ({ role, reason: 'Demo data' })) },
      },
    });
  };

  // Staff accounts need two-factor. The demo secret is printed so a developer can add it to an authenticator app.
  const demoSecret = 'JBSWY3DPEHPK3PXP';
  const admin = await mk('admin@demo.agi.example', 'Aline', 'Mukamana', { headline: 'Programme administrator' }, 'professional', ['super_admin']);
  await prisma.user.update({ where: { id: admin.id }, data: { totpSecret: encrypt(demoSecret), totpEnabledAt: new Date() } });
  const editor = await mk('editor@demo.agi.example', 'Eric', 'Habimana', { headline: 'Opportunities editor' }, 'professional', ['opportunities_editor']);
  await prisma.user.update({ where: { id: editor.id }, data: { totpSecret: encrypt(demoSecret), totpEnabledAt: new Date() } });
  // AGI Learn instructor (Phase 3): builds and grades only the courses they are assigned to.
  const instructor = await mk('instructor@demo.agi.example', 'Patrick', 'Mugisha', { headline: 'Course instructor (demo)' }, 'explorer', ['instructor']);
  await prisma.user.update({ where: { id: instructor.id }, data: { totpSecret: encrypt(demoSecret), totpEnabledAt: new Date() } });
  await mk('student@demo.agi.example', 'Grace', 'Uwimana', { careerStage: 'student', skills: ['Python', 'Statistics'], graduationYear: new Date().getUTCFullYear() + 1, directoryVisible: true, openToIntros: true, introTopics: ['Data careers'] });
  await mk('pro@demo.agi.example', 'Jean', 'Niyonzima', { careerStage: 'professional', headline: 'Risk analyst', organisation: 'Example Bank', skills: ['Credit risk', 'SQL'], pillarIds: [pid('finance-banking'), pid('data-science-ai')], directoryVisible: true, openToIntros: true, introTopics: ['Banking careers', 'Risk'] }, 'professional');
  await mk('member@demo.agi.example', 'Diane', 'Ingabire', { careerStage: 'graduate', graduationYear: new Date().getUTCFullYear() - 1, skills: ['Excel', 'Accounting'], pillarIds: [pid('finance-banking')], directoryVisible: true }, 'member');
  console.log(`Demo users created (password demo-password-2026). Staff two-factor secret: ${demoSecret}`);

  await prisma.institutionDomain.upsert({ where: { domain: 'students.example.ac.rw' }, create: { domain: 'students.example.ac.rw', institutionName: 'Example University (demo)' }, update: {} });
  const org = await prisma.organisation.upsert({ where: { slug: 'example-bank-demo' }, create: { name: 'Example Bank (demo)', slug: 'example-bank-demo', types: ['employer', 'sponsor'], status: 'active', website: 'https://bank.example.com', confirmedDomains: ['bank.example.com'], logoPermission: true, seatLimit: 10, seatTierKey: 'professional' }, update: {} });

  const day = 86400_000;
  const d = (n: number) => new Date(Date.now() + n * day);
  const opps = [
    { title: 'Graduate trainee programme in retail banking', organisationName: 'Example Bank (demo)', type: 'job', pillarIds: [pid('finance-banking')], level: 'entry', officialUrl: 'https://bank.example.com/careers/graduate', description: 'A 12-month rotation across branches, credit and operations for recent graduates.', deadline: d(20), organisationId: org.id, sourceTrustLevel: 1 },
    { title: 'Data science fellowship for African graduates', organisationName: 'Example Foundation (demo)', type: 'fellowship', pillarIds: [pid('data-science-ai')], level: 'entry', officialUrl: 'https://foundation.example.org/fellowship', description: 'Six months of applied machine learning projects with mentors. Remote.', remote: true, deadline: d(9), sourceTrustLevel: 2 },
    { title: 'Seed grant for climate-smart agriculture start-ups', organisationName: 'Example Fund (demo)', type: 'grant', pillarIds: [pid('entrepreneurship-innovation')], level: 'any', officialUrl: 'https://fund.example.org/grants', description: 'Grants for early-stage ventures in East Africa.', rolling: true, sourceTrustLevel: 2 },
  ];
  for (const [i, o] of opps.entries()) {
    const slug = `demo-opportunity-${i + 1}`;
    if (await prisma.opportunity.findUnique({ where: { slug } })) continue;
    await prisma.opportunity.create({ data: { ...o, slug, deadline: o.deadline ? new Date(o.deadline.toISOString().slice(0, 10)) : null, status: 'published', checklist: Object.fromEntries(['official_domain', 'organisation_exists', 'deadline_confirmed', 'eligibility_confirmed', 'no_fee', 'no_payment_details', 'proper_contact'].map((k) => [k, true])), verifiedAt: new Date(), verifiedBy: editor.id, publishedAt: new Date(), submittedBy: editor.id, submittedVia: 'staff' } });
  }
  await prisma.opportunity.upsert({ where: { slug: 'demo-submitted-1' }, create: { slug: 'demo-submitted-1', title: 'Online data entry job, pay processing fee to start', organisationName: 'Unknown', type: 'job', officialUrl: 'https://bit.ly/x', description: 'Send money to 0781234567 for the processing fee and start today.', status: 'submitted', sourceTrustLevel: 3, redFlags: [{ rule: 'keyword:processing fee', description: 'Asks for a processing fee' }], submittedVia: 'member' }, update: {} });

  // Demo events start at a rounded Kigali time (UTC+2), never on a Sunday or a year-end public holiday.
  const kigaliAt = (n: number, hh: number, mm = 0) => {
    const base = d(n);
    let at = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), base.getUTCDate(), hh - 2, mm));
    while (at.getUTCDay() === 0 || ['12-25', '12-26', '01-01', '01-02'].includes(at.toISOString().slice(5, 10))) at = new Date(at.getTime() + day);
    return at;
  };
  const webinarAt = kigaliAt(3, 17, 30);
  const roundtableAt = kigaliAt(10, 10);
  const workshopAt = kigaliAt(14, 14);
  const evs = [
    { slug: 'demo-webinar-careers-in-data', title: 'Careers in data: a practical start', type: 'webinar', startsAt: webinarAt, endsAt: new Date(webinarAt.getTime() + 90 * 60_000), videoUrl: 'https://meet.example.com/agi-demo', capacity: 200, audience: 'public', cpdMinutes: 90, pillarIds: [pid('data-science-ai')] },
    { slug: 'demo-roundtable-credit-risk', title: 'Roundtable: credit risk in a digital economy', type: 'physical', startsAt: roundtableAt, endsAt: new Date(roundtableAt.getTime() + 2 * 3600_000), venue: 'Kigali (venue to be confirmed)', capacity: 2, audience: 'members', cpdMinutes: 120, pillarIds: [pid('finance-banking')] },
    { slug: 'demo-paid-workshop', title: 'Workshop: financial modelling basics', type: 'hybrid', startsAt: workshopAt, endsAt: new Date(workshopAt.getTime() + 3 * 3600_000), venue: 'Kigali', videoUrl: 'https://meet.example.com/agi-workshop', capacity: 40, audience: 'public', priceRwf: 5000, cpdMinutes: 180, pillarIds: [pid('finance-banking')] },
  ];
  for (const e of evs) {
    const existing = await prisma.event.findUnique({ where: { slug: e.slug }, select: { startsAt: true } });
    // A demo event that has not started yet moves to the rounded time; one that already ran keeps its history.
    const update = existing && existing.startsAt > new Date() ? { startsAt: e.startsAt, endsAt: e.endsAt } : {};
    await prisma.event.upsert({ where: { slug: e.slug }, create: { ...e, status: 'published', summary: 'Demo event for development and testing.', description: 'This is demo content for development and testing only.', createdBy: admin.id }, update });
  }

  const res = [
    { slug: 'demo-brief-mobile-money', title: 'Knowledge brief: mobile money and savings', type: 'knowledge_brief', accessLevel: 'public', licence: 'CC BY 4.0', pillarIds: [pid('finance-banking')], tags: ['mobile money', 'savings'], url: 'https://example.org/brief.pdf' },
    { slug: 'demo-recording-careers-in-data', title: 'Recording: careers in data (last cohort)', type: 'recording', accessLevel: 'member', licence: 'AGI members only', pillarIds: [pid('data-science-ai')], tags: ['careers', 'data'], url: 'https://video.example.com/recording' },
  ];
  for (const r of res) await prisma.resource.upsert({ where: { slug: r.slug }, create: { ...r, status: 'published', summary: 'Demo resource for development and testing.', publishedOn: new Date() }, update: {} });

  await prisma.circle.upsert({
    where: { slug: 'demo-circle-python-for-finance' },
    create: { slug: 'demo-circle-python-for-finance', title: 'Python for finance', topic: 'Automating analysis with Python', pillarId: pid('data-science-ai'), capacity: 12, joinMode: 'open', status: 'open', startsOn: d(7), endsOn: d(63), schedule: 'Thursdays 18:00 Kigali, 8 weeks', leadUserId: admin.id },
    update: {},
  });
  await prisma.newsArticle.upsert({ where: { slug: 'demo-welcome' }, create: { slug: 'demo-welcome', title: 'Welcome to AGI Connect', summary: 'A first look at the new platform.', body: '<p>Demo article for development.</p>', status: 'published', publishAt: new Date() }, update: {} });
  // The AGI Learn Demo course, for testing every lesson type (A-30).
  const demoCourse = await createDemoCourse(prisma, null);
  // The demo instructor teaches the Demo course, so the instructor view has something to show.
  await prisma.courseInstructor.upsert({ where: { courseId_userId: { courseId: demoCourse.id, userId: instructor.id } }, create: { courseId: demoCourse.id, userId: instructor.id }, update: {} });
  console.log('Demo opportunities, events, resources, a Circle, an organisation and the AGI Learn Demo course created.');
}

/** Creates the pilot course as a draft once. Staff review and publish it in Admin > Courses; the seed never changes it afterwards. */
async function pilotCourse() {
  if (await prisma.course.findUnique({ where: { slug: PILOT_COURSE.slug } })) return;
  const { lessons, questions, pillarSlug, ...course } = PILOT_COURSE;
  const pillar = await prisma.pillar.findUnique({ where: { slug: pillarSlug } });
  const c = await prisma.course.create({
    data: {
      ...course,
      status: 'draft',
      pillarIds: pillar ? [pillar.id] : [],
      questions: { create: questions.map((q, i) => ({ ...q, order: i + 1 })) },
    },
  });
  // AGI Learn: lessons sit in modules. The pilot has one.
  const mod = await prisma.courseModule.create({ data: { courseId: c.id, title: 'Lessons', order: 0 } });
  await prisma.courseLesson.createMany({ data: lessons.map((l, i) => ({ ...l, order: i + 1, courseId: c.id, moduleId: mod.id })) });
}

async function completeness() {
  const { profileCompleteness } = await import('@agi/shared');
  for (const p of await prisma.memberProfile.findMany()) {
    await prisma.memberProfile.update({ where: { userId: p.userId }, data: { completeness: profileCompleteness(p as unknown as Record<string, unknown>).score } });
  }
}

async function main() {
  await reference();
  await superAdmin();
  await pilotCourse();
  if (process.env.SEED_DEMO === 'true') await demo();
  await completeness();
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

