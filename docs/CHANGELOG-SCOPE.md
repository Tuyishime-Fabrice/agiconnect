# Scope Change Log

Version 0.1, 14 December 2026. Status: draft for founder approval at Gate 1.

This log records every SRS v2.0 requirement that was moved between releases, merged, split, reduced, extended or dropped, and every new requirement added in Phase 3. Ground rule 2 of the build prompt requires it. If a requirement is not listed here, it is unchanged and keeps its SRS release.

**Change types**

- **Pulled forward**: moved to an earlier release.
- **Deferred**: moved to a later release.
- **Reduced**: kept in the release with less scope; the remainder is deferred.
- **Split**: one part stays, one part moves.
- **Merged**: combined with another requirement or entity.
- **Extended**: kept, with additions.
- **Clarified**: same intent, wording made testable or a missing definition supplied.
- **New**: not in the SRS.

**Standards are never weakened.** No quality, security, privacy, accessibility or performance standard in the SRS (for example PAY-02, IAM-06, NFR-01, NFR-06, NFR-08) has been relaxed. Where this log tightens one, it says so.

Story IDs refer to [BACKLOG.md](BACKLOG.md).

## 1. Functional requirements

| SRS ID | Change | What changed | Reason | SRS release | New release | Stories |
|---|---|---|---|---|---|---|
| PUB-01 | Reduced | 18 public pages cut to 12 templates: Home; About (vision, mission, team); Membership and pricing; Pillars index and one live pillar template; Events; Opportunities preview; Partners; Insights and news; Contact; Join; Certificate verification; Legal. Vision & Mission merge into About. Programmes, Webinars, Mentorship, Entrepreneurship, Competitions and Research become sections of pillar pages or filters of Events. The six static pillar pages become one live template | Overlapping pages confuse visitors and each needs content upkeep; live pillar pages show activity instead of brochure text | MVP | MVP | PUB-S02 to PUB-S06 |
| PUB-02 | Clarified | Pages and news are edited in the AGI admin itself (draft, preview, schedule, sanitised rich text). The SRS allowed either a headless CMS or admin-built pages; this picks admin-built | Removes a second system to host, patch and secure for a two-developer team | MVP | MVP | PUB-S01 |
| IAM-07 | Extended | Permission matrix rewritten for 10 roles (section 3 below) and scoped roles (pillar lead, Circle lead) | Fewer, clearer roles; scoping needed for pillar leads | MVP | MVP | IAM-S09 |
| IAM-09 | Clarified | The SRS refers to "PRV requirements" that it never defines. They are now explicit stories built from SRS sections 10.2 and 10.3 | Makes data subject rights testable | MVP | MVP | PRV-S01 to PRV-S05 |
| PRF-01 | Extended | Adds career stage, goals (structured), open to introductions, introduction topics, low-data preference | Feeds onboarding, matching, recommendations and the directory | MVP | MVP | PRF-S01, ONB-S01, ONB-S02 |
| PRF-04 | Extended | Students can verify by an approved institution email domain as an alternative to uploading proof | Cuts manual verification work for 1 to 5 admins | MVP | MVP | PRF-S04, PRF-S05 |
| MEM-01 | Reduced (configuration) | Nine tiers replaced by four: Explorer, Member (student and early-career rate), Professional, Organisation. Graduate, Early-Career and Senior become profile attributes. Tier configuration itself is unchanged | Nine tiers for about 200 paid members means tiny groups, more verification paths and a confusing join flow | MVP | MVP | MEM-S01, MEM-S02 |
| MEM-03 | Clarified | Discount codes renamed "waiver codes" with the same fields (fixed or percentage, usage limit, expiry, tier restriction) | Naming matches the main use (scholarships and fee waivers). Effort saving is negligible | MVP | MVP | MEM-S04 |
| MEM-04 | Extended | Used to grant Mentor & Expert Fellow as earned recognition with a recorded reason, shown as a badge | Fellow is recognition, not a product to buy | MVP | MVP | MEM-S05 |
| MEM-05 | Split | Admin-managed organisation seats (assign, remove, seat limit) in the MVP. Self-service by an organisation admin (invitations, reassignment) stays R2 | Organisations are the main revenue line and need seats from launch; self-service can wait | R2 | MVP (admin-managed) and R2 (self-service) | MEM-S06 |
| PAY-05 | Pulled forward (conditional) | Instalments become a "Could" in the MVP, and a "Must" if any individual tier is priced above about RWF 20,000 a year | Annual fees above that level are hard for students to pay at once | R2 | MVP (conditional) | MEM-S07 |
| DSH-01 | Extended | Home feed adds rule-based recommendations with a reason line and a first-week checklist. "Next step on the Contribution Ladder" becomes "next suggested action" until ladder levels arrive in R2 | Personal relevance from day one; ladder levels are R2 | MVP | MVP | DSH-S02, DSH-S03, ONB-S03 |
| NTF-02 | Extended | Adds WhatsApp as an opt-in channel with its own consent record, outbound templates only, quiet hours 21:00 to 07:00 Kigali time for non-urgent messages, and a monthly cost cap | WhatsApp is where members already are; consent and cost must be controlled | MVP | MVP | NTF-S01, NTF-S06 to NTF-S08 |
| EVT-01 | Extended | Adds CPD hours per event | Feeds the CPD ledger | MVP | MVP | EVT-S01 |
| EVT-05 and EVT-09 | Split | QR check-in uses a simple web scanner page in the coordinator's phone browser in the MVP. The dedicated check-in app view with the 3-second target (EVT-09) stays R2 | QR check-in is already MVP in EVT-05; a browser page is the cheapest way to deliver it | EVT-05 MVP, EVT-09 R2 | EVT-05 MVP (web scanner), EVT-09 R2 | EVT-S06 |
| SPK-01 | Reduced | Speaker becomes a contact on the event (name, title, organisation, bio, photo, consent to publish). Expertise, conflicts of interest, internal notes and ratings history move to R2 | Speaker CRM is admin cost before member value | MVP | MVP (reduced) and R2 (remainder) | EVT-S10 |
| SPK-02 | Deferred | Speaker workflow pipeline (prospect to thanked) | Track in a spreadsheet until R2 | MVP | R2 | none |
| OPP-01 | Extended | Adds source trust level, stored verification checklist and red-flag fields | Trust is the core differentiator and scams are common | MVP | MVP | OPP-S01, OPP-S03 to OPP-S05 |
| OPP-02 | Extended | Submissions from organisations with an active agreement and confirmed domain are trust level 1 and get light review; level 3 needs a second editor | Matches review effort to risk; keeps the queue manageable | MVP | MVP | OPP-S02 to OPP-S04 |
| OPP-05 | Extended | Members are prompted once after the deadline to report their outcome | Outcomes are the evidence sponsors pay for | MVP | MVP | OPP-S09 |
| OPP-06 | Extended | Listings show "Verified by AGI on [date]", the trust level in plain words and a How we verify link | Makes verification visible | MVP | MVP | OPP-S07 |
| COM-02 | Split and pulled forward | Circles (create, join or apply, capacity, meetings as events, attendance, completion certificate) move to the MVP without discussion spaces | Small learning groups are the core learning promise | R2 | MVP (no spaces) and R2 (spaces with COM-01) | CIR-S01 to CIR-S05 |
| COM-03 | Pulled forward | Member directory moves to the MVP, opt-in, hidden by default, phone never shown | Networking value from day one | R2 | MVP | PPL-S01 |
| COM-04 | Replaced in the MVP | Direct messages stay R2. In the MVP, introduction requests (new) give a safer, consent-based way to connect | Open messages are risky and empty early on | R2 | R2 | PPL-S02, PPL-S03 |
| COM-05 | Split and pulled forward | Code of conduct acceptance and reporting for profiles and introductions move to the MVP. Reporting of posts, comments and messages stays R2 with those features | Needed as soon as members can contact each other | R2 | MVP (profiles and introductions) and R2 (posts and messages) | PPL-S04 |
| MNT-01 | Split and pulled forward | A mentor flag and topics on the profile (apply, admin approves) move to the MVP. Full mentor profiles with capacity per cohort stay R2 with cohorts | Mentors can be found through the directory and introductions without cohort tooling | R2 | MVP (flag) and R2 (full profiles) | PPL-S05 |
| LIB-07 | Split | Curated, ordered pathway lists (Foundation, Practitioner, Leader) on pillar pages in the MVP. Progress tracking stays R3 | Gives each pillar a clear pathway at almost no cost | R3 | MVP (lists) and R3 (tracking) | LIB-S04 |
| REC-02 | Pulled forward (simplified) | Contribution points ledger (append-only, rules set by the Super Administrator, shown on the profile) moves to the MVP | Visible contribution from the start | R2 | MVP | REC-S04 |
| REC-03 | Unchanged release | Badges and Contribution Ladder levels stay R2; the Fellow badge from MEM-04 is the only MVP badge | Keep gamification simple | R2 | R2 | MEM-S05 |
| PRT-01 | Merged | Partner records merge into one Organisation record (employer, partner, sponsor, university, organisation member) with contacts, status, logo permission, agreement dates, value and confirmed domains | Speaker, partner and corporate records overlapped | MVP | MVP | ORG-S01 |
| PRT-02 | Extended | Sponsors can also be linked to Circles and pillar sponsor slots | Pillars need a sponsor slot | MVP | MVP | ORG-S02 |
| ADM-03 | Extended | The MVP moderation queue also covers reported members and introductions, not only opportunities | Needed once introductions exist | MVP (opportunities) | MVP (opportunities, members, introductions) and R2 (community) | ADM-S05 |
| RPT-01 | Extended | Adds activation, outcomes by source and trust level, and the other MVP metrics in MVP-SCOPE section 3 | Measure what the MVP promises | MVP (core) | MVP (core, extended) | RPT-S01, RPT-S02 |
| RPT-04 | Split and pulled forward | A simple renewal cohort table and a list of members inactive for 60 days move to the MVP. Full cohort analysis stays R2 | Churn must be visible before the first renewals | R2 | MVP (simple) and R2 (full) | RPT-S05 |
| AI-01 | Split and pulled forward | Rule-based recommendations with reasons and an off switch move to the MVP. Model-based recommendations stay R3 | Relevance without machine learning cost | R2 (rules), R3 (models) | MVP (rules), R3 (models) | DSH-S03 |

## 2. New requirements (not in the SRS)

| New ID | Requirement | Reason | Release | Stories |
|---|---|---|---|---|
| ONB-01 | Onboarding wizard under 3 minutes capturing pillars, goals, career stage, skills, location | Personal from the first screen | MVP | ONB-S01 |
| ONB-02 | Introductions availability, WhatsApp opt-in and privacy defaults captured at onboarding | Consent and control up front | MVP | ONB-S02 |
| ONB-03 | First-week checklist with three suggested actions; activation tracked | Drives activation | MVP | ONB-S03 |
| OPP-09 | Source trust levels 1 to 3 with review targets of 24, 48 and 72 hours | Faster publishing for trusted sources, more care for unknown ones | MVP | OPP-S03 |
| OPP-10 | Stored verification checklist per item; second editor for level 3 | Consistent, auditable verification | MVP | OPP-S04 |
| OPP-11 | Red-flag rules that block publication | Scam protection | MVP | OPP-S05 |
| PPL-01 | Introduction requests with reason, note, limits, one-tap accept or decline, contact shared only on acceptance | Safe, high-value networking without open messages | MVP | PPL-S02, PPL-S03 |
| NTF-06 | WhatsApp outbound template channel through the official WhatsApp Business Platform | Reach members where they are | MVP | NTF-S06, NTF-S07 |
| NTF-07 | WhatsApp cost projection and monthly cap | Budget control | MVP | NTF-S08 |
| NTF-08 | Quiet hours 21:00 to 07:00 Kigali time for non-urgent messages | Respect members' time | MVP | NTF-S01 |
| DSH-03 | Low-data mode | Usage on prepaid bundles | MVP | DSH-S05 |
| DSH-04 | Five-item navigation: Home, Opportunities, Events, People, Me | One clear structure instead of four overlapping ones | MVP | DSH-S01 |
| REC-05 | CPD hours ledger from attendance, with admin adjustments | Tangible value for professionals | MVP | REC-S02 |
| REC-06 | CPD statement PDF for any date range | Proof for employers and professional bodies | MVP | REC-S03 |
| ADM-07 | Today triage screen | A part-time admin clears queues in under 45 minutes | MVP | ADM-S04 |
| ADM-08 | Configurable pillar taxonomy with pillar leads | Pillar model can change without code | MVP | ADM-S07 |
| RPT-05 | Pillar health and opportunity outcomes by source | Evidence for pillar leads and sponsors | MVP | RPT-S06 |
| PRV-06 | Written and rehearsed incident runbook, including NCSA notification within 48 hours | Law 058/2021 breach notification | MVP (go-live gate) | PRV-S06 |
| FND-01 | Mock payment provider that cannot run in production | Test every payment path without real money | MVP | F-14 |
| CMS-10 | About page Team section and FAQ (home and Membership), both managed in admin without code changes | Session user request, Forest and Terracotta Phase 1 (2026-12-18) | MVP | Phase 1 |
| NTF-09 | Newsletter sign-up (home and footer) with topics, explicit consent, double opt-in and one-click unsubscribe (RFC 8058); subscribers included in data export and deletion | Session user request, Phase 1 | MVP | Phase 1 |
| RPT-06 | Home page numbers (members, events, partners) counted without demo data, hidden until an admin turns them on | Session user request, Phase 1 | MVP | Phase 1 |
| EVT-10 | Webinars page inside Events: speakers with photo and role, language, price and Register; Kigali time and the visitor's own time zone; confirmation email with Google Calendar and .ics links; reminders 1 day and 1 hour before; past webinars with recording, slides and summary under the existing access rule | Session user request, Forest and Terracotta Phase 2 (2026-12-18) | MVP | Phase 2 |
| OPP-12 | Remote jobs page inside Opportunities with filters for country, field, level, remote or hybrid, and paid or unpaid; each listing shows employer, salary, eligible countries, deadline, who checked it and when, and the official apply link | Session user request, Phase 2 | MVP | Phase 2 |
| OPP-13 | Separate Internships and Scholarships pages. An internship is labelled "Paid" only when staff mark the pay as confirmed | Session user request, Phase 2 | MVP | Phase 2 |
| OPP-14 | "Report this listing" on every opportunity (sign-in link for visitors), WhatsApp share links on jobs and events, and link previews (Open Graph and Twitter cards) | Session user request, Phase 2 | MVP | Phase 2 |
| MEM-07 | Monthly session allowance set per tier in admin (Member and Professional: 4 a month). Members request a session; staff schedule, complete or decline it with a reason; the dashboard shows "2 of 4" | Session user request, Phase 2 | MVP | Phase 2 |
| MEM-08 | Membership benefits section and a comparison table of all plans with a working button for each plan. Listings stay free for everyone; nothing promises a job; features not live yet say "Coming soon" | Session user request, Phase 2 | MVP | Phase 2 |
| NTF-10 | Email alerts for chosen fields and listing types. Members whose plan includes early alerts get new listings on the day they are published; everyone else gets them in the weekly digest | Session user request, Phase 2 | MVP | Phase 2 |
| CMP-02 | Split and pulled forward: hackathons become an event type with team size, rules, project deadline, prizes (shown only once staff enter them, otherwise "Prizes to be announced") and results. Registered people send a project link until the deadline; staff see projects on the registrations list. Judging rubrics, judge assignment and scoring stay R3 | Session user request, Forest and Terracotta Phase 3 (2026-12-18) | MVP (link submission) and R3 (judging) | Phase 3 |
| MNT-01 | Extended: a Mentorship page under Learn lists approved mentors who show in the directory, with topics and spaces left this month. Members on Member and Professional ask a mentor through an introduction request with the reason "mentoring", which an approved mentor can receive even when closed to general introductions; each mentor's monthly limit is enforced. Cohorts and matching (MNT-02 to MNT-06) stay R2 | Session user request, Phase 3 | MVP | Phase 3 |
| CMS-11 | New: member success stories. Members send a story with explicit consent; staff review and publish it, or add one only with recorded written consent. Members can take their story down at any time; it is removed at once, and stories are deleted when an account is erased. The home page shows featured stories only, and the section is hidden when there are none (the placeholder testimonials were removed) | Session user request, Phase 3 | MVP | Phase 3 |
| PUB-08 | New: one site search across open opportunities, public events, the library, articles and published stories, grouped by kind with counts. Published courses joined in Phase 4. Uses word matching on titles and summaries without a search server, in line with the PostgreSQL-only search decision | Session user request, Phase 3 | MVP | Phase 3 |
| LIB-07 | Pulled forward and changed from R3: short courses built inside AGI Connect (Option A in PHASE4-LEARNING-PLAN.md). Staff write courses, text-first lessons, an optional video link with its size (never embedded), optional PDF notes to download and read offline, and a multiple-choice quiz in admin. Members' progress is tracked per lesson; the quiz opens once every lesson is done; passing issues a certificate checkable on Verify and adds CPD. Courses are open to every free account or to paid plans only, set per course. Courses join site search. One pilot course, "Spot a fake opportunity", is seeded as a draft. Pathways of resources and events with progress stay R3 | Session user request, Phase 4 (2026-12-18), Option A chosen | MVP (courses) and R3 (pathways of resources) | Phase 4 |
| IAM-02 | Reduced at launch: email confirmation becomes a setting, off while no email service is connected, so a new account works at once and a taken address is refused with a clear message. Back to the SRS behaviour (24-hour link, resend, unconfirmed accounts kept out of member features) when the setting is turned on | Session user request, launch (2026-12-22), A-26 | MVP | Launch |
| PAY-01 | Reduced at launch: no payment provider yet, so paid plans and paid tickets show "open soon" and checkout is refused before a payment exists; the free plan, staff grants, waivers and offline payments work. Full mobile money checkout returns when an aggregator is connected (D-06) | Session user request, launch (2026-12-22), A-27 | MVP | Launch |
| LIB-08 | New: AGI Learn, a learning space on its own subdomain (LMS Phase 1). Courses are split into modules; lessons are reading or YouTube video (summary and key points), and can be optional. Learners get a catalogue with search and filters (pillar, level, free or paid, length), a course page with one main action (Enroll, Continue or Upgrade), a course player (outline with ticks and locks, a drawer on phones, progress bar, Previous, Mark as complete, Next, reopening at the last lesson) and My learning (continue, courses with progress, deadlines, feedback, certificates). Lesson progress moves from the enrolment to its own table. Quizzes inside lessons, assignments (Phase 2) and the full course builder, grading and reports (Phase 3) follow | Session user request (AGI Learn brief), A-29 to A-31 | MVP | LMS Phase 1 |
| LIB-09 | New: quizzes inside lessons and assignments in AGI Learn (LMS Phase 2). Quiz lessons have a pass mark, a number of attempts, an optional time limit, answers saved as they are chosen, and explanations shown once passed or out of attempts. Assignment lessons take a written answer, a link and private files (20 MB, checked on the server), keep every version, and are approved or sent back with feedback by staff, with emails both ways. My learning shows due dates and feedback. The Demo course gains an optional practice module with one of each. The course builder, grading queue, gradebook export and reports remain Phase 3 | Session user request (AGI Learn brief), A-32 to A-34 | MVP | LMS Phase 2 |
| LIB-10 | New: course builder, grading and reports in AGI Learn (LMS Phase 3). A tabbed course page with an outline that reorders by drag or keyboard, a lesson editor with a rich text toolbar and YouTube paste, quiz and question builders with reordering, assignment settings, publish checks and a learner preview. A new Instructor role builds and grades only their own courses and sends them for review. A grading queue across courses, a gradebook with CSV export, a course report (weekly enrolments and completions, quiz scores, where learners stop), certificate rules (on completion, every lesson, or by hand) and a learner certificate page with a QR code and "Add to LinkedIn" | Session user request (AGI Learn brief), A-35 to A-38 | MVP | LMS Phase 3 |
| LIB-11 | Completed against the AGI Learn brief: true or false and short answer questions (accepted answers, or marked by an instructor from the grading queue), assignment grades in points with an optional rubric scored per criterion, a pass mark that approval must meet before an assignment counts toward the certificate, a resubmission setting with the due date as the limit, and a course filter in the grading queue | Session user request (gaps found against the AGI Learn brief), A-39, A-40 | MVP | LMS Phase 3 |

## 3. Roles (SRS section 3)

| SRS role | Change | New model |
|---|---|---|
| Visitor | Unchanged | Visitor |
| Explorer, Student, Professional | Merged | Member; entitlements come from the tier |
| Mentor | Reduced | Mentor flag on the profile (apply, admin approves) |
| Speaker | Dropped as a role | Speaker is a contact on an event (tag) |
| Content contributor | Dropped as a role | Permission granted when LIB-05 arrives in R2 |
| Community moderator | Unchanged | Moderator (two-factor mandatory) |
| Event coordinator | Unchanged | Event coordinator (two-factor mandatory) |
| Corporate administrator | Deferred | Organisation admin, R2 with self-service seats |
| Administrator | Unchanged | Administrator |
| Founder / Super Administrator | Unchanged | Super Administrator with break-glass account |
| (new) | New | Pillar lead, scoped to one pillar |
| (new) | New | Circle lead, scoped to one Circle |
| (new) | New | Opportunities editor (the SRS gave publishing only to Administrators) |

Super Administrator safeguards (SRS section 3.1) are unchanged.

## 4. Journeys (SRS section 4)

| Journey | Change | New release |
|---|---|---|
| J1 Join and pay | Redesigned: onboarding wizard, network detection, waiting screen, receipts by email and in-app | MVP |
| J2 Attend an event | Extended with CPD entry | MVP |
| J3 Find and apply | Extended with an outcome prompt after the deadline | MVP |
| J4 Mentorship | Deferred with MNT-02 to MNT-06 | R2 |
| J5 Publish a verified opportunity | Redesigned with trust levels and checklist | MVP |
| J6 Corporate onboarding (self-service) | Replaced in the MVP by J10 (admin-managed); self-service in R2 | R2 |
| J7 Request an introduction | New | MVP |
| J8 Join and complete a Circle | New | MVP |
| J9 Administrator's morning triage | New | MVP |
| J10 Organisation onboarding (manual) | New | MVP |

## 5. Data model (SRS section 7)

| SRS entity | Change |
|---|---|
| Organisation, Partner / Sponsorship, Speaker | Merged into Organisation and OrganisationContact. EventSpeaker links an event to a contact or a user |
| DiscountCode | Renamed WaiverCode (same fields) |
| MemberProfile | Extended: career_stage, goals, open_to_intros, intro_topics, low_data_mode |
| Opportunity | Extended: source_trust_level, verification_checklist, red_flags |
| Event | Extended: cpd_hours; type includes Circle meeting |
| Circle / CircleMembership | Pulled forward from R2 |
| UserRole | Scope now includes pillar and Circle |
| Pillar | New: configurable taxonomy (was an array of fixed names) |
| IntroductionRequest, CpdEntry, ChannelConsent, PaymentEvent, Receipt, Page, NewsArticle, ImportJob | New |
| Space / Post / Comment, MentorProfile / Cohort / MentorshipMatch / MentorshipSession, Competition / Team / Submission / Score | Unchanged releases (R2, R2, R3) |

## 6. Architecture and operations (SRS section 11)

| SRS item | Change | Reason |
|---|---|---|
| CMS: headless (Strapi or Payload) or admin-built | Admin-built chosen | One system fewer to host and secure |
| Search: PostgreSQL full-text (MVP), Meilisearch later | Unchanged; Meilisearch explicitly out of the MVP | No search server to run |
| Authentication: cookies or JWT, vendor to justify | Recommended: server-side sessions with HTTP-only cookies and CSRF protection; to be confirmed in an ADR at Gate 3 | Single first-party web app; easier revocation for IAM-05 and IAM-08 |
| Repository | One TypeScript monorepo (pnpm workspaces) | Shared types and validation for a small team |
| Repository layout (build prompt 5.1: `packages/ui`, `packages/config`, `packages/types`) | One `packages/shared` (types, Zod schemas, money and phone helpers, rules); UI components live in `apps/web/src/components`; end-to-end tests in `packages/e2e` | Only one web app uses the components; fewer packages to version. Split again if a second app appears |
| Style guide route `/design` (build prompt 4.4) | At `/admin/design`, staff only | Keeps it out of the public sitemap and behind the admin layout |
| Verification document retention (SRS 10.2) | Deletion after 90 days, as the SRS states; an earlier build used 30 days | Aligned to the SRS. Release: MVP |
| Organisation logos | PNG, JPEG or WebP only; SVG refused | SVG can carry script and files are served from the app's own origin (THREAT-MODEL.md). Release: MVP |
| Staff two-factor (SEC-03) | Each authenticator code is accepted once | Replay protection; strengthens the SRS, does not weaken it. Release: MVP |
| Attendance aggregation after 5 years (SRS 10.2) | Not built in the MVP | Not needed before 2031; tracked in RETENTION.md. Release: R2 |
| Bulk certificate rendering in the worker | Certificates render inside the finalise request in the MVP | Fine at launch event sizes; move to the worker before events above a few hundred attendees. Release: R2 |

## 7. Non-functional requirements

| SRS ID | Change |
|---|---|
| NFR-10 | Tightened: onboarding alone must take under 3 minutes (median) within the existing 5-minute registration and profile target |
| NFR-01 | Tightened: per-route JavaScript budget of 170 KB compressed for public pages, enforced in CI, in addition to the 1.5 MB first-load limit |
| All others | Unchanged |

## 8. Appendices

| SRS appendix | Change |
|---|---|
| A. Screen inventory | Public screens follow PUB-01 as reduced. Member screens add Onboarding, People (directory and introductions), Circles, CPD and contribution ledgers. Admin screens add Today, Pillars, Organisations (replacing Partners and Speakers), Circles. Discounts becomes Waiver codes |
| B. Notification catalogue | Adds: introduction received, accepted, declined (email and in-app, cannot opt out of accepted); Circle decision and session reminders; WhatsApp versions of event reminders, payment receipt link, membership expiry and weekly top 5 opportunities (opt-in); opportunity outcome prompt (opt-out allowed) |
