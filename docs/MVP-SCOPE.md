# AGI Connect MVP Scope (Phase 3)

Version 0.1, 14 December 2026. Status: draft for founder approval at Gate 1.

Prepared for Thacien HARAGIRIMANA, founder and product owner, African Growth Insight Ltd. (AGI Community).

Related documents in this folder:

- [GATE-1-SUMMARY.md](GATE-1-SUMMARY.md): the one-page summary for the founder.
- [CHANGELOG-SCOPE.md](CHANGELOG-SCOPE.md): every SRS requirement that moved, merged, split or was dropped, with reasons.
- [BACKLOG.md](BACKLOG.md): epics and user stories with pass or fail acceptance criteria.
- [ESTIMATE.md](ESTIMATE.md): effort for this scope and for the original SRS MVP, compared with RWF 22.5M.
- [DECISIONS-OPEN.md](DECISIONS-OPEN.md): the decisions only the founder can make.
- Sources: [SRS v2.0](reference/SRS-v2.0.md), [research report](reference/RESEARCH-PHASE-1-2.md) and [build prompt](reference/BUILD-PROMPT-PHASES-3-8.md).

---

## 1. Why the scope is changing

The SRS v2.0 is a careful engineering document and its quality, security, privacy and performance standards stay exactly as written. What changes is the **order** in which features arrive.

The SRS puts back-office tools in the MVP (speaker workflow, partner CRM, nine tiers) and leaves the things members come back for (people, small learning groups, recognition) to Release 2. For a new community, renewal depends on members feeling real value in their first weeks. This scope moves that value forward and moves admin-only tools back.

One finding from the estimate matters before anything else: **this reshuffle does not make the MVP smaller.** Moving member features forward costs about as much as the back-office work it replaces, and the new trust features (verification levels, WhatsApp, CPD) add more. See [ESTIMATE.md](ESTIMATE.md). The founder will need to choose between a larger budget and a tighter cut. Section 9 shows where that cut line can go.

## 2. The MVP promise

> **AGI Connect is the trusted career and growth network for Rwanda's finance, data and business professionals and students: verified opportunities, practical learning with peers, and introductions to people who can help.**

Every MVP feature must make at least one of three things better:

| Test | Meaning | Examples in the MVP |
|---|---|---|
| **Trust** | Verified, safe, credible | Opportunity trust levels and red-flag blocking, verifiable certificates, webhook-only payments |
| **Progress** | Learning, CPD, recognition, outcomes | Circles, CPD hours ledger, certificates, outcome reporting |
| **People** | Finding and meeting the right peers, mentors and organisations | Opt-in directory, introduction requests, organisation profiles |

A feature that serves none of the three moves to R2 or later. The promise wording is `[FOUNDER TO CONFIRM]` (decision D-01).

## 3. Success metrics

These are instrumented from day one (story RPT-S01) and shown on the admin KPI overview (RPT-S02). Targets are suggestions until the founder confirms them (decision D-16).

| Metric | Definition | Suggested 90-day target |
|---|---|---|
| Activation rate | New members who finish onboarding and take one meaningful action (register for an event, save an opportunity, join a Circle, request an introduction) within 14 days | 50% |
| Free to paid conversion | Explorer members who buy a paid tier within 90 days | 8 to 12% |
| Monthly active members | Signed in or took an action in the last 30 days | 35% of members |
| Verified opportunities published | Per month, with median review time | 40 per month; median under 48 hours |
| Reported outcomes | Applied, shortlisted, won, reported by members | Track only |
| Event attendance rate | Attended divided by registered | 60% |
| Circle completion | Members attending at least 75% of Circle sessions | 70% |
| WhatsApp opt-in rate | Members opted in to WhatsApp updates | 60% |
| Renewal intent | Members flagged at risk compared with renewed | Track only |
| Organisations engaged | Organisations with an active membership, sponsorship or verified listing | 5 |

## 4. Membership structure: four tiers instead of nine

Tiers remain admin-configurable (MEM-01), so this is configuration and a simpler join flow, not a rebuild. Prices are `[FOUNDER TO CONFIRM after the Stage 1 survey]` (decision D-03).

| Tier | Who | Price | What it unlocks |
|---|---|---|---|
| **Explorer** | Anyone with a verified email | Free | Public and member-only previews, public events, opportunity list, onboarding, profile, saved items, weekly digest |
| **Member** (student and early-career rate) | Verified students, and graduates up to `[N]` years after graduation (decision D-17) | `[FOUNDER TO CONFIRM]` | Full library, member events, Circles, directory, introductions, certificates, CPD ledger |
| **Professional** | Working professionals | `[FOUNDER TO CONFIRM]` | Everything in Member, plus priority Circle places and eligibility to apply as a mentor or Circle lead |
| **Organisation** | Employers, banks, universities, development partners | `[FOUNDER TO CONFIRM]`, invoiced | Seats assigned by an AGI admin, verified organisation profile, trust level 1 for its opportunities, sponsorship options. Impact report in R2 |

How the old tiers map:

| SRS tier | Becomes |
|---|---|
| Explorer | Explorer |
| Student | Member (student and early-career rate) |
| Graduate, Early-Career | Member rate where eligible; career stage stored as a profile attribute |
| Professional, Senior | Professional; "Senior" stored as a profile attribute |
| Mentor & Expert Fellow | **Earned recognition**: a badge and role granted by an admin with a recorded reason (MEM-04), not something people buy |
| Corporate seat, Institutional seat | Organisation |

Rule on instalments: if any individual tier is priced above about RWF 20,000 a year, monthly or termly instalments (PAY-05, story MEM-S07) move from "Could" to "Must".

## 5. Pillars: real programmes, not menu items

- Pillars are a **configurable taxonomy** stored in the database and managed by the Super Administrator (story ADM-S07). Changing the pillar model needs no code.
- **Recommended default:** four domain pillars and two cross-cutting services.
  - Domain pillars: Finance & Banking; Data Science & AI; Entrepreneurship & Innovation; Leadership & Professional Excellence.
  - Cross-cutting services that appear inside every pillar: Opportunities; Knowledge & Research.
  - The founder may keep all six as pillars (decision D-04). The data model supports either choice.
- Every pillar page is **live**: next events, open verified opportunities, active Circles, latest resources, the pillar lead and a sponsor slot (story PUB-S05).
- Every pillar has a named **pillar lead** (a role scoped to that pillar), a **quarterly programme** (one Circle cohort, one flagship event, one practical output) and a **three-level pathway** (Foundation, Practitioner, Leader) shown as a curated list. Progress tracking for pathways stays in R3.
- Members choose one or two pillars at onboarding. Pillars then drive the home feed, digest, event suggestions and directory suggestions.
- The admin overview shows **pillar health**: active members, events held, attendance, Circles running, opportunities published and outputs (story RPT-S06).
- Pillars are filters and programme tracks across all modules, never a separate navigation tree.

## 6. What the MVP contains

The table follows Part 2.5 of the build prompt. "Kept" lists SRS IDs carried into the MVP. Full detail of each change is in [CHANGELOG-SCOPE.md](CHANGELOG-SCOPE.md); stories are in [BACKLOG.md](BACKLOG.md).

| Module | In the MVP | SRS IDs kept | Main change from the SRS | Deferred |
|---|---|---|---|---|
| Public website | Home; About (vision, mission, team); Membership and pricing; Pillars index and one live pillar template; Events; Opportunities preview; Partners; Insights and news; Contact; Join; Certificate verification; Legal | PUB-02 to PUB-07 | PUB-01 cut from 18 pages to the list on the left (12 templates). Programmes, Mentorship, Entrepreneurship, Competitions and Research become sections of pillar pages. Pages are edited inside the AGI admin; no separate headless CMS | Separate CMS (R2, only if ever needed) |
| Identity and access | Email and password, Google and LinkedIn, email verification, phone OTP before mobile money, two-factor (mandatory for staff), sessions, deletion request | IAM-01 to IAM-09 | None | None |
| Onboarding (new) | Wizard under 3 minutes: pillars, goals, career stage, skills, location, introductions availability, WhatsApp opt-in, privacy defaults | PRF-01, PRF-02, NFR-10 | Adds goals, career stage, open-to-introductions and channel preferences | None |
| Profiles | Profile, completeness meter, privacy settings, student proof upload or institutional email, participation history | PRF-01 to PRF-05 | Adds institutional email domain verification | Public portfolio (R3) |
| Membership and payments | Four tiers, upgrade, renew, lapse to Explorer, reminders, manual grant, MTN MoMo, Airtel Money and card through an aggregator adapter, receipts, offline payments for organisations, refunds | MEM-01 to MEM-04, PAY-01 to PAY-04, PAY-06, PAY-07 | Tiers cut to four. Discount codes renamed "waiver codes" (same fields) | Self-service organisation seats, digital card with QR, instalments (unless the section 4 rule applies) |
| Home and notifications | Personalised home with "why am I seeing this", saved items with reminders, notification centre, email and WhatsApp channels, SMS for OTP and critical changes, segmented announcements | DSH-01, DSH-02, NTF-01 to NTF-03, NTF-05 | Adds WhatsApp (outbound templates only) and rule-based recommendations (pulled forward from AI-01) | Web push (R2), two-way WhatsApp (R2) |
| Events | Create, capacity and waitlist, calendar file and reminders, link reveal, QR check-in from the coordinator's phone browser, manual marking, CSV import, feedback, recordings, certificates, CPD hours | EVT-01 to EVT-07 | Adds CPD hours per event; a simple web scanner page replaces the R2 check-in app view | Recurring series (R2) |
| Speakers | Speaker as a contact on the event with consent to publish | SPK-01 (reduced) | Workflow pipeline moves to R2; tracked in a spreadsheet until then | SPK-02, SPK-03 |
| Opportunities | Fields, submission queue, source trust levels, stored checklist, red-flag blocking, search and filters, auto-archive, save and remind, outcome reporting, report a listing, public verification note | OPP-01 to OPP-06 | Adds trust levels and red-flag rules | Saved-search alerts, organisation self-posting (R2) |
| Library | Resource types, metadata and licence, full-text search, tier access with previews, curated pathway lists on pillar pages | LIB-01 to LIB-04 | None | Contributor workflow, research board (R2), tracked pathways (R3) |
| People (new grouping) | Opt-in member directory and introduction requests | COM-03 (pulled forward, reduced) | Directory moves from R2 to MVP. No open messages; introductions replace them | Discussion spaces, direct messages (R2) |
| Circles | Admin creates Circles; members apply or join; meetings are events; attendance; completion certificate at 75%; optional private link to the Circle's WhatsApp group | COM-02 (pulled forward, reduced), EVT-01 | Moves from R2 to MVP without discussion spaces | Circle discussion spaces (R2) |
| Mentorship | Mentors flagged on profiles and reached through the directory and introductions | MNT-01 (partial) | Full cohort mentoring stays in R2 | MNT-02 to MNT-06 |
| Competitions | Listed as opportunities or events linking to Zindi, Kaggle or Devpost | CMP-01 | None | CMP-02, CMP-03 |
| Recognition | Certificates verifiable by QR and short code; contribution ledger; CPD hours ledger with downloadable statement | REC-01, REC-02 (pulled forward, simplified) | Ledgers in MVP; badges and ladder levels in R2 | REC-03, REC-04 |
| Organisations and partners | One Organisation record for employers, partners, sponsors, universities and organisation members | PRT-01, PRT-02 | Speaker, partner and corporate records share one organisation and contact model | Impact report generator (R2) |
| Administration | Member management, verification queue, opportunity review queue, moderation of reports, settings, pillar management, CSV import, audit log, Today triage screen | ADM-01 to ADM-05 | Adds the Today screen and pillar management | Chapters (R3), community moderation (R2) |
| Reports | KPI overview, filters and CSV export, financial reconciliation, simple renewal cohort table, at-risk list, pillar health | RPT-01 to RPT-03, RPT-04 (simple) | Adds activation, outcomes by source and pillar health | Full BI (R2) |
| Privacy and compliance | Consent records, data download, deletion with anonymisation, request tracker, retention jobs, incident runbook | IAM-09, NFR-08, SRS 10.2 and 10.3 | The SRS refers to "PRV requirements" without defining them; they are now explicit stories PRV-S01 to PRV-S06 | None |
| AI | Rule-based recommendations only | AI-01 (rule-based part) | Moved from R2 to MVP | AI-02 to AI-04 (R3) |

### 6.1 New or changed features in brief

The full specifications are in Part 2.6 of the [build prompt](reference/BUILD-PROMPT-PHASES-3-8.md). The backlog turns each into testable stories.

- **Opportunity trust levels** (OPP-S03 to OPP-S05, OPP-S07). Level 1 verified partner (light review, target 24 hours), level 2 known public source (standard checklist, 48 hours), level 3 unverified source (full checklist and a second editor, 72 hours or reject). A stored checklist per item. Red-flag rules block publication automatically: application or processing fees, guaranteed visas or jobs, payment to a personal mobile money number, shortened or lookalike links. Listings show "Verified by AGI on [date]", the trust level in plain words, a "How we verify" link and a "Report this listing" button.
- **Introduction requests** (PPL-S02 to PPL-S04). Members opt in and list topics. Paid members send a request with a reason and a 300-character note. One-tap accept or decline. Contact details are shared only on acceptance, and phone only if explicitly chosen. Limits of 5 pending and 10 a month `[FOUNDER TO CONFIRM]` (decision D-18). Admins see counts, not note content, unless a report is filed.
- **Rule-based recommendations** (DSH-S03). Scored on shared pillar, skills or goals, career stage, country, deadline and popularity among similar members. Every card shows a one-line reason. Personalisation can be switched off.
- **WhatsApp channel** (NTF-S06 to NTF-S08). Opt-in with its own consent record, outbound approved templates only through the official WhatsApp Business Platform, no personal data beyond first name, budget projection and a monthly cap in settings. Replying STOP records an opt-out; nothing else inbound is processed in the MVP (safer reading, see decision D-22).
- **Low-data mode** (DSH-S05). Header and settings toggle; no images except small logos, no autoplay, audio downloads where available; switched on by default when the browser reports a slow connection.
- **CPD and contribution ledgers** (REC-S02 to REC-S04). CPD hours come from event and Circle attendance and can be downloaded as a statement. Contribution points follow rules set by the Super Administrator in an append-only ledger.
- **Today triage screen** (ADM-S04). One screen for the part-time administrator's morning: verifications, opportunities by trust level and age, reports, failed or unreconciled payments, low-registration events in the next 7 days and at-risk members, each with a one-click action.

### 6.2 Roles (replaces the 12-role matrix)

| Role | Notes |
|---|---|
| Member | Entitlements come from the tier (Explorer, Member, Professional, Organisation seat) |
| Mentor | A flag on the profile: Professional members apply and an admin approves |
| Circle lead | Scoped to one Circle |
| Pillar lead | Scoped to one pillar |
| Opportunities editor | Reviews and publishes opportunities |
| Event coordinator | Creates and runs events; two-factor mandatory |
| Moderator | Acts on reports; two-factor mandatory |
| Organisation admin | Reserved for R2 self-service (MEM-05, OPP-08). In the MVP, AGI administrators manage organisation records and seats |
| Administrator | Broad admin rights; two-factor mandatory |
| Super Administrator | The founder; full control; break-glass backup account |

"Speaker" and "Contributor" become tags or permissions, not roles. The permission matrix and its automated tests (IAM-07) are updated accordingly at Gate 3. Super Administrator safeguards in SRS section 3.1 are unchanged.

### 6.3 Journeys

| ID | Journey | Status |
|---|---|---|
| J1 | Join and pay with mobile money | Redesigned (onboarding, network detection, waiting screen) |
| J2 | Attend an event | Kept, plus CPD entry |
| J3 | Find, apply, report outcome | Kept, plus outcome prompt after the deadline |
| J4 | Mentorship cohort | Deferred to R2 with MNT-02 to MNT-06 |
| J5 | Publish a verified opportunity | Redesigned with trust levels and checklist |
| J6 | Corporate member self-service onboarding | Replaced by J10 (admin-managed) in the MVP |
| J7 | Request an introduction | New |
| J8 | Join and complete a Circle | New |
| J9 | Administrator's morning triage | New |
| J10 | Organisation onboarding (manual) | New |

## 7. Explicitly not in the MVP

Speaker workflow and portal; partner CRM pipeline beyond the organisation record; native competitions and leaderboards; open direct messages; discussion forums; full mentorship cohorts; badges and ladder levels; awards voting; AI assistant and AI matching; chapters; native mobile apps; a separate headless CMS; Meilisearch or OpenSearch; self-service organisation seats; digital membership card; web push; partner webhooks.

## 8. Minimum content on launch day

So that no new member meets an empty platform (build prompt Part 7): at least 30 verified opportunities, 4 scheduled events, 2 open Circles and 20 library items, plus two trained opportunity editors. Who prepares this content is decision D-23.

## 9. Where to cut if the budget does not move

The backlog marks each story Must, Should or Could. If the RWF 22.5M envelope is fixed, these are the cuts in the order we recommend, with developer-days saved (see [ESTIMATE.md](ESTIMATE.md) for the full picture):

1. All "Could" items: instalments (unless prices require them), Circle WhatsApp link, merging duplicate members. Saves 14 developer-days.
2. WhatsApp channel, top 5 digest and cost cap (keep email and SMS). Saves 14 developer-days. WhatsApp is the strongest differentiator in the research, so cut it only with care.
3. Contribution points ledger, CPD statement PDF, renewal cohorts and pillar health reports, rule-based recommendations, low-data mode, LinkedIn sign-in and the remaining "Should" items. Saves the rest of the 56 "Should" developer-days.

Even after all three cuts, the Must-only scope is about the same size as the original SRS MVP (436 against 420 developer-days in our sizing). The honest conclusion is that **the RWF 22.5M envelope fits neither scope at the rate the SRS plan implies.** The options are set out in [GATE-1-SUMMARY.md](GATE-1-SUMMARY.md) and decision D-14.
