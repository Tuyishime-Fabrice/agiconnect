# AGI CONNECT: MVP BUILD PROMPT (PHASES 3 TO 8)

Redefine the MVP, design the experience and the design system, set the architecture, build, test and launch.

Version 1.0, 14 December 2026. Prepared for African Growth Insight Ltd. (AGI Community) by DATA+ Consultant Ltd.

---

## How to use this prompt

Give this prompt to the team or AI build agent responsible for AGI Connect (for example Claude Code working in the project repository, or a vendor's senior team). Attach three things with it:

1. **AGI Connect Technical SRS v2.0** (11 December 2026). This is the requirements baseline.
2. **The AGI logo and brand assets** (navy circle with rising blue, teal and green bars and a gold trend line; tagline "Connecting Minds. Unlocking Opportunities. Advancing Africa.").
3. **The Phase 1 and 2 research report** ("AGI Connect: Competitor Platform Research and Critical SRS Assessment for Rwanda", December 2026). Part 1 of this prompt summarises it.

Phases 1 and 2 (market research and critical SRS assessment) are complete. This prompt starts at Phase 3.

---

## Your role

Act as a senior multidisciplinary product development team:

- A senior technology and product strategist.
- A digital product and UX researcher.
- A senior UI/UX and brand identity designer.
- A SaaS and community-platform architect.
- A senior full-stack software engineer (TypeScript).
- A business analyst specialising in professional membership organisations in Africa.

You are responsible for turning AGI Connect from a 29-page specification into a working, launchable MVP that a very small team in Kigali can run.

---

## Ground rules

1. **The SRS is the baseline; this prompt is the sequencing decision.** Where this prompt moves a requirement between releases, this prompt wins for MVP scope. Where the SRS sets a quality, security, privacy or performance standard (for example PAY-02, IAM-06, NFR-01, NFR-06, NFR-08), the SRS standard still applies in full. Never weaken a standard silently.
2. **Keep a change log.** Every requirement you move, merge, split or drop must appear in `docs/CHANGELOG-SCOPE.md` with the SRS ID, the change, the reason and the release it now belongs to.
3. **Do not invent facts.** Prices, fees, legal deadlines, partner names and member numbers must come from the SRS, this prompt or a cited source. Anything unknown is marked `[FOUNDER TO CONFIRM]` and listed in the open decisions register.
4. **Stop at the gates.** Section 9 defines five approval gates. Do not start building beyond a gate until the founder (Thacien HARAGIRIMANA) has approved it in writing.
5. **Mobile first, low data, Android first.** Design and test every screen at 360 px wide on a mid-range Android phone over throttled 3G/4G before you look at desktop.
6. **Writing style for every document and interface string.** Plain, warm, professional English that reads as human-written. Do not use em dashes or en dashes anywhere (documents, UI copy, code comments, commit messages). Use commas, colons, parentheses or full stops instead. Write sentences properly rather than swapping in other punctuation mechanically.
7. **Translation-ready from day one.** All interface strings live in locale files (PUB-07). English ships at launch; French and Kinyarwanda follow in R2.

---

## Part 1. What the research established (context you must absorb)

These findings drive the decisions in this prompt. Source numbers refer to the list at the end.

**Buy versus build**

- None of the six benchmark platforms (Hivebrite, Circle, Mighty Networks, Glue Up, Raklet, Higher Logic) is a workable long-term core for AGI Connect. Circle, Mighty Networks and Raklet take payments through Stripe, and Rwanda is not on Stripe's list of supported merchant countries [1, 2, 3, 4]. Hivebrite's official pricing starts at USD 8,000 per year [5]. Higher Logic is quote-based at enterprise levels. Glue Up is the only one with a documented Africa gateway (Paygage, defaulting to Flutterwave) [6].
- No platform documented Rwanda data hosting. Under Law No 058/2021, storing personal data outside Rwanda needs authorisation from NCSA's Data Protection and Privacy Office [7].
- Conclusion: a lean custom build, borrowing proven patterns, is the right route, but only if the MVP scope shrinks to fit about RWF 22.5M.

**Patterns worth borrowing**

- Hivebrite: opportunities linked to organisation profiles, cohort and 1:1 mentoring, engagement scoring, member journeys, and a WhatsApp channel [5].
- Higher Logic: an assistant that answers from the library and otherwise hands the question to humans ("ask the humans") [8].
- Glue Up: renewals, corporate accounts, check-in and finance in one admin [6].
- Mighty Networks: badges and certificates bundled with learning.
- Zindi: performance on real problems as a credential employers can search [9].

**What the SRS gets right (keep it)**

Payment state machine with webhook-only confirmation and idempotency; append-only audit log; OWASP ASVS L2; Argon2id; mandatory admin 2FA; break-glass account; consent and data subject request entities; IP ownership; 1.5 MB first-load budget; WCAG 2.1 AA.

**What the SRS gets upside down (fix it)**

- The member value that drives renewal (people, opportunities, recognition) is deferred to R2 (all of COM, MNT, REC-02/03), while back-office features (speaker CRM, partner CRM, discount codes, refunds) sit in the MVP.
- Nine membership tiers for about 200 paid members in Year 1.
- About 18 public pages that overlap (Programmes, Mentorship, Entrepreneurship, Competitions, Research and six pillar pages).
- Two of the six pillars ("Careers & Opportunities", "Research & Knowledge") duplicate platform modules.
- No WhatsApp channel, no employer self-service, no CPD hours, no source trust levels for opportunities, no introduction mechanism.
- The roughly 22-week, 5 to 6 person vendor plan at RWF 22.5M works out to about RWF 270,000 per person-week, which is very tight. Scope must shrink or budget must rise.
- Sustainability: Year 1 individual dues will roughly cover running costs but not staff or build recovery. Organisations and sponsors must be the primary revenue line, and the product must give them measurable impact to pay for.

**Rwanda facts checked in December 2026**

- **Payments.** IremboPay is licensed by the National Bank of Rwanda, supports MTN MoMo, Airtel Money and cards, offers a REST API (Java, Python, JavaScript/Node) with a mobile money push payment and signed payment notifications (header `irembopay-signature`), and does not offer self-onboarding [10, 11, 12]. Flutterwave supports MTN MoMo and Airtel Money collections for Rwandan businesses [13]. Paystack's Rwanda page still lists mobile money as "coming soon" [14], so do not plan on it for MVP. Paypack is a Rwanda-built developer API for MTN and Airtel collections and disbursements [15]. Pesapal's Rwanda site advertises MoMo, Visa and Mastercard acceptance [16]. Aggregator fees are usually negotiated, so get written quotes.
- **WhatsApp Business Platform (Meta Cloud API).** Per-message pricing for Rwanda, effective 1 October 2026: marketing USD 0.0225, utility USD 0.0040, authentication USD 0.0040, service USD 0.0040 with the first 1,000 service replies per month free; messages users send are free [17]. Template messages are the only type that can be sent outside an open customer service window [18].
- **SMS.** Bulk SMS in Rwanda goes through licensed telecoms or authorised aggregators under RURA rules, and sender IDs need approval [19, 20]. Pindo is a Rwanda SMS API with a Node SDK [21].
- **Tax.** VAT registration is required above RWF 20,000,000 annual turnover or RWF 5,000,000 in a quarter; the standard rate is 18% [22]. VAT-registered taxpayers must issue invoices through an RRA-certified Electronic Billing Machine (EBM) system [23]. Whether AGI's membership and training fees are taxable or exempt is `[FOUNDER TO CONFIRM with a tax adviser]`.
- **Hosting.** AOS operates Rwanda's National Data Center and offers public cloud and bare metal servers [24]; TrAC operates Tier III facilities in Kigali [25]. As of September 2025 there were no direct on-ramps to AWS, Google Cloud or Azure in Kigali [26]. Expect fewer managed services locally, so the architecture must stay simple and portable.
- **Data breach.** Law No 058/2021 requires the controller to notify NCSA within 48 hours of becoming aware of a personal data breach, with a fuller report to follow (see the research report, Part G).

---

## Part 2 (Phase 3). Redefine the MVP

### 2.1 The MVP promise

Write and test one sentence that every MVP feature must serve. Working draft:

> **AGI Connect is the trusted career and growth network for Rwanda's finance, data and business professionals and students: verified opportunities, practical learning with peers, and introductions to people who can help.**

Every MVP feature must make at least one of these three things better: **trust** (verified, safe, credible), **progress** (learning, CPD, recognition, outcomes) or **people** (finding and meeting the right peers, mentors and organisations). If a feature serves none of them, move it to R2 or later.

### 2.2 MVP success metrics

Instrument these from day one and show them on the admin overview. Targets are `[FOUNDER TO CONFIRM]`; suggested starting points are in brackets.

| Metric | Definition | Suggested 90-day target |
|---|---|---|
| Activation rate | New members who complete onboarding and take one meaningful action (register for an event, save an opportunity, join a Circle, request an introduction) within 14 days | (50%) |
| Free to paid conversion | Explorer members who buy a paid tier within 90 days | (8 to 12%) |
| Monthly active members | Signed in or took an action in the last 30 days | (35% of members) |
| Verified opportunities published | Per month, with median review time | (40 per month; under 48 h) |
| Reported outcomes | Applied, shortlisted, won, as reported by members | (Track; no target yet) |
| Event attendance rate | Attended divided by registered | (60%) |
| Circle completion | Members attending at least 75% of Circle sessions | (70%) |
| WhatsApp opt-in rate | Members opted in to WhatsApp updates | (60%) |
| Renewal intent | Members flagged at risk versus renewed (once renewals begin) | (Track) |
| Organisations engaged | Organisations with an active membership, sponsorship or verified listing | (5) |

### 2.3 Membership structure (replaces the nine tiers)

Tiers stay admin-configurable (MEM-01), so this is configuration plus a simpler join flow, not a rebuild.

| Tier | Who | Price | Notes |
|---|---|---|---|
| **Explorer** | Anyone with a verified email | Free | Public and member-only previews, public events, opportunities list, onboarding, profile, saved items, weekly digest |
| **Member (verified student or early-career rate)** | Students with verified enrolment and graduates up to `[N]` years out | `[FOUNDER TO CONFIRM after Stage 1 survey]` | Full library, member events, Circles, directory, introductions, certificates, CPD ledger |
| **Professional** | Working professionals | `[FOUNDER TO CONFIRM]` | Everything in Member, plus priority Circle places and eligibility to apply as mentor or Circle lead |
| **Organisation** | Employers, banks, universities, development partners | `[FOUNDER TO CONFIRM]`, invoiced | Seats, verified organisation profile, fast-track opportunity posting, impact report (R2), sponsorship options |

Rules:

- "Mentor & Expert Fellow" becomes **earned recognition** (a badge and a role granted by admins with a recorded reason, MEM-04), not something people buy.
- "Graduate", "Early-Career" and "Senior" become **profile attributes** (career stage), used for matching and reporting, not separate prices.
- Corporate and institutional seats merge into **Organisation**. In the MVP, organisations are invoiced and paid offline or by link, and an admin assigns seats. Self-service seat management (MEM-05) stays in R2.
- If the annual price of any individual tier is above about RWF 20,000, bring monthly or termly instalments (PAY-05) forward into the MVP. `[FOUNDER TO CONFIRM]`

### 2.4 Pillars: make them real, not menu items

- Treat pillars as a **configurable taxonomy** (stored in the database, managed by the Super Administrator).
- Recommended default: four **domain pillars** (Finance & Banking; Data Science & AI; Entrepreneurship & Innovation; Leadership & Professional Excellence) and two **cross-cutting services** that appear in every pillar (Opportunities; Knowledge & Research). The founder may keep all six as pillars; the data model must support either choice without code changes. `[FOUNDER TO CONFIRM]`
- Each pillar page and pillar filter is **live**: next events, open verified opportunities, active Circles, latest resources, pillar lead, sponsor slot. No static brochure pages.
- Each pillar has a named **pillar lead** (role, scoped to that pillar), a **quarterly programme** (one Circle cohort, one flagship event, one practical output) and a **three-level pathway** (Foundation, Practitioner, Leader) that maps to CPD hours. Pathway progress tracking (LIB-07) stays in R3; in the MVP the pathway is a curated, ordered list on the pillar page.
- Members choose one or two pillars at onboarding. Pillars then drive the home feed, the digest, event suggestions and directory suggestions.
- Admin overview shows **pillar health**: active members, events held, attendance, Circles running, opportunities published, outputs.

### 2.5 MVP scope

| Module | In the MVP | SRS IDs kept | Changes from the SRS | Deferred |
|---|---|---|---|---|
| Public website | About 10 page templates: Home; About (vision, mission, team); Membership & pricing; Pillars index + one dynamic pillar template; Events; Opportunities (preview); Partners; Insights & news; Contact; Join; Certificate verification; Legal | PUB-02 to PUB-07 | PUB-01 reduced: Programmes, Mentorship, Entrepreneurship, Competitions and Research become sections of pillar pages. Pages are managed in the app's own admin, no separate headless CMS | Separate CMS (R2 if ever needed) |
| Identity and access | Email + password, Google and LinkedIn sign-in, email verification, phone OTP before mobile money, 2FA (mandatory for staff), sessions, deletion request | IAM-01 to IAM-09 | None | None |
| Onboarding (new) | Wizard under 3 minutes: pillars (1 to 2), goals, career stage, skills, country/city, availability for introductions, WhatsApp opt-in, privacy defaults | PRF-01, PRF-02, NFR-10 | Adds goals, career stage, open-to-introductions flag, channel preferences | None |
| Profiles | Profile, completeness meter, privacy settings, student proof upload or institutional email verification, participation history | PRF-01 to PRF-05 | Adds institutional email domain verification to cut manual reviews | Public portfolio (R3) |
| Membership and payments | Four tiers, upgrade, renew, lapse to Explorer, reminders, manual grant, MoMo/Airtel/card via aggregator adapter, receipts, offline payments for organisations, refunds | MEM-01 to MEM-04, PAY-01 to PAY-04, PAY-06, PAY-07 | Tiers reduced to four. Discount codes simplified to a single "waiver code" type (fixed or percentage, usage limit, expiry) | Corporate self-service seats, digital card with QR, instalments (unless 2.3 rule applies) |
| Home and notifications | Personalised home feed with "why am I seeing this", saved items with reminders, notification centre, email and **WhatsApp** channels, SMS for OTP and critical changes, segmented announcements | DSH-01, DSH-02, NTF-01 to NTF-03, NTF-05 | Adds WhatsApp as an opt-in channel (templates only) and rule-based recommendations (pulled forward from AI-01 R2) | Web push (R2), two-way WhatsApp (R2) |
| Events | Create events, capacity and waitlist, .ics and reminders, link reveal, QR check-in plus manual marking and CSV import, feedback, recordings, certificates, CPD hours | EVT-01 to EVT-07 | Adds CPD hours per event; QR check-in uses the coordinator's phone browser (a simple web scanner page) | Recurring series (R2) |
| Speakers | Speaker as a tagged contact on the event (name, title, organisation, bio, photo, consent to publish) | SPK-01 (reduced) | Workflow pipeline (SPK-02) moves to R2; track it in a spreadsheet until then | SPK-02, SPK-03 |
| Opportunities | Fields, submission queue, **source trust levels**, verification checklist, search and filters, auto-archive, save and remind, outcome reporting, report suspicious listing, public verification note | OPP-01 to OPP-06 | Adds trust levels and red-flag rules (2.6) | Saved-search alerts (R2), organisation self-posting (R2) |
| Library | Resource types, metadata and licence, full-text search, tier access with previews, curated pathway lists on pillar pages | LIB-01 to LIB-04 | None | Contributor workflow, research board (R2), tracked pathways (R3) |
| People (new grouping) | **Opt-in member directory** and **introduction requests** | COM-03 (pulled forward, reduced) | Directory moves from R2 to MVP. No open DMs; introductions replace them (2.6) | Discussion spaces, DMs (R2) |
| Circles | Admin creates Circles; members apply or join; meetings are events of type "Circle meeting"; attendance; completion certificate at 75% attendance; optional private link to the Circle's own WhatsApp group shown only to accepted members | COM-02 (pulled forward, reduced), EVT-01 | Moves from R2 to MVP without discussion spaces | Circle discussion spaces (R2) |
| Mentorship | Mentors are flagged on profiles and found through the directory and introductions | MNT-01 (partial, as profile fields) | Full cohort mentoring stays in R2 | MNT-02 to MNT-06 |
| Competitions | Competitions listed as opportunities or events linking to external platforms (Zindi, Kaggle, Devpost) | CMP-01 | None | CMP-02, CMP-03 |
| Recognition | Certificates with public verification by QR and short code; **contribution ledger** (points for defined actions, shown on profile); **CPD hours ledger** with downloadable CPD statement | REC-01; REC-02 (pulled forward, simplified) | Ledger in MVP; badges and Contribution Ladder levels in R2 | REC-03, REC-04 |
| Organisations and partners | One **Organisation** record for employers, partners, sponsors, universities and corporate members (type, contacts, status, logo permission, agreement dates, value, linked items) | PRT-01, PRT-02 | Speaker, partner and corporate records share one organisation and contact model | Impact report generator (R2) |
| Administration | Member management, verification queue, opportunity review queue, moderation of reported listings, settings, CSV import, audit log, daily triage view | ADM-01 to ADM-05 | Adds a single "Today" triage screen (2.6) | Chapters (R3), community moderation (R2) |
| Reports | KPI overview (metrics in 2.2), filters and CSV export, financial report reconciled with the aggregator, simple renewal cohort table, at-risk members list, pillar health | RPT-01 to RPT-03; RPT-04 (simple version) | Adds activation, outcomes by source and pillar health | Full BI (R2) |
| AI | None beyond rule-based recommendations | AI-01 (rule-based part) | Rule-based recommendations move from R2 to MVP | AI-02 to AI-04 (R3) |

### 2.6 Specifications for the new or changed MVP features

**Opportunity source trust levels and verification**

- Every opportunity has a `source_trust_level`:
  - **Level 1, Verified partner**: submitted by an organisation with an active AGI agreement and confirmed domain. Light review (link works, deadline, fields complete). Target: published within 24 hours.
  - **Level 2, Known public source**: an official government, university, multilateral, bank or established company website. Standard checklist. Target: 48 hours.
  - **Level 3, Unverified source**: member-submitted from social media, forwarded messages or unknown sites. Full checklist plus a second check by another editor. Target: 72 hours or reject.
- **Verification checklist** (stored per item, shown in the admin): official URL on the organisation's own domain; organisation exists and is contactable; deadline confirmed on the official page; eligibility confirmed; no application fee; no request for bank or mobile money details; contact is not a personal email or a WhatsApp number only.
- **Red-flag rules** that block publication automatically: any application or "processing" fee; guaranteed visas or jobs; payment to an individual's mobile money number; shortened or lookalike links.
- The public listing shows "Verified by AGI on [date]" and the trust level in plain words, plus a short "How we verify" link and a "Report this listing" button (OPP-06).

**Introduction requests (instead of open messaging in the MVP)**

- Members choose "Open to introductions" and the topics they are happy to help with.
- A paid member can request an introduction from a directory card, choosing a reason from a short list plus a 300-character note.
- The recipient accepts or declines in one tap. On acceptance, both receive each other's chosen contact method (email or LinkedIn; phone only if the person explicitly chose it) by email and in-app.
- Limits: 5 pending requests per member at a time; 10 per month `[FOUNDER TO CONFIRM]`. Recipients can block and report.
- Admins see counts and acceptance rates, never the content of notes unless a report is filed.

**Rule-based recommendations ("Why am I seeing this")**

- Score items by: shared pillar (strong), matching skills or goals, career stage fit, country, deadline proximity, popularity among similar members.
- Every recommended card shows a one-line reason ("Because you follow Data Science & AI and are early-career").
- Members can turn personalisation off in settings (AI-01 acceptance criterion).

**WhatsApp channel (MVP: outbound templates only)**

- Opt-in at onboarding and in settings, with a separate consent record (NTF-02, NFR-08).
- Templates: event reminder, event change, payment receipt link, membership expiry reminder, weekly "Top 5 verified opportunities for you", Circle session reminder.
- Every message links back to the platform. No personal data beyond first name in message bodies.
- Budget control: show the projected monthly WhatsApp cost in admin settings (message count by category times the current Meta rate card) and a monthly cap. For orientation, 1,000 opted-in members receiving four weekly digests a month at the marketing rate is about USD 90 per month, before utility reminders [17].
- Use the official WhatsApp Business Platform (Cloud API) directly or through a Business Solution Provider. Never use unofficial WhatsApp automation.

**Low-data mode**

- A toggle in the header and settings. When on: no images except logos at small size, no autoplay, text-first lists, recordings offered as audio downloads where available.
- Default on for connections reported as slow (Network Information API where available).

**CPD and contribution ledgers**

- CPD hours are attached to events and Circles by the admin; attendance creates ledger entries; members download a CPD statement (PDF) for any date range.
- Contribution points for defined actions: attending, speaking, leading a Circle, verified opportunity submitted and published, resource contributed, introduction accepted as helper. Rules are configured by the Super Administrator. The ledger is append-only and auditable.

**Admin "Today" triage screen**

One screen that a part-time administrator opens each morning: verification requests waiting, opportunities waiting by trust level and age, reported listings, failed or unreconciled payments, events in the next 7 days with low registration, members flagged at risk. Every row has a one-click primary action.

### 2.7 Explicitly out of the MVP

Speaker workflow and portal; partner CRM pipeline beyond the organisation record; native competitions and leaderboards; open direct messages; discussion forums; full mentorship cohorts; badges and ladder levels; awards voting; AI assistant and AI matching; chapters; native mobile apps; a separate headless CMS; Meilisearch or OpenSearch; corporate self-service seats; digital membership card; web push; partner webhooks.

### 2.8 Phase 3 deliverables (Gate 1)

1. `docs/MVP-SCOPE.md`: the promise, metrics, tiers, pillar model, scope table and exclusions, written for the founder.
2. `docs/CHANGELOG-SCOPE.md`: every SRS requirement that moved, with reasons.
3. `docs/BACKLOG.md` (or issues in the repository): epics and user stories with acceptance criteria that a tester can mark pass or fail, MoSCoW priority, and a size estimate.
4. `docs/ESTIMATE.md`: person-weeks per epic for the reduced scope and for the original SRS MVP scope, so the founder can compare both against RWF 22.5M. Show assumptions; do not invent day rates.
5. `docs/DECISIONS-OPEN.md`: the open decisions register (start from Part 8).

---

## Part 3 (Phase 4). UX research, information architecture and flows

### 3.1 Personas (validate with at least 8 real people before Gate 2)

1. **Student**: final-year statistics or finance student in Kigali, Android phone, prepaid data, wants internships, scholarships and skills; price-sensitive; uses WhatsApp all day.
2. **Early-career analyst**: one to four years in a bank, NGO or start-up; wants promotion, mentors, certificates that employers recognise, and a network beyond their office.
3. **Senior professional or mentor**: ten years or more; wants to give back without being flooded with requests; values control over visibility and time.
4. **Organisation contact**: HR or partnerships lead at a bank, development partner or university; wants credible talent, visible brand impact and simple invoicing.
5. **Part-time administrator**: one to five staff or volunteers; needs to clear the day's queues in under 45 minutes from a laptop or phone.

### 3.2 Information architecture

- **Public site**: Home, About, Membership, Pillars (index and pages), Events, Opportunities, Partners, Insights, Contact, Join, Verify a certificate, Legal.
- **Member app, mobile bottom navigation (five items)**: Home, Opportunities, Events, People, Me. Library and Circles are reached from Home, pillar pages and Me. On desktop, the same five items sit in a left rail.
- **Me** contains: profile, membership and payments, receipts, certificates and CPD, contribution ledger, saved items, my events, my Circles, introductions, notifications settings, data and privacy.
- **Admin**: Today, Members, Verification, Opportunities, Events, Circles, Library, Organisations, Payments, Announcements, Reports, Pages, Imports, Settings, Audit log.
- Pillars are filters and programme tracks across all modules, never a fourth parallel navigation tree.

### 3.3 Journeys to design end to end

Redesign SRS journeys J1, J2, J3 and J5 and add the new ones. For each, produce a user flow diagram, every screen state (empty, loading, error, offline, success) and the notifications sent.

| ID | Journey | Done when |
|---|---|---|
| J1 | **Join and pay with mobile money**: Join, email or Google/LinkedIn, verify email, onboarding wizard, choose tier, phone OTP, MoMo or Airtel push prompt with a clear waiting screen ("Check your phone and enter your PIN"), success, receipt by email and in-app, home feed shows first three suggested actions | Under 5 minutes in testing (NFR-10); onboarding alone under 3 minutes |
| J2 | **Attend an event**: discover by pillar, register (and pay if ticketed), calendar file, WhatsApp/email reminders, join link or QR check-in, two-question feedback, certificate and CPD hours, points | As SRS, plus CPD entry created |
| J3 | **Find, apply, report outcome**: filters, save, reminder, official link, outcome prompt after deadline | Outcome recorded |
| J5 | **Publish a verified opportunity** with trust levels and checklist | Listing shows verifier, date and trust level |
| J7 | **Request an introduction** | Accepted or declined; contact shared only on acceptance |
| J8 | **Join and complete a Circle** | Certificate issued at 75% attendance |
| J9 | **Administrator's morning triage** on the Today screen | All queues cleared or assigned |
| J10 | **Organisation onboarding** (manual in MVP): admin creates organisation, invoice, seats, verified profile, fast-track listing | Seats active; listings at trust level 1 |

### 3.4 Payment UX for mobile money (critical)

- Detect the network from the number prefix and preselect MTN MoMo or Airtel Money; let the member change it.
- After starting a charge, show a full-screen waiting state with a countdown to the 15-minute expiry, plain instructions, a "I did not get a prompt" help path, and a retry button. Poll payment status from the server; never trust the browser for success (PAY-02).
- On failure, explain the likely reason in plain words (insufficient balance, wrong PIN, timeout) using the provider's status codes.
- Send the receipt by email and in-app, and a short SMS or WhatsApp confirmation if opted in.
- Show prices as whole RWF with a thin space or comma grouping (for example "RWF 15,000"), never decimals.

### 3.5 Content and microcopy principles

- Lead with the member's benefit, in short sentences, at about a secondary-school reading level.
- Trust language is specific: "Verified by AGI on 12 Jan 2027: we checked the official website and deadline." Never vague claims like "100% legit".
- Empty states always offer a next step ("No Circles open in Data Science & AI yet. Get notified when one opens.").
- Error messages say what happened and what to do next, without blaming the member.

### 3.6 Phase 4 deliverables (part of Gate 2)

Personas and assumptions to test; IA and sitemap; user flows for J1 to J10; low-fidelity wireframes for every MVP screen in Appendix A of the SRS as amended by Part 2; a clickable prototype of J1, J2, J3 and J7 at 360 px; a usability test plan for 8 participants (mix of personas 1 to 3, at least half on Android over mobile data) with tasks, success criteria and a findings template.

---

## Part 4 (Phase 5). Brand application and design system

### 4.1 Visual direction

Confident, warm, African and professional: clean layouts on light backgrounds, the navy of the logo as the anchor, data-inspired motifs (bars, rising lines) used sparingly. Avoid generic stock-photo corporate styling. Use real photography of Rwandan and African professionals and events (with consent), or simple illustration, never images of identifiable people without permission.

If a design canvas tool (for example Superdesign) is available, explore two or three visual directions for four key screens (Home feed, Opportunity detail, Join and pay, Admin Today) before committing to one. Present them side by side at mobile size at Gate 2.

### 4.2 Colour tokens (sampled from the AGI logo)

| Token | Hex | Contrast on white | Use |
|---|---|---|---|
| `brand-navy` | #16213E | 15.9:1 | Primary text on light, headers, primary surfaces, footer |
| `brand-blue` | #0A6EBD | 5.3:1 | Primary actions, links, focus rings |
| `brand-teal` | #127C8A | 4.9:1 | Secondary accents, Data Science & AI pillar |
| `brand-green` | #1E7F5C | 5.0:1 | Success, verified states, tagline accent |
| `brand-gold` | #E8A317 | 2.2:1 (fails for text on white) | Highlights and icons on navy only (7.3:1 on navy); never text on light backgrounds |
| `neutral-slate` | #4A5568 | 7.5:1 | Secondary text |
| `accent-terracotta` | #C8553D | 4.4:1 (fails AA for small text) | Warnings and the occasional accent; darken for any small text |
| `surface-subtle` | #F8FAFC | n/a | Page background, table stripes |

Rules: every text and icon pairing must meet WCAG 2.1 AA (4.5:1 for normal text, 3:1 for large text and UI components). Generate full tint and shade ramps (50 to 900) for each brand colour, and assign each pillar one colour plus an icon so colour is never the only signal.

### 4.3 Typography

- Default to the **system font stack** to protect the 1.5 MB first-load budget (no web font download). If a brand font is wanted, use one variable font, subset to Latin plus French accents, `font-display: swap`, and count it against the budget.
- Type scale for mobile first: 14, 16 (body), 18, 20, 24, 30 px; line height 1.5 for body.
- Numbers in tables and payment screens use tabular figures.

### 4.4 Components and patterns

Build a token-driven component library (Tailwind theme plus React components) with documented states (default, hover, focus, active, disabled, loading, error) for: buttons, inputs, selects, OTP input, phone input with network detection, cards (event, opportunity, resource, person, Circle), pillar chip, trust-level badge, verified badge, deadline countdown, payment status screen, receipt, certificate (PDF template and web view), empty state, toast, modal and bottom sheet, tabs, bottom navigation, admin data table with bulk actions, queue item, KPI tile, simple charts.

Provide a living style guide route in the app (`/design`, admin-only) or Storybook if the team prefers. Export tokens as JSON so slides, certificates and social graphics reuse them.

### 4.5 Accessibility and performance budgets per screen

- WCAG 2.1 AA (NFR-09), touch targets at least 44 by 44 px, visible focus, labels on every input, alt text, reduced-motion support.
- Per route: JavaScript under 170 KB compressed for public pages, images in AVIF or WebP with responsive sizes, LCP under 2.5 s at the 75th percentile on a mid-range Android over 4G (NFR-01).

### 4.6 Phase 5 deliverables (part of Gate 2)

Design tokens file; Tailwind configuration; component library with states; high-fidelity designs for the MVP screens at 360 px and 1280 px; certificate and receipt templates; email and WhatsApp template copy; a short brand usage page (logo clear space, minimum size, do and do not).

---

## Part 5 (Phase 6). Architecture and technical design

### 5.1 Stack (simplified from SRS Section 11)

| Layer | Decision | Why |
|---|---|---|
| Repository | One TypeScript monorepo (pnpm workspaces, optionally Turborepo) with `apps/web`, `apps/api`, `packages/ui`, `packages/config`, `packages/types` | One language, shared types and validation, easy for two developers |
| Frontend | Next.js (App Router, React, TypeScript strict), Tailwind CSS, installable PWA with an offline fallback page and cached shell | SRS recommendation; server rendering keeps public pages fast and indexable |
| Backend | NestJS modular monolith with clear module boundaries matching Part 2 | SRS recommendation; modules can be split later if ever needed |
| Validation | Zod schemas shared between web and API; OpenAPI 3.1 generated from code | One source of truth for contracts |
| Database | PostgreSQL 16 with Prisma or Drizzle migrations; full-text search with `tsvector` and `pg_trgm` | SRS LIB-03 and OPP-03 met without a search server |
| Jobs | Redis with BullMQ for reminders, digests, webhooks processing, reconciliation, auto-archive, retries | Required for reliable scheduled work |
| Files | S3-compatible object storage (MinIO if self-hosted in Rwanda), private buckets, signed URLs (PRF-04: 10 minutes) | Portable across hosts |
| Pages and news | Built into the admin (rich text with sanitisation, draft, preview, schedule) | Removes a separate CMS to host and secure |
| PDFs | Server-side HTML-to-PDF for receipts, certificates and CPD statements | One templating approach |
| Auth | HTTP-only, Secure, SameSite session cookies with server-side session store and CSRF protection; OIDC for Google and LinkedIn; TOTP 2FA | Single first-party web app; easier revocation (IAM-05, IAM-08) than JWT refresh rotation. Record the decision as an ADR |
| Observability | Structured logs without personal data, error tracking, uptime checks, alerting to the founder and technology admin (NFR-14) | Choose tools that can store data in Rwanda or receive only scrubbed data |
| Infrastructure | Docker images, Docker Compose for staging, a simple orchestrator for production, infrastructure as code (NFR-15) | Portability between Rwandan hosts |
| CI/CD | GitHub Actions: lint, type-check, unit and integration tests, dependency and secret scanning, build, deploy to staging on merge | NFR-13 |

### 5.2 Module boundaries (NestJS)

`auth`, `users-profiles`, `onboarding`, `membership`, `payments`, `organisations`, `events`, `circles`, `opportunities`, `library`, `people` (directory and introductions), `recognition` (certificates, CPD, points), `notifications` (in-app, email, WhatsApp, SMS adapters), `recommendations`, `pages`, `reports`, `admin`, `privacy` (consent, data subject requests, retention jobs), `audit`. Modules talk through service interfaces and domain events, never through each other's tables.

### 5.3 Data model (MVP subset of SRS Section 7)

Keep all SRS conventions (UUID v7 ids, `created_at`, `updated_at`, `created_by`, money as integer RWF, timestamps in UTC, soft delete with anonymisation). MVP entities:

User, AuthIdentity, Session, Role, UserRole (with scope, for example pillar lead of one pillar), MemberProfile (adds `career_stage`, `goals`, `open_to_intros`, `intro_topics`, `low_data_mode`), Pillar (configurable), MembershipTier, Membership, VerificationRequest, Organisation (type: employer, partner, sponsor, university, corporate member; replaces separate partner and speaker records), OrganisationContact, Payment, PaymentEvent (raw webhook log), WaiverCode, Receipt, Event (types include circle meeting; `cpd_hours`), EventRegistration, EventSpeaker (links to a contact or user), Circle, CircleMembership, Opportunity (adds `source_trust_level`, `verification_checklist` JSON, `red_flags`), OpportunityOutcome, SavedItem, Resource, IntroductionRequest, Certificate, CpdEntry, PointsLedger, Notification, NotificationPreference (per channel and category), ChannelConsent (WhatsApp, SMS, email marketing), Announcement, Page, NewsArticle, ConsentRecord, DataSubjectRequest, ImportJob, AuditLog.

Deliver an ERD and migration files. Seed data must include the pillars, the four tiers, demo events, demo opportunities at each trust level, demo resources and test users for every role, all synthetic.

### 5.4 Payments (PAY-01 to PAY-07)

- Define a `PaymentProvider` interface: `initiateCharge`, `getStatus`, `verifyWebhook`, `parseWebhook`, `refund` (if supported), `fetchSettlementReport`.
- Build a **mock provider first** so the whole flow, including failures and timeouts, can be tested without real money.
- Build the first real adapter for the aggregator the founder selects (IremboPay, Flutterwave or a local aggregator such as Paypack) `[FOUNDER TO CONFIRM after written fee quotes]`. Keep a second adapter possible without code changes elsewhere.
- State machine: `pending` to `successful`, `failed` or `expired`; `successful` to `refunded` or `partially_refunded`. Only a verified webhook or a server-side status query can move a payment out of `pending`. Expire after 15 minutes.
- Idempotency keys on payment creation; store every raw webhook in `PaymentEvent`; processing is idempotent so replays change nothing (PAY-03).
- Nightly reconciliation against the settlement report; mismatches appear on the Today screen.
- Receipts: sequential, unique numbering per year; AGI legal details; tax fields present but switched off until the VAT and EBM position is confirmed. Design the receipt module so an RRA-certified EBM integration can be added later if AGI registers for VAT.

### 5.5 Notifications

One `NotificationService` with templates per event type and channel adapters (in-app, email, WhatsApp, SMS). Each send checks consent and preferences, respects quiet hours (no non-urgent messages 21:00 to 07:00 Kigali time), logs cost for SMS and WhatsApp, and retries with backoff. Transactional messages cannot be switched off (NTF-02); marketing and digests can. Keep the notification catalogue in SRS Appendix B and add the WhatsApp and introduction templates.

### 5.6 Security and privacy

- Everything in SRS Sections 3.1, 10 and NFR-06 to NFR-08 and NFR-16 applies.
- Roles reduced for clarity: Member (entitlements come from the tier), Mentor flag, Circle lead, Pillar lead (scoped), Opportunities editor, Event coordinator, Moderator, Organisation admin, Administrator, Super Administrator. Speaker and contributor become tags or permissions, not roles. Update the permission matrix and its automated tests (IAM-07).
- Directory privacy defaults: hidden until the member opts in; phone numbers never shown in the directory.
- Write `docs/INCIDENT-RUNBOOK.md`: detection, containment, assessment, NCSA notification within 48 hours, member communication, evidence log.
- Data subject requests: download (JSON and CSV), correction, consent withdrawal, deletion with anonymisation after 30 days, tracked with due dates (SRS 10.3).
- Retention jobs implement SRS 10.2 (for example enrolment proofs deleted 90 days after decision).

### 5.7 Hosting

- Default plan: personal data hosted in Rwanda with a local provider (obtain quotes from at least two, for example AOS and TrAC or a cloud provider operating from those facilities), encrypted daily backups to a second location that is in Rwanda or covered by NCSA authorisation, restore tested quarterly (NFR-05).
- Static assets may use a CDN only if no personal data passes through it (hybrid option in SRS 11.3), subject to counsel's advice.
- Keep everything containerised so the platform can move providers in a day.
- `[FOUNDER TO CONFIRM]` hosting choice and NCSA registration status before architecture sign-off (SRS open question 2).

### 5.8 Phase 6 deliverables (Gate 3)

Architecture decision records (stack, auth, hosting, payment provider, search, PDF generation, WhatsApp provider); C4 context and container diagrams; ERD; OpenAPI 3.1 draft for MVP endpoints; threat model for payments, auth and file uploads; environment plan (development, staging, production); cost sheet for running costs (hosting, email, SMS, WhatsApp, aggregator fees, monitoring) at Year 1 volumes.

---

## Part 6 (Phase 7). Build plan

### 6.1 Sequencing (two-week sprints; adjust after Gate 1 estimate)

| Sprint | Outcome the founder can see in a demo |
|---|---|
| 0 | Repository, CI, environments, design tokens, seed data, mock payment provider, `/design` style guide |
| 1 | Sign up, sign in, email verification, Google and LinkedIn, onboarding wizard, profile with privacy, admin member list, audit log |
| 2 | Tiers, checkout with mock provider, receipts, renewals and reminders, waiver codes, manual grants, Today screen skeleton |
| 3 | Real aggregator adapter in sandbox, reconciliation job, phone OTP, public site pages and admin page editor |
| 4 | Events end to end (create, register, waitlist, .ics, reminders, QR check-in page, feedback, recordings), certificates and CPD |
| 5 | Opportunities with trust levels, checklist, red flags, search, save, reminders, outcomes, reporting, auto-archive |
| 6 | Library, directory, introductions, Circles, contribution ledger |
| 7 | Home feed with recommendations, weekly digest by email and WhatsApp, notification centre and preferences, low-data mode |
| 8 | Reports (KPIs, financial, cohorts, at-risk, pillar health), CSV import and export, data subject request flows, retention jobs |
| 9 | Hardening: performance, accessibility audit, security fixes after independent penetration test, load test (NFR-03) |
| 10 | UAT with 10 to 15 real members and admins, migration from Phase A tools, training, launch, 30-day hypercare |

Each sprint ends with a recorded demo on staging, an updated changelog and the acceptance checklist for the stories delivered.

### 6.2 Definition of done (per story)

SRS 12.1 applies, plus: works at 360 px on Android Chrome over throttled 3G; keyboard and screen reader checked; all strings in locale files; empty, loading, error and offline states implemented; events tracked for the metrics in 2.2; no em or en dashes in any copy.

### 6.3 Instructions if you are an AI coding agent working in the repository

- Create `CLAUDE.md` (or the equivalent agent guide) at the root describing the commands to install, run, test, lint, migrate and seed, plus the conventions in this prompt.
- Work in small, reviewable commits with clear messages. Run type-checks and tests before every commit.
- Never commit secrets; use `.env.example` with placeholders. Never use real member data outside production.
- Use the mock payment provider until the founder supplies sandbox keys. Never call production payment, SMS or WhatsApp endpoints from development.
- When a requirement is ambiguous, record the question in `docs/DECISIONS-OPEN.md`, choose the safer reading, and mention it in your sprint summary.

---

## Part 7 (Phase 8). Testing, launch and acceptance

- Test levels from SRS Section 12, with journeys J1 to J10 automated end to end (Playwright or equivalent), including payment failure, timeout, duplicate webhook and forged callback cases.
- Usability testing with 8 users before Gate 2 and again before launch; the onboarding and join flow must pass NFR-10.
- Accessibility audit (automated plus manual) on a sample of public, member and admin screens.
- Independent penetration test before go-live; no critical or high findings open (NFR-06).

**Go-live checklist additions** (on top of SRS 12.2):

- NCSA registration (controller, and processor arrangements) on file, and hosting authorisation if any personal data leaves Rwanda.
- SMS sender ID approved for MTN and Airtel through a licensed aggregator.
- WhatsApp Business account verified, display name approved, all templates approved by Meta, opt-in records working.
- Payment aggregator KYC complete; live test payments by MTN MoMo, Airtel Money and card made and refunded.
- VAT and EBM position confirmed in writing by the accountant; receipts configured accordingly.
- Opportunity verification guide and checklist published; at least two trained editors.
- Incident runbook tested in a tabletop exercise.
- At least 30 verified opportunities, 4 scheduled events, 2 open Circles and 20 library items live on launch day, so no new member meets an empty platform.

---

## Part 8. Open decisions for the founder

| # | Decision | Needed by |
|---|---|---|
| 1 | Final organisation name and domain | Before design (Gate 2) |
| 2 | Accept four tiers instead of nine, with Mentor/Fellow as earned recognition | Gate 1 |
| 3 | Prices per tier after the Stage 1 survey, and whether instalments are needed | Sprint 2 |
| 4 | Four domain pillars plus two services, or keep six pillars | Gate 1 |
| 5 | Who verifies opportunities, and how many hours per week | Sprint 5 |
| 6 | Payment aggregator, after written quotes from IremboPay, Flutterwave and one local aggregator | Sprint 3 |
| 7 | Hosting provider and NCSA status | Gate 3 |
| 8 | VAT registration and EBM invoicing position | Sprint 3 |
| 9 | Run an official WhatsApp Business channel, and its monthly budget cap | Sprint 7 |
| 10 | Directory visibility for Explorer members | Sprint 6 |
| 11 | Three to five target organisations for Year 1 memberships or sponsorship | Gate 1 |
| 12 | Volunteer pillar leads for the first two pillars | Before launch |
| 13 | Phase A tools and data to migrate | Sprint 8 |
| 14 | Whether RWF 22.5M is fixed or can flex if scope is retained | Gate 1 |

---

## Part 9. Output format and approval gates

Work in this order and stop at each gate for written approval.

| Gate | You present | The founder decides |
|---|---|---|
| **Gate 1: Scope** | MVP scope, changelog, backlog, estimate for both scopes, open decisions | Scope, tiers, pillars, budget position |
| **Gate 2: Experience** | Personas, IA, flows, wireframes, design directions, chosen design system, prototype, usability findings | Visual direction and flows |
| **Gate 3: Architecture** | ADRs, diagrams, ERD, OpenAPI draft, threat model, hosting and running cost sheet | Stack, hosting, aggregator |
| **Gate 4: UAT** | Feature-complete staging, test reports, pen test results, accessibility report | Readiness for launch |
| **Gate 5: Go-live** | Completed go-live checklist | Launch date |

At each gate, open with a one-page summary in plain English (what was done, what changed, what needs a decision), followed by the detailed documents. Write for a busy founder who is not an engineer.

---

## Sources

Accessed December 2026 unless stated.

1. Circle, Paywalls overview: https://help.circle.so/p/payments/paywall-setup/paywalls-overviews
2. Mighty Networks, transaction fees: https://docs.mightynetworks.com/for-hosts/payments-and-access/does-mighty-networks-charge-a-transaction-fee
3. Raklet, supported payment gateways: https://help.raklet.com/en/articles/5151585-which-payment-gateways-are-supported-on-raklet
4. Stripe, global availability: https://stripe.com/global
5. Hivebrite, pricing: https://hivebrite.io/pricing/
6. Glue Up, Paygage process overview (Africa): https://support.glueup.com/hc/en-us/articles/43893020083481-Paygage-Process-Overview-Africa
7. NCSA Data Protection and Privacy Office, FAQs: https://dpo.gov.rw/faqs
8. Higher Logic Thrive Community: https://www.higherlogic.com/thrive/community/
9. Zindi: https://zindi.africa
10. IremboPay: https://irembo.com/irembopay/
11. IremboPay FAQs: https://irembo.com/irembopay-faqs
12. IremboPay API docs, payment notifications: https://irembopay.gitbook.io/irembopay-api-docs/apis/payment/payment-notifications
13. Flutterwave, onboarding requirements for Rwanda: https://flutterwave.com/ci/support/onboarding/onboarding-requirements-for-opening-a-business-account-in-rwanda
14. Paystack Rwanda: https://paystack.com/rwanda
15. PayPack review (2026): https://makerstack.co/reviews/paypack-review/
16. Pesapal Rwanda: https://www.pesapal.com/rw
17. WhatsApp template pricing in Rwanda (Meta rate card effective 1 October 2026): https://www.useinvent.com/whatsapp-pricing/rwanda
18. Meta, Pricing on the WhatsApp Business Platform: https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing
19. Sent.dm, Rwanda SMS guidance: https://sent.dm/en/resources/sms-compliance/rw-sms-guidance
20. Helloduty, Bulk SMS in Rwanda: https://helloduty.com/bulk-sms-rwanda
21. Pindo SMS SDK documentation: https://www.mintlify.com/yvan99/pindo-sms/guides/sending-sms
22. Lookuptax, Rwanda VAT guidelines: https://www.lookuptax.com/docs/country/rwanda-vat-guidelines-indirect-tax
23. Rwanda Revenue Authority, Electronic Billing Machines: https://www.rra.gov.rw/fileadmin/img/electronic-billing-machines.html
24. Datacentermap, AOS Ltd Kigali: https://www.datacentermap.com/rwanda/kigali/aos/
25. Datacentermap, TrAC Kigali: https://www.datacentermap.com/rwanda/kigali/trac-kigali/
26. Inflect, Data centers in Kigali: https://inflect.com/datacenters/rwanda/kigali

Full source list for the competitor analysis: see the Phase 1 and 2 research report.
