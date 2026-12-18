# Open Decisions Register

Version 0.1, 14 December 2026. Owner: Thacien HARAGIRIMANA (founder) unless stated.

Every `[FOUNDER TO CONFIRM]` in the project documents points to a row here. Decisions D-02 to D-15 come from Part 8 of the build prompt (renumbered); the others were found while preparing Gate 1. When a decision is made, record the answer, the date and who made it, and move the row to the "Decided" table at the end.

"Needed by" refers to the gates in Part 9 of the build prompt and the sprints in Part 6.1.

## Decisions needed at Gate 1

| # | Decision | Why it matters | Options or recommendation | Needed by | Owner |
|---|---|---|---|---|---|
| D-01 | Approve the MVP promise sentence (MVP-SCOPE section 2) | Every feature is tested against it | Recommended as drafted | Gate 1 | Founder |
| D-04 | Four domain pillars plus two cross-cutting services, or keep six pillars | Shapes onboarding, navigation and pillar pages. The data model supports both | Recommended: four plus two | Gate 1 | Founder |
| D-05 | Accept four tiers instead of nine, with Mentor & Expert Fellow as earned recognition | Simpler join flow and fewer verification paths | Recommended: accept | Gate 1 | Founder |
| D-09 | Run an official WhatsApp Business channel in the MVP | WhatsApp is 14 developer-days of "Should" scope plus a running cost; the research rates it a key differentiator | Recommended: yes, outbound templates only, with a monthly cap set in Sprint 7 | Gate 1 (in or out), Sprint 7 (cap) | Founder |
| D-11 | Three to five target organisations for Year 1 memberships or sponsorship | Organisations are the primary revenue line; they also supply trust level 1 opportunities | Name them, with status (committed, in talks, target) | Gate 1 | Founder |
| D-14 | Budget position: is RWF 22.5M fixed, and which scenario do vendors price | Neither scope fits RWF 22.5M at the SRS-plan rate (see ESTIMATE.md) | Ask vendors to price scenarios A and B; choose between raising the budget, two funded drops, or a longer Phase A | Gate 1 | Founder |
| D-16 | Confirm the MVP metric targets (MVP-SCOPE section 3) | Defines success for the first 90 days | Suggested targets as drafted | Gate 1 | Founder |
| D-19 | Legal entity status of African Growth Insight Ltd. (the SRS says "proposed; registration in progress") | Aggregator KYC, NCSA registration, WhatsApp business verification, the vendor contract and IP assignment all need a registered company | Confirm registration date or the interim contracting entity | Gate 1 | Founder |
| D-21 | Which costs sit inside the RWF 22.5M: the independent penetration test, usability test costs, content production, legal and tax advice | Changes what the build budget must cover | List each as inside or outside | Gate 1 | Founder |

## Decisions needed at Gate 2 or Gate 3

| # | Decision | Why it matters | Options or recommendation | Needed by | Owner |
|---|---|---|---|---|---|
| D-02 | Final organisation name and domain | Brand, email sender reputation, certificates and WhatsApp display name | Decide before design work | Gate 2 | Founder |
| D-07 | Hosting provider and NCSA status | Personal data must stay in Rwanda unless NCSA authorises otherwise; affects architecture and cost | Get quotes from at least two Rwandan providers (for example AOS and TrAC, or a cloud operating from them); otherwise apply for NCSA authorisation | Gate 3 | Founder and counsel |
| D-20 | Data controller registration with NCSA and who is the Data Protection Officer | Launch gate under Law 058/2021; the DPO owns the incident runbook and data subject requests | Name the DPO; start registration now | Gate 3 | Founder |
| D-27 | Statutory response time for data subject requests, and retention period for payment records | SRS 10.2 and 10.3 leave both to counsel and the accountant | Written answers from counsel and the accountant | Gate 3 | Counsel, accountant |
| D-28 | Languages at launch beyond English | SRS open question 7; the build prompt ships English only and French and Kinyarwanda in R2 | Recommended: English only at launch | Gate 2 | Founder |

## Decisions needed during the build

| # | Decision | Why it matters | Options or recommendation | Needed by | Owner |
|---|---|---|---|---|---|
| D-03 | Prices per tier after the Stage 1 survey, and whether instalments are needed | Pricing above about RWF 20,000 a year turns instalments (MEM-S07, 8 developer-days) into a Must | Survey first, then decide | Sprint 2 | Founder |
| D-17 | How many years after graduation still qualify for the Member (early-career) rate | Defines eligibility for the cheaper tier | For example 2 or 3 years | Sprint 2 | Founder |
| D-24 | Refund threshold above which only the Super Administrator can refund | SRS section 3 mentions a threshold but sets no value | Set an amount in RWF | Sprint 2 | Founder |
| D-25 | Rule for upgrades during a membership period (credit unused value, or start a new period) | Affects checkout and finance reporting | Recommended: start a new period at the new tier price, with unused value credited | Sprint 2 | Founder |
| D-26 | Approved institution email domains and partner universities for student verification | Automatic verification only works for listed domains | List universities and their student email domains | Sprint 2 | Founder |
| D-06 | Payment aggregator, after written quotes from IremboPay, Flutterwave and one local aggregator (for example Paypack or DPO) | Fees, settlement, payouts and webhook reliability; the adapter design keeps the choice reversible | Compare written quotes; IremboPay does not offer self-onboarding, so start early | Sprint 3 | Founder |
| D-08 | VAT registration and EBM invoicing position | Receipts must be correct; VAT applies above RWF 20M a year or RWF 5M a quarter, and whether membership and training fees are taxable is unconfirmed | Written advice from a tax adviser | Sprint 3 | Founder and accountant |
| D-15 | Who verifies opportunities, and how many hours a week | Verification targets (24, 48, 72 hours) need people; at least two trained editors before launch | Name two editors and their weekly hours | Sprint 5 | Founder |
| D-10 | Directory visibility for Explorer members, and whether Explorers can receive introductions | Balances privacy, value of paid tiers and network size | Recommended: Explorers can opt in to be listed and receive requests; only paid members can search and send | Sprint 6 | Founder |
| D-18 | Introduction limits (draft: 5 pending at a time, 10 a month) | Prevents spam and protects mentors' time | Confirm or adjust | Sprint 6 | Founder |
| D-22 | WhatsApp inbound handling in the MVP: only the STOP opt-out keyword is processed | Opt-out must work; full two-way messaging is R2. This is the safer reading we chose | Confirm | Sprint 7 | Founder |
| D-13 | Phase A tools in use and the data to migrate | Drives the CSV import templates and the test migration | List tools, record counts and consent status | Sprint 8 | Founder |
| D-23 | Who prepares launch content (30 verified opportunities, 4 events, 2 Circles, 20 library items) | No new member should meet an empty platform | Name an owner and a content freeze date | Sprint 8 | Founder |
| D-12 | Volunteer pillar leads for the first two pillars | Pillars only feel real with a named lead | Name two people | Before launch | Founder |
| D-29 | Whether HTTPS is enforced for every AGI subdomain (HSTS `includeSubDomains`) and whether to join the browser preload list | Both are hard to undo: a subdomain without HTTPS (for example an old site or mail web page) would stop opening for a year. Today the site enforces HTTPS for its own host only | List every AGI subdomain first; add both once each one serves HTTPS | Before go-live | Founder and technical lead |
| D-30 | Where a copy of `ENCRYPTION_KEY` is kept outside the server (for example a sealed password manager entry held by the founder and the technical lead) `[FOUNDER TO CONFIRM]` | Without a copy, losing the server's secrets means every staff member must set up two-factor again (ADR 0009) | A password manager with two named holders | Before go-live | Founder |
| D-31 | Backups off the server: where the daily encrypted copies are stored (in Rwanda), who holds the backup private key, and how point-in-time recovery is provided (managed PostgreSQL or `pgBackRest`) `[FOUNDER TO CONFIRM]` | NFR-05 needs 7 days of point-in-time recovery and backups that survive the loss of the server; both depend on the hosting decision (D-07) | Off-site storage with a second Rwandan provider; the key held with the `ENCRYPTION_KEY` copy (D-30); managed PostgreSQL with point-in-time recovery | With D-07, before go-live | Founder |
| D-32 | Whether AGI Connect may be served from Vercel (servers outside Rwanda), and where the worker, PostgreSQL and Redis run alongside it `[FOUNDER TO CONFIRM]` | Member data and sign-in details pass through the host; Law 058/2021 and NCSA authorisation apply (D-07). Vercel runs the website and API but not the always-on worker that sends messages and expires payments | Only after NCSA agrees; otherwise the whole stack with a Rwandan provider (docker compose) | Before any real member data is used | Founder |

## Assumptions we made (please correct if wrong)

These are choices taken under ground rule 3 ("choose the safer reading"). They need no action unless the founder disagrees.

| # | Assumption | Where it is used |
|---|---|---|
| A-01 | Pages are edited in the AGI admin, not a separate headless CMS | PUB-S01 |
| A-02 | Authentication uses server-side sessions with HTTP-only cookies, to be confirmed in an ADR at Gate 3 | IAM-S08 |
| A-03 | Directory visibility is off by default; phone numbers are never shown in the directory | PRF-S03, PPL-S01 |
| A-04 | Mentor status needs admin approval | PPL-S05 |
| A-05 | Organisation seats are assigned by AGI admins in the MVP; organisation admins get self-service in R2 | MEM-S06 |
| A-06 | Offline payments are limited to organisation invoices unless the Super Administrator allows otherwise | PAY-S07 |
| A-07 | Declined introductions are shown to the requester only as "not available right now" | PPL-S03 |
| A-08 | Low-data mode switches on automatically on slow connections, and the member can switch it off | DSH-S05 |
| A-09 | A member must confirm their email before using any signed-in feature except onboarding basics (enforced in the API guard) | J1, J2 |
| A-10 | Opportunities from unknown sources (trust level 3) need a second reviewer, who cannot be the person who completed the checklist | J5, OPP checklist |
| A-11 | Red flags (fees, requests for mobile money or bank details, personal contact only) block publishing until a reviewer clears them | J5 |
| A-12 | The Organisation tier is invoiced by staff, never bought through self-checkout | MEM-S06, J10 |
| A-13 | Google and LinkedIn sign-in are switched on per deployment (`AUTH_PROVIDERS`) and only accept verified provider emails | IAM-02 |
| A-14 | No virus scanning of uploads in the MVP; type, size and file signature checks only. Founder to decide whether to add scanning before launch | Uploads, THREAT-MODEL.md |
| A-15 | Running cost prices, incident contacts, logo on navy, usability incentive and tax retention period are unknown and marked `[FOUNDER TO CONFIRM]` in COST-SHEET.md, INCIDENT-RUNBOOK.md, DESIGN-SYSTEM.md, USABILITY-TEST-PLAN.md and RETENTION.md | Phase 4 to 8 documents |
| A-16 | The Vercel deployment is a public demo with test data and mock providers, not the real service (session user, 2026-12-15). Visitors are asked not to enter real personal details; new sign-ups cannot confirm their email there, so visitors use the demo accounts | DEPLOY-VERCEL.md, D-32 |
| A-17 | The redesign uses AI-generated illustrative photos of African professionals (docs/design/SHOT-LIST.md). They are labelled "Illustrative photo" in alt text and are never named or presented as members, staff or partners. Whether to keep them or replace them with real event photography is `[FOUNDER TO CONFIRM]` | Redesign, home page |
| A-18 | A new logo is proposed (docs/design/logo/): an arched "A" with a gold upward chevron as its crossbar, on a navy tile, with "AGI Community" set in Unbounded. It is used on the website and app icons in the redesign. The founder's original logo (rising bars, docs/reference/brand/agi-logo.png) is kept unchanged. Adopting the new logo, and any trademark check, is `[FOUNDER TO CONFIRM]` | Redesign, brand |
| A-19 | Home page polish (session user, 2026-12-16): "Meet the community" shows four clearly marked placeholder cards only on the demo site (DEMO_MODE); on the real site it stays hidden until real member stories are collected with each member's consent. The hero numbers bar stays hidden until there are at least 100 members, 20 open opportunities and 5 upcoming events. Opportunity cards say "Checked by the AGI team" with the date (staff names are not shown). The Lite switch moved from the header into the More menu and the phone menu (it stays in the member header). The four-point sparkle ornament was replaced by an asterisk because it read as an "AI" icon. Founder to confirm the thresholds and the attribution wording `[FOUNDER TO CONFIRM]` | Home page |
| A-20 | Forest and Terracotta update, Phase 1 (session user, 2026-12-18). (1) New palette: forest #0F2E25, green #1E7F5C, terracotta #E8704A, cream #FAF6F0; all navy, blue, gold and amber removed. (2) New logo: forest circle, green bars with a white outline, terracotta trend line and dot; the arched "A" (A-18) is archived. (3) About page vision and mission are drafts written by the team for approval: "An Africa where every young professional can find trusted opportunities and the skills to take them." and "We connect students and professionals in Africa with verified opportunities, practical learning and people who help them grow." (4) Team: names of the CEO and Economic Specialist and of the Tech Lead and AI Specialist, and Benjamin's full name, job title and photo, are `[FOUNDER TO CONFIRM]`; Benjamin's card is prepared but hidden. (5) No partner has agreed to show a logo yet, so About shows "Partner logos coming soon". (6) FAQ answers come from existing site rules; the refund period is still `[FOUNDER TO CONFIRM]` (see the refund policy). (7) Home numbers (members, events, partners) are counted without demo data (".example" accounts, "demo-" events, "-demo" organisations and anything created by demo accounts) and stay hidden until an admin sets home.showNumbers to true. (8) Newsletter uses double opt-in and one-click unsubscribe; sending the newsletter itself (tool, frequency, sender) is not built yet `[FOUNDER TO CONFIRM]`. (9) Menu items for Hackathons, Courses and Mentorship are added in their own phases, not before. Founder to confirm (1) to (8) `[FOUNDER TO CONFIRM]` | Phase 1 |
| A-21 | Forest and Terracotta update, Phase 2 (session user, 2026-12-18). (1) Sessions: Member and Professional include 4 a month, counted by Kigali calendar month; requested, scheduled and completed sessions count, declined and cancelled ones do not. Kinds offered: help with an application, interview practice, career guidance. The reply promise is "within two working days". Whether Organisation seats include sessions, the kinds and the reply time are `[FOUNDER TO CONFIRM]`. (2) "Early alerts" means members whose plan includes them get an email on the day a listing in their chosen fields is published; others see it in the weekly digest. Listings themselves stay free for everyone. (3) Hackathons with small prizes and the learning platform are shown as "Coming soon" until Phases 3 and 4; prize amounts are `[FOUNDER TO CONFIRM]`. (4) Internships are labelled "Paid" only when staff set pay to "Paid (confirmed)". (5) Speakers can be entered by name with a photo and role, without a member or contact record; staff must have the speaker's consent before publishing a photo. (6) Webinar summaries (recap) follow the same access rule as recordings and slides. (7) Link previews use APP_URL; it must be set on Vercel to the real address `[FOUNDER TO CONFIRM]`. Founder to confirm (1) to (7) `[FOUNDER TO CONFIRM]` | Phase 2 |
| A-22 | Forest and Terracotta update, Phase 3 (session user, 2026-12-18). (1) Hackathons are an event type, not a separate product. Prizes appear only when staff enter them; until then the page says "Prizes to be announced". Prize amounts and sponsors are `[FOUNDER TO CONFIRM]`. Projects are links (https only), not uploaded files; judging stays outside the platform until R3. (2) Asking a mentor uses the introduction allowance, so it is for Member and Professional plans (entitlement `introductions.send`); whether Explorers should also ask mentors is `[FOUNDER TO CONFIRM]`. Mentors are listed only if approved, active and visible in the directory. The monthly limit counts pending and accepted requests in the Kigali calendar month. (3) Stories are published only with consent: either the member sends it and ticks the consent text (recorded with its wording version), or staff add it and record where the written consent is kept. Taking a story down is permanent; erasing an account deletes its stories. The consent wording should be checked by someone with legal training `[FOUNDER TO CONFIRM]`. Managing stories needs the `pages.manage` permission. (4) Search covers open opportunities, published public events, the library, published articles and published stories; invitation-only and draft content is never searched. Courses join in Phase 4. Matching is word by word on titles and summaries without new indexes; a full-text index is added if search becomes slow. Founder to confirm (1) to (4) `[FOUNDER TO CONFIRM]` | Phase 3 |
| A-23 | Phase 4 learning platform (session user, 2026-12-18). Choose how courses are delivered: A, build inside AGI Connect (recommended); B, a hosted course tool; C, Moodle. Also the pilot course topic, pass mark and CPD minutes, and which plans can take courses. Options, costs and sources in [PHASE4-LEARNING-PLAN.md](PHASE4-LEARNING-PLAN.md) `[FOUNDER TO CONFIRM]` | Phase 4 |

## Decided (provisional defaults, founder to ratify)

On 14 December 2026 the person running this build session asked for all phases to be completed without stopping at the gates (see [GATES.md](GATES.md)). To build, the recommended default was taken for each decision below. Each one is configurable or easy to reverse, and each needs the founder's written ratification before launch.

| # | Decision | Provisional answer | Where it lives in the system | Date | Decided by |
|---|---|---|---|---|---|
| D-01 | MVP promise | As drafted in MVP-SCOPE section 2 | Home page copy (locale file) | 2026-12-14 | Session default, founder to ratify |
| D-03 | Tier prices | Placeholders taken from the research report's illustration: Member RWF 10,000 a year, Professional RWF 50,000 a year. Organisation is invoiced. `[FOUNDER TO CONFIRM]` | Tier configuration (admin, seed) | 2026-12-14 | Session default |
| D-04 | Pillar model | Four domain pillars plus two cross-cutting services | Pillar taxonomy (admin, seed) | 2026-12-14 | Session default |
| D-05 | Tiers | Four tiers; Fellow is earned recognition | Tier configuration | 2026-12-14 | Session default |
| D-06 | Payment aggregator | Not chosen. The mock provider is the default. A Flutterwave adapter is included because its public API is documented; it must be checked against current documentation and a sandbox account before use. An IremboPay or other adapter is added once quotes are in | `PAYMENT_PROVIDER` setting | 2026-12-14 | Session default |
| D-09 | WhatsApp channel | In the MVP, outbound templates only, monthly cap configurable (default USD 0, which pauses marketing messages until the founder sets a cap) | Settings, `WHATSAPP_*` variables | 2026-12-14 | Session default |
| D-10 | Explorer directory access | Explorers may opt in to be listed and receive introductions; only paid members can search the directory and send requests | Permissions and entitlements | 2026-12-14 | Session default |
| D-16 | Metric targets | As suggested in MVP-SCOPE section 3 | Settings (editable) | 2026-12-14 | Session default |
| D-17 | Early-career window | 2 years after graduation `[FOUNDER TO CONFIRM]` | Setting `membership.earlyCareerYears` | 2026-12-14 | Session default |
| D-18 | Introduction limits | 5 pending, 10 a month | Settings | 2026-12-14 | Session default |
| D-22 | WhatsApp inbound | Only STOP is processed | WhatsApp webhook | 2026-12-14 | Session default |
| D-24 | Refund threshold | RWF 0: every refund needs the Super Administrator until a threshold is set (safest default) | Setting `payments.adminRefundLimitRwf` | 2026-12-14 | Session default |
| D-25 | Upgrade rule | A new period starts at the new tier; unused value of the old tier is credited against the price | Membership service | 2026-12-14 | Session default |
| D-28 | Launch languages | English only; locale files ready for French and Kinyarwanda | Locale files | 2026-12-14 | Session default |

The other decisions (company registration, NCSA registration and hosting, VAT and EBM, editors, launch content, pillar leads, target organisations, budget) cannot be defaulted by software and remain open above. They block go-live, not the build.
