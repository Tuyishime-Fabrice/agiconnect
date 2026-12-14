# AGI Connect: Market and Competitor Research (Phase 1) and Critical SRS Assessment (Phase 2)

Prepared for Karara Benon, CEO, DATA+ Consultant Ltd, Kigali. Research access date: December 2026. Currency assumption: USD 1 is treated as roughly RWF 1,450 for illustration only (verify against the BNR rate on the decision date).

None of the six benchmark platforms can serve AGI Connect as a ready-made home in Rwanda without significant workarounds. The three creator platforms and Raklet depend on Stripe, which does not accept Rwanda-registered merchants. Hivebrite and Higher Logic cost more than AGI's likely first-year revenue. Glue Up is the only one with a documented African mobile money route (Flutterwave via its Paygage gateway). We therefore recommend a lean custom build that borrows proven patterns from these platforms. The current SRS should be refocused so that networking, verified opportunities and WhatsApp-first engagement arrive in the MVP, while back-office CRM features wait.

## TL;DR

- **Buy is not realistic; borrow patterns and build lean.** Circle, Mighty Networks and Raklet take payments through Stripe, and Stripe's global availability list does not include Rwanda. Hivebrite's official pricing starts at USD 8,000 per year (about RWF 11.6M), and Higher Logic is quote-based at enterprise levels. Only Glue Up documents an Africa gateway (Paygage, default Flutterwave), and Flutterwave confirms MTN MoMo and Airtel Money collection for Rwandan businesses. No platform documented Rwanda data hosting, so any SaaS route needs NCSA authorisation under Law 058/2021.
- **The SRS is thorough but upside down for an early community.** It puts speaker CRM, partner CRM, discount codes and refunds in the MVP and defers the whole community layer (directory, discussions, Circles, DMs, mentorship) to R2. It also defines 9 membership tiers for about 200 paid members in Year 1. The member value that drives renewal (people, opportunities, recognition) is postponed while admin cost is front-loaded.
- **Differentiate on trust and outcomes, not on features.** AGI Connect can beat conventional association platforms on: verified opportunities with tracked outcomes; interest-based onboarding feeding a personalised weekly WhatsApp/email digest; lightweight "request an introduction" networking; a visible contribution ledger; and RWF mobile money payments. The six pillars should become programme tracks with owners, cohorts and outputs, not menu categories. "Careers & Opportunities" and "Research & Knowledge" should be cross-cutting services rather than pillars.

## Key Findings

1. **Payments are the hard filter.** Circle documents that its paywalls are "powered by Stripe" and available "in most countries supported by Stripe". Mighty Networks' developer docs state it "uses Stripe to securely process all web-based payments". Raklet's help centre calls Stripe its "primary payment gateway", with PayPal and Authorize.net only by custom integration. Stripe's global page (checked December 2026) lists Kenya, Nigeria, Ghana, Côte d'Ivoire and South Africa in Africa, but not Rwanda; in Rwanda, Stripe only supports payouts to Rwandan bank accounts from US or UK senders (Stripe changelog, 28 January 2026). Glue Up is the exception: its helpdesk says Paygage "is the advanced payment integration gateway available to our customers in Africa (the default gateway is Flutterwave)".
2. **Rwanda's payment rails are ready for a custom build.** IremboPay's official site states: "We are licensed by the National Bank Of Rwanda (BNR) and the Payment Card Industry Data Security Standard (PCI-DSS)". An Irembo press release of 8 March 2024 says it attained PCI DSS compliance in December 2023 and is recognised by NCSA's Data Protection and Privacy Office as a data controller and processor. It supports MTN MoMo, Airtel Money, cards and bank channels in RWF, USD, EUR and GBP, with a REST API in Java, Python and JavaScript/Node. Flutterwave states that "Rwandan businesses can use the following collection methods: card payments and Mobile Money, which include MTN Mobile Money and Airtel Money", and allows MoMo wallets for payouts. DPO Pay lists MTN MoMo and Airtel Money for Rwanda. Paystack's Rwanda page still says mobile money is "coming soon". We could not verify Pesapal for Rwanda.
3. **Mobile money is the default wallet; smartphone data is the constraint.** RURA counted 7,691,127 mobile money subscriptions at June 2025 (Q2 2025 report), and MTN Rwanda reported 5.8 million active MoMo users in Q3 2025 (KT Press, November 2025). Internet figures conflict and must be read carefully: RURA's Q2 2025 report gives 72.91 internet subscriptions per 100 inhabitants at June 2025 (SIM-based, down from 73.93; its Q1 2026 report shows 73.95 mobile internet subscriptions per 100), DataReportal counted 4.93 million internet users at the start of 2025 (about 34 percent), and a GSMA figure quoted by AU-Startups puts unique mobile internet subscribers at 21 percent in 2025 with smartphone penetration around 35 percent in 2024. Our reading is that AGI's audience (urban students and professionals) is online, but many people outside it are not. Low-data design and WhatsApp/SMS fallbacks matter for reach.
4. **Data localisation applies to every option.** Under Law 058/2021, Article 50, storage of personal data outside Rwanda requires a registration certificate from the supervisory authority (NCSA's Data Protection and Privacy Office). The DPO FAQ explains that authorisation to transfer is handled during controller or processor registration. None of the six SaaS platforms documented a Rwanda hosting option in the material we reviewed. Using any of them is legally possible, but only with NCSA authorisation obtained before launch.
5. **The strongest product ideas are already proven elsewhere.** Hivebrite pairs Opportunities, Projects and Organization Profiles with 1:1 and group mentoring, AI Matching, engagement scoring and, since 2026, a WhatsApp channel. Higher Logic Thrive adds Mentor Match, Volunteer Manager, job boards, CE credit tracking and an AI assistant that falls back to "ask the humans". Zindi shows that competitions build a talent signal employers can search. AGI Connect should copy these patterns selectively.

## Details

### Part A. Method and evidence standards

Evidence is tagged in three classes:
- **(D) Documented capability**: the vendor's official site, help centre or developer docs.
- **(C) Customer or independent evidence**: review sites such as G2, Capterra, GetApp and Software Advice; press; regulators; academic papers.
- **(A) Our assessment**: professional judgement, labelled as such.

We have treated vendor marketing as a claim, not proof. Where third-party pricing conflicted with the vendor's own page, the vendor page prevails and the conflict is noted. Pricing changes often; every figure should be reconfirmed in writing before procurement.

### Part B. Platform profiles

#### 1. Hivebrite (hivebrite.io)
- **Positioning:** a white-label community platform for associations, alumni networks, nonprofits and corporate communities. Its homepage says "Over 2,000 organizations have chosen Hivebrite to power their communities across the globe" (vendor claim; GetApp and G2 listings quote Hivebrite as saying "over 1,500 organizations", and its LinkedIn page says "over 1000 customers"), with named customers including Stanford, WHO, Obama Foundation and the American Psychological Association (D).
- **Members and networking (D):** directory with rich profiles, messaging and group chat, groups and autonomous sub-communities, forums, live feed, member map, and mentoring (1:1 and group). It also offers "Opportunities, Projects, and Organization Profiles", AI Matching for 1:1 connections, and AI search and content recommendations.
- **Events (D):** tickets, RSVPs and waitlists, plus a Zoom integration on all plans.
- **Membership and payments (D):** a full membership suite with digital cards, group memberships, promo codes and "multiple gateways". Its monetisation page names Stripe, PayPal and Square and mentions "regional payment options". We found no documentation of MTN MoMo, Airtel Money, Flutterwave or RWF support; this is unverified.
- **Engagement and AI (D):** analytics and engagement scoring/ladder, "Unlimited Member Journeys", automations, AI agents and an MCP connector. A WhatsApp channel ("If your members already live on WhatsApp, meet them there") appears on the official pricing page. Its ASAE landing page describes members registering for events or getting mentor matches "straight from a WhatsApp thread".
- **Mobile (D):** a fully white-labelled iOS/Android app, offered as an extension.
- **Pricing:** the official pricing page (modified 19 November 2026) shows Focus from USD 8,000/year and Custom from USD 20,000/year, both billed annually, with unlimited members (D). Innoloft's 2026 comparison, quoting Hivebrite, says branded app, email campaign and WhatsApp channels cost USD 2,300/year each, and that Custom plans include API and SSO (C). Older third-party articles quoting "Core USD 895/month" conflict with the official page and appear to describe a previous plan structure.
- **Customer evidence (C):** G2 (December 2026, 262 reviews) says users "most consistently praise Hivebrite's responsive customer support and its all-in-one community tools". A third-party review summary notes frustration from organisations needing custom workflows.
- **Assessment (A):** the closest functional match to AGI's vision, especially on opportunities, mentoring and WhatsApp. It is unaffordable at AGI's Year 1 scale and has no proven Rwandan payment path.

#### 2. Circle (circle.so)
- **Positioning:** a community, course and event platform for creators and brands.
- **Capabilities (D):** spaces for discussions, events and live streams, courses, member profiles, workflows, AI features and paywalls. Paywalls support subscriptions, one-time fees, instalments and coupons, with payments analytics.
- **Payments (D):** Stripe only. Circle says "Circle paywalls are powered by Stripe" and lists over 25 local currencies. A Circle engineer stated publicly that paywalls could not be offered in some countries because of "hard Stripe-Country regulatory issues".
- **Pricing (C, October 2026 reviews):** Professional about USD 89/month billed annually with a 2 percent transaction fee; Business about USD 199/month at 1 percent; a higher tier at about USD 419/month; Circle Plus custom at 0.5 percent with branded apps. All fees sit on top of Stripe. Reviewers also note an Email Hub add-on at about USD 99/month for 10,000 contacts.
- **Mobile (C):** the free Circle app on every plan; branded apps only on Circle Plus.
- **Assessment (A):** excellent day-to-day discussion and course UX, but weak on association needs (no opportunity board, verification or partner management). It is unusable for RWF mobile money without an external payment workaround.

#### 3. Mighty Networks (onmighty.com, also referred to as Mighty)
- **Positioning:** a creator and brand community with courses, events and livestreaming.
- **Capabilities (C, D):** spaces, courses with quizzes, cohorts, badges and certificates on every plan, livestreaming (20 hours/month on Launch), an AI "Co-Host", automations, and APIs/MCP from the Scale tier.
- **Payments (D):** Stripe for web payments. Official docs list transaction fees of 2 percent on Launch, 1 percent on Scale and 0.5 percent on Growth. They also state "Apple charges a 15% transaction fee" on iOS purchases.
- **Pricing (C, October 2026):** Launch USD 79/month billed annually (USD 950/year), Scale USD 179/month, Growth USD 354/month, and Mighty Pro custom (branded apps).
- **Assessment (A):** strong learning-plus-community model, and its badges and certificates match AGI's recognition goals. Like Circle, it is blocked on Rwandan payments and offers no opportunity verification.

#### 4. Glue Up (glueup.com)
- **Positioning:** an all-in-one association, chamber and nonprofit platform: CRM, membership, events, email, finance, community and separate member and organiser apps. Formerly EventBank.
- **Capabilities (D, C):** membership packages with automated renewals, prorations and corporate/multi-member accounts. Events include website builder, ticketing, check-in and badge printing. It has a Training suite with CPE/CPD credits, plus finance integrations with QuickBooks, Xero and Sage, and an AI copilot (listed on GetApp).
- **Payments (D):** Paygage is the Africa gateway, defaulting to Flutterwave, with weekly settlement and onboarding of up to two weeks. Instalment payments work only with Paygage or Stripe. On Glue Up's Chinese gateway (Adapay), its help page states a 2 percent Glue Up charge on top of the processor fee. We could not confirm whether a similar platform fee applies to Paygage Africa; ask in writing.
- **Pricing (D):** the official pricing page shows Professional from USD 3,000 to 6,500/year and the next tier from USD 8,000 to 18,500/year.
- **Customer evidence (C):** Software Advice shows 4.5 stars from 201 reviews. Capterra notes that 93 percent of reviewers are small businesses.
- **Assessment (A):** the best fit among the six for membership administration and African payments. Its networking and opportunity experience is thinner than Hivebrite's. Most credible "buy" option for Phase A if budget allows.

#### 5. Raklet (raklet.com)
- **Positioning:** low-cost membership management for clubs, associations and small nonprofits.
- **Capabilities (D):** member CRM, plans and signup forms, events, community discussion boards, job board, email and SMS, digital membership cards, REST API, and iOS/Android apps from Essentials.
- **Payments (D):** Stripe primary; PayPal and Authorize.net by custom integration.
- **Pricing (D):** Free (100 contacts, 4 percent plus USD 0.60 per charge); Essentials USD 49/month annual (500 contacts, 3 percent plus USD 0.60); Professional USD 99/month annual (1,000 contacts, 2 admins, 2 percent plus USD 0.60); Premium from USD 399/month (10,000 contacts, 5 admins, 1 percent plus USD 0.60). A third-party review lists custom branded apps at USD 299/month (C).
- **Customer evidence (C):** Software Advice shows 4.7 stars from 94 reviews.
- **Assessment (A):** the right price point and simplicity, but Stripe dependence and contact-based pricing make it a poor Rwandan fit. Its per-charge fee of USD 0.60 is heavy on small RWF student fees.

#### 6. Higher Logic (higherlogic.com: Thrive and Vanilla)
- **Positioning:** enterprise community software for associations (Thrive) and customer communities (Vanilla).
- **Capabilities (D):**
  - Discussions, Q&A, events, automation rules and an AI Assistant that "pulls from your community discussions and resource library materials" and otherwise creates a post to "ask the humans".
  - AI-driven newsletters and digests.
  - Add-ons for "volunteering, mentoring, learning management, credentialing, a mobile app", and "learning and credentialing tools" with "continuing education credits, and certification tracking".
  - Job boards.
- **Payments (A):** Higher Logic relies on an external AMS for dues. We found no Rwandan payment route.
- **Pricing (C):** quote-based. Directories cite USD 24,000/year for Vanilla. Bettermode reports Higher Logic's own materials describing two- to four-month implementations.
- **Customer evidence (C):** GetApp lists Vanilla at 4.4 from 63 reviews. A secondary aggregator reports TrustRadius 5.5/10 and Gartner Peer Insights 3.5/5; we did not verify these at source.
- **Assessment (A):** the most mature association engagement model (mentoring, volunteering, CE). It is far beyond AGI's budget and admin capacity.

#### 7. Additional and African-relevant platforms
- **Zindi (zindi.africa):** an African data science competition platform founded in 2018.
  - Reported membership grew from more than 80,000 members in 190 countries (BusinessDay, February 2025) to 85,000 (Business Post, May 2025) (C).
  - An academic survey of ML competition platforms counted 28 Zindi competitions with USD 146,200 in prizes in 2025 (arXiv, 2026) (C).
  - Profiles show competition history and rankings, and employers can search talent (secondary source, C).
  - Lesson: performance on real problems is a stronger credential than a profile, and AGI should partner with Zindi rather than rebuild it.
- **Opportunity Desk and Opportunities for Africans:** high-volume editorial listing sites for scholarships, fellowships, grants and jobs. They are content sites, not member platforms, with no outcome tracking.
  - Opportunity Desk is still publishing daily (for example, listings dated November 2026).
  - Fraud is a real problem around such content. Africa Check documented fake scholarship posts on Facebook. A South Sudanese case involved fees of USD 50 to 300 per fake application (Talk of Juba, 2019). A reported multi-layer fake scholarship scheme spread mainly "on WhatsApp and Facebook groups" (Abokifx).
  - Lesson: verification is a product in its own right, and AGI can own it.
- **African-built association tools (vendor claims only, not independently verified):** Benofy (Kampala) says it accepts "MTN, Airtel, and M-Pesa payments" with QR tickets for East African associations. membr360 (Nairobi) advertises M-Pesa integration, CPD tracking and digital certificates. They are worth a demo as Phase A candidates, but we found no independent reviews.
- **Rwandan professional bodies (benchmark for local expectations):** ICPAR is the statutory accountancy body.
  - Annual fees: RWF 150,000 for CPA members and RWF 40,000 for CAT, plus a one-time RWF 300,000 building fee.
  - CPD: 20 structured plus 20 unstructured hours per year.
  - Payment is by deposit to listed bank accounts; applications are approved by the Governing Council "within a period of 1-2 months".
  - Lesson (A): the local bar for digital member experience is low. An instant MoMo join with same-day verification would itself be a differentiator.

### Part C. Comparison matrix

| Evaluation area | Platform | What it does well | Limitations | What AGI Connect can learn |
|---|---|---|---|---|
| Positioning | Hivebrite | Clear association and alumni focus, unlimited members | Enterprise price floor (USD 8,000/yr) | Price per organisation, not per member; keep Explorer free |
| Public site and marketing | Glue Up, Hivebrite | Event websites and no-code public pages | Generic templates | Pillar pages must show live activity (next event, open opportunities), not static text |
| Registration and onboarding | Hivebrite (Member Journeys) | Automated, segment-based onboarding flows | Requires admin design time | Interest and goal capture at signup driving a first-week journey |
| Membership and subscriptions | Glue Up | Renewals, prorations, corporate accounts, instalments | Instalments only on Paygage/Stripe | Few tiers, automated renewals, MoMo instalments in R2 |
| Profiles and directory | Hivebrite | Rich profiles, member map, AI people recommendations | Privacy configuration complexity | Opt-in directory with privacy defaults suited to Law 058/2021 |
| Events and webinars | Glue Up | Ticketing, check-in, badges, attendance data | Heavy for small events | QR check-in plus certificate plus points in one flow (already in SRS J2) |
| Jobs, grants, opportunities | Hivebrite; Opportunity Desk | Opportunities tied to organisation profiles; high-volume curation | No verification or outcome tracking found | Verified badge, source trust level, outcome reporting |
| Knowledge library | Higher Logic | AI Assistant grounded in library with human fallback | Enterprise cost | Start with curated, licensed resources; add an assistant only when the corpus is large enough |
| Discussions and networking | Circle, Mighty | Polished spaces, feeds, live rooms | Creator focus, Stripe-only | Few, well-moderated spaces per pillar; avoid empty forums |
| Mentorship | Hivebrite, Higher Logic | 1:1 and group mentoring, Mentor Match | Paid add-ons | Cohort mentoring (Circles) with structured goals is cheaper to run than open matching |
| Competitions and learning | Zindi; Mighty | Leaderboards and talent signal; courses with certificates | Zindi is single-domain | Link to Zindi; host challenge briefs, not infrastructure |
| Certificates and recognition | Mighty, Glue Up | Badges, certificates, CPD credits | Rarely verifiable publicly | Public QR-verifiable certificates (in SRS) plus CPD hours ledger |
| Partners and sponsors | Hivebrite | Organisation profiles linked to opportunities | Little impact reporting | Partner impact reports showing applications, hires and attendance |
| Payments, Africa | Glue Up (Paygage, Flutterwave) | Documented Africa gateway | Fee structure unconfirmed | Adapter pattern with IremboPay or Flutterwave; webhook-only confirmation (already in SRS) |
| Admin dashboard | Glue Up | CRM, finance and events in one place | Learning curve | Unified member timeline, verification queue, one-click actions |
| Analytics and engagement | Hivebrite | Engagement scoring and ladder | Scores can be opaque | Transparent engagement and contribution scores visible to members |
| Mobile and low bandwidth | Circle (free app), Raklet (apps) | Native apps | Apps are heavy; branded apps costly | PWA under 1.5 MB first load plus WhatsApp and SMS, no native app before R3 |
| Automation and AI | Hivebrite, Higher Logic | Agents, MCP, AI digests | Requires clean data | Rule-based recommendations first, AI later (consistent with SRS) |
| Security and residency | All six | Mature SaaS security | No documented Rwanda hosting | Host in Rwanda or obtain NCSA certificate before go-live |
| Pricing | Raklet | Free tier, transparent | Per-charge USD 0.60 fee | Never let fees eat small student payments; price in RWF |

### Part D. Weighted scoring (our assessment, out of 100)

**Method.** Each criterion was scored 0 to 5 using documented capabilities and customer evidence, then multiplied by its weight. The weights reflect AGI Connect's needs, not general market quality:
- Member experience and networking: 20
- Membership and payments fit for Rwanda (MoMo, Airtel, RWF): 20
- Opportunities and careers: 10
- Events and learning: 10
- Admin efficiency for 1 to 5 admins: 10
- Mobile and low-bandwidth: 10
- Cost at AGI scale: 10
- Analytics and AI: 5
- Security and data residency: 5

The scores are judgements, not lab tests. We did not run hands-on trials.

| Platform | Member (20) | Payments RW (20) | Opps (10) | Events/learning (10) | Admin (10) | Mobile (10) | Cost (10) | Analytics/AI (5) | Security/residency (5) | Total |
|---|---|---|---|---|---|---|---|---|---|---|
| Hivebrite | 20 | 8 | 8 | 6 | 8 | 8 | 2 | 5 | 3 | **68** |
| Glue Up | 12 | 16 | 4 | 8 | 8 | 6 | 6 | 3 | 2 | **65** |
| Mighty Networks | 16 | 4 | 2 | 10 | 6 | 8 | 8 | 4 | 2 | **60** |
| Circle | 16 | 4 | 2 | 8 | 6 | 8 | 8 | 4 | 2 | **58** |
| Higher Logic (Thrive) | 16 | 4 | 6 | 8 | 6 | 6 | 2 | 4 | 3 | **55** |
| Raklet | 12 | 4 | 4 | 6 | 8 | 6 | 10 | 2 | 2 | **54** |

**Not scored:** Zindi and Opportunity Desk are single-purpose references, not member platforms. Benofy and membr360 lack independent evidence. No platform exceeds 70, which is itself the key finding: none fits AGI's combination of Rwandan payments, verified opportunities and tiny admin capacity.

### Part E. Answers to the eight research questions

1. **Strongest member experience:** Hivebrite. It has the broadest combination of directory, groups, mentoring, opportunities, AI matching and a WhatsApp channel, backed by 262 G2 reviews praising its support. For pure discussion and course UX, Circle and Mighty feel more polished day to day.
2. **Strongest administration experience:** Glue Up. Its CRM, renewals, finance integrations, event check-in and corporate memberships sit in one system designed for associations and chambers. Hivebrite is second, with better engagement analytics but less finance depth.
3. **Best at membership and payments:** for Africa, Glue Up, because it documents a Flutterwave-backed African gateway and instalments. For transparency of pricing, Raklet, though its Stripe dependence rules it out in Rwanda.
4. **Strongest opportunities and networking:** Hivebrite (Opportunities and Organization Profiles plus mentoring and AI Matching). Zindi is the best example of opportunity linked to demonstrated skill.
5. **Features AGI Connect should adopt:**
   - Member journeys (automated onboarding sequences)
   - Organisation profiles linked to opportunities
   - Engagement scoring visible to admins
   - QR-verifiable certificates
   - Cohort mentoring
   - AI digests later
   - "Ask the humans" fallback for any AI assistant
   - CPD hour tracking (Glue Up, Higher Logic)
   - WhatsApp as a delivery channel (Hivebrite)
6. **Features to redesign for Africa:**
   - Payments: MoMo push via aggregator; RWF integer pricing; instalments; receipts by SMS.
   - Mobile: PWA plus WhatsApp instead of native apps.
   - Directory privacy: opt-in, phone numbers never public.
   - Events: low-data audio-first options and compressed recordings.
   - Opportunity verification with visible source trust levels.
   - Certificates verifiable by short code as well as QR.
7. **Features that would add unnecessary complexity:**
   - Native branded apps
   - Multi-site chapters before a second country exists
   - In-platform livestreaming
   - Fundraising and donations
   - Bidirectional CRM syncs
   - Complex gamification
   - A separate speaker portal
   - Nine membership tiers
8. **Capabilities missing from the SRS:**
   - A WhatsApp channel (opt-in digests, reminders, event links)
   - Employer and recruiter accounts with self-service posting into the verification queue
   - Learning delivery or at least a CPD hours ledger
   - Engagement and churn-risk scoring in the MVP
   - Interest and qualification capture used for matching from day one
   - Source trust levels for opportunities
   - A lightweight introduction request mechanism in the MVP
   - A referral mechanism
   - University and employer partnership onboarding
   - NCSA registration as an explicit project milestone
   - Tax invoicing requirements: Rwanda's electronic billing rules for VAT-registered entities need confirmation with a tax adviser

### Part F. Build versus buy

| Option | Indicative annual cost | Rwanda payments | Data residency | Gaps vs SRS | Verdict (A) |
|---|---|---|---|---|---|
| Hivebrite Focus | from USD 8,000 (about RWF 11.6M) plus channel add-ons | Not documented | NCSA certificate needed | Verification workflow, RWF MoMo | Too costly for Year 1 revenue |
| Glue Up Professional | USD 3,000 to 6,500 (about RWF 4.4M to 9.4M) | Flutterwave via Paygage | NCSA certificate needed | Opportunity verification, outcomes, WhatsApp | Best "buy" for Phase A if affordable |
| Circle or Mighty | about USD 950 to 1,100 entry (about RWF 1.4M to 1.6M) plus 2% | Not possible natively | NCSA certificate needed | Payments, opportunities, admin | Only with external MoMo payment links and manual access grants |
| Raklet | Free to USD 1,188 (Professional) | Not possible natively | NCSA certificate needed | Payments, verification | Not recommended |
| Custom lean build | MVP RWF 22.5M plus RWF 2.5M to 4.0M/yr running | IremboPay or Flutterwave adapter | Host in Rwanda or certificate | None by design | Recommended, with reduced MVP scope |

**Is RWF 22.5M enough? (A)** The SRS team works out to roughly 3.8 full-time equivalents over 22 weeks (PM, UX, two developers, part-time QA and DevOps), or about 84 person-weeks. That equals about RWF 270,000 (about USD 185) per person-week. This is very tight even by Kigali rates, so the stated scope is at high risk of cost overrun, quality cuts or a stalled vendor. Either scope must shrink (our recommendation) or the budget must rise.

### Part G. Phase 2: Critical assessment of the AGI Connect SRS v2.0

**Overall view (A).** The SRS is unusually disciplined for an early-stage product. Its strengths are a payment state machine with webhook-only confirmation, idempotency, append-only audit logs, ASVS L2, privacy by design, IP ownership and a 1.5 MB first-load budget. Those choices are correct and should be kept. The weaknesses lie in product strategy, not engineering: the document specifies an association back office before it has proven a community that people return to.

**1. Product concept and positioning.** "Professional community for finance, data, technology, entrepreneurship and research" is broad. Competitors either own a niche (Zindi for data science) or a function (Opportunity Desk for listings, ICPAR for accountancy regulation). AGI's credible wedge is the trusted career-acceleration network for Rwanda's finance and data professionals and students: verified opportunities, practical learning Circles and introductions to people who can help. Lead with that promise and let the other pillars grow from it.

**2. Feature completeness.** The SRS is comprehensive (about 25 entity groups, 12 roles, around 60 screens), but completeness is not the risk; sequencing is. The missing items are the eight listed in Part E, question 8.

**3. Duplication and unnecessary complexity.**
- **Overlapping record systems:** speaker records (SPK), partner records (PRT) and corporate seats overlap. One "Organisation and Contact" model with tags would cover all three.
- **Duplicated navigation:** the 18 public pages duplicate each other (Programmes, Mentorship, Entrepreneurship, Competitions and six pillar pages). Around 8 public pages would suffice at launch.
- **Overlapping roles:** the 12-role matrix includes roles (Speaker, Contributor, Event coordinator) that could be permissions or tags rather than roles.

**4. User experience and navigation.** Pillars, modules (Events, Opportunities, Library), programmes and tiers give members four overlapping ways to browse. We recommend a home feed of "for you" items, five bottom-navigation items on mobile (Home, Opportunities, Events, People, Me), and pillars as filters and programme tracks.

**5. Membership structure (9 tiers).** Nine tiers for about 200 paid members in Year 1 means some tiers will have a handful of people, and each adds pricing, verification and support work. Recommended structure:
- Explorer (free)
- Member, with a verified student/early-career price
- Professional
- Organisation (corporate or institutional seats)

"Mentor & Expert Fellow" should be earned recognition, not a purchasable tier. Senior and Graduate can be profile attributes. The SRS already makes tiers admin-configurable (MEM), so this is a configuration decision, not a rebuild.

**6. Retention strategy.** Renewal reminders at 30, 7 and 1 days (MEM) and a weekly digest (NTF) are necessary but not sufficient. Retention in professional communities is driven by outcomes. Add:
- An annual "value statement" (events attended, CPD hours, opportunities applied and won, connections made)
- A churn-risk flag based on 60 days of inactivity
- Moving cohort retention analysis from R2 to a simple MVP report

**7. Administrative workload.** With 1 to 5 admins, the MVP queues (student proof verification, opportunity verification, offline payments, refunds, speaker workflow, partner records, moderation) could consume a full-time role. Mitigations:
- Source trust levels: opportunities from known partners publish after light review, and only unknown sources need full checks.
- Student verification by institutional email or a batch upload from partner universities.
- Offline payments limited to corporate invoices.
- Speaker and partner management kept in a spreadsheet until R2.

**8. Technical architecture.** The modular monolith with managed services is the right call. The stack is still wide for a two-developer team: Next.js, NestJS, Strapi or Payload, Redis plus BullMQ, Meilisearch, S3, Terraform. Recommendations:
- Drop the separate headless CMS in the MVP (render pages from the app's own database).
- Use Postgres full-text search only (already the first step in the SRS).
- Defer Meilisearch.
- Choose one framework family to reduce context switching.

The NFRs (10,000 members, 1,000 concurrent users, 99.5 percent uptime, RPO 24h, RTO 8h) are proportionate.

**9. Security and privacy.** These are strong:
- Argon2id
- Mandatory 2FA for admins
- SMS OTP before mobile money
- Break-glass account
- Two-year append-only audit log
- Consent and data subject request entities
- WCAG 2.1 AA

Gaps:
- NCSA controller registration should be a launch gate.
- Hosting must be decided before vendor selection, since it affects cost and architecture.
- Law 058/2021, Article 43, requires the data controller to notify NCSA of a personal data breach "within forty-eight (48) hours after being aware of the incident", and the NCSA DPO FAQ adds a full breach report within 72 hours (Article 44). Processors must notify the controller within 48 hours. Both deadlines need a written incident runbook.
- DM abuse controls are needed when messaging arrives.

**10. Payment integration.** The aggregator adapter, 15-minute expiry, signed webhooks and nightly reconciliation are textbook. Points to confirm:
- IremboPay settles only to bank accounts and negotiates fees per business (IremboPay FAQ).
- Flutterwave offers MoMo wallet payouts in Rwanda.
- Request written fee quotes from both, plus DPO, before choosing.
- Monthly instalments (R2) are valuable for students and should move up if pricing exceeds roughly RWF 20,000 (A).

**11. Reporting and BI.** The MVP KPI dashboard and financial reconciliation are good. Add:
- Activation rate (profile complete plus first action within 14 days)
- Opportunity outcomes (applied, shortlisted, won) by source
- Event-to-renewal correlation
- Partner impact numbers

These are what sponsors will pay for.

**12. Long-term scalability.** The technical scalability is adequate. Organisational scalability is the constraint: chapters (R3) need local volunteer leads and moderation tools more than software.

**13. Financial and operational sustainability.** The illustration below uses our assumed prices of RWF 10,000/year for students and RWF 50,000/year for professionals (assumptions to be replaced by the Stage 1 survey):
- Year 1 paid revenue: 90 students = RWF 0.9M; 110 professionals = RWF 5.5M; total about RWF 6.4M before gateway fees.
- Year 3: 540 students = RWF 5.4M; 660 professionals = RWF 33M; total about RWF 38.4M.

Year 1 membership revenue roughly covers platform running costs (RWF 2.5M to 4.0M) but not staff, events, content or recovery of the RWF 22.5M build. The projected paid share (about 20 percent of all accounts in Year 1 and about 22 percent in Year 3) looks optimistic for a voluntary community (A). ICPAR can charge RWF 150,000 because membership is legally mandatory; AGI must earn every renewal. Corporate and institutional seats (1 to 12 organisations) and sponsorships should be modelled as the primary revenue line, with individual dues as a secondary line.

### Part H. Making the six pillars meaningful

**Structural issue.** "Careers & Opportunities" and "Research & Knowledge" duplicate the Opportunities and Library modules. Members will not understand why a pillar and a menu item are the same thing. We recommend four domain pillars:
1. Finance & Banking
2. Data Science & AI
3. Entrepreneurship & Innovation
4. Leadership & Professional Excellence

Two cross-cutting services sit across all four: Opportunities, and Knowledge & Research.

**Making pillars real (A).** Each pillar should have:
- A named volunteer pillar lead and moderator
- A quarterly programme: one Circle cohort, one flagship event and one practical output such as a case study, dataset brief or policy note
- A pillar-tagged feed of opportunities and resources
- A pathway with three levels (Foundation, Practitioner, Leader) mapped to CPD hours and badges
- A sponsor slot for a partner organisation

Members pick one or two pillars at onboarding, and the system uses them to personalise the digest, event suggestions and introductions. A pillar's health (active members, events, outputs) should appear on the admin dashboard.

### Part I. Improvements

**Table 1. Requirements already in the SRS that should be strengthened or re-sequenced**

| Improvement | Problem addressed | Expected benefit | Implementation complexity | Recommended release |
|---|---|---|---|---|
| Move member directory (opt-in) from COM R2 to MVP | No networking value at launch | Members find peers from day one | Low | MVP |
| Move Circles (COM/MNT) cohort basics to MVP, without pair workspace | Core learning promise deferred | Early retention through small groups | Medium | MVP |
| OPP verification plus source trust levels | Verification queue overload; scam risk | Faster publishing, higher trust | Low | MVP |
| OPP outcome reporting surfaced in RPT | Outcomes collected but not used | Proof of value for members and partners | Low | MVP |
| Reduce MEM tiers from 9 to 4 | Pricing confusion and admin load | Simpler join flow, clearer value | Low (configuration) | MVP |
| REC points and Contribution Ladder, simple version | Recognition deferred to R2 | Visible contribution from the start | Medium | MVP (ledger) / R2 (badges) |
| RPT cohort retention, simple version | Churn invisible until R2 | Early warning on renewals | Low | MVP |
| MEM monthly instalments | Annual fees unaffordable for students | Higher conversion | Medium | R2 (MVP if fee above RWF 20,000) |
| SPK speaker workflow and PRT partner CRM | MVP admin build cost | Budget released for member features | Saves effort | R2 |
| AI rule-based recommendations | Generic digests | Relevance without ML cost | Medium | R2 |

**Table 2. New recommendations not in the SRS**

| Improvement | Problem addressed | Expected benefit | Implementation complexity | Recommended release |
|---|---|---|---|---|
| Intelligent onboarding (pillars, goals, qualifications, availability) in under 3 minutes | Generic first experience | Personalised feed from day one | Low | MVP |
| WhatsApp Business channel (opt-in digest, event reminders, verified opportunity alerts) | Email under-read; WhatsApp is the dominant channel | Higher reach and attendance | Medium | MVP (broadcast) / R2 (two-way) |
| "Request an introduction" via admin or mentor | Open DMs risky and empty early | Safe, high-value networking | Low | MVP |
| Employer and recruiter self-service posting into the verification queue | Admins typing every listing | Scales supply of opportunities | Medium | R2 |
| Verified opportunity badge with public verification log and scam-report guidance | Fake listings common in Africa | Trust as a differentiator | Low | MVP |
| CPD hours ledger linked to events and certificates | No professional development tracking | Tangible value for professionals | Low | MVP |
| Engagement and churn-risk score | Retention blind spots | Targeted re-engagement | Medium | R2 |
| Annual member value statement | Members forget what they gained | Higher renewal | Low | R2 |
| SMS/USSD fallback for payment status and event codes | Low data or no smartphone | Inclusion | Medium | R2 |
| Low-data mode (text-first, images off, audio recordings) | Data costs | Usage on constrained bundles | Low | MVP |
| Partner impact report (applications, hires, attendees) | Sponsors need evidence | Sponsorship revenue | Medium | R2 |
| Zindi and university partnerships for challenges | Native competitions costly | Credible talent signal at low cost | Low | R2 |
| Referral programme with points | Slow acquisition | Organic growth | Low | R2 |
| Personalised content recommendations (rules, then model) | Library underused | Discovery | Medium | R2 / R3 |
| Knowledge assistant grounded in AGI library with "ask the humans" fallback | Hallucination risk | Trustworthy answers | High | R3 |
| NCSA registration and hosting decision as a launch gate | Legal exposure | Compliance before go-live | Low | Before MVP |

### Part J. Preliminary MVP view (input to Phase 3)

**Should contain:**
- Public site (about 8 pages)
- Join and pay with MoMo, Airtel and card in RWF across 4 tiers
- Intelligent onboarding
- Profile with privacy
- Opt-in directory with introduction requests
- Verified opportunities with save, remind and outcome reporting
- Events with QR check-in, certificates and CPD hours
- Basic Circles
- Curated library with previews
- WhatsApp and email digest
- Contribution ledger
- Admin verification queue
- KPI and financial reconciliation reports

**Should not contain:**
- Speaker CRM and portal
- Partner CRM beyond a simple list
- Native competitions
- Open DMs
- Discussion forums for every pillar (start with one moderated space)
- AI features
- Chapters
- Native apps
- A separate headless CMS
- Meilisearch
- More than four tiers

## Recommendations

1. **Do not adopt a SaaS platform as the long-term core.** If Phase A needs a ready-made tool, demo Glue Up (Paygage/Flutterwave) and one African tool (Benofy or membr360). Before contracting, require written confirmation of: MoMo and Airtel in RWF, all fees, data export, and willingness to support an NCSA certificate application.
2. **Rescope the custom MVP** to the list in Part J so it fits RWF 22.5M, or raise the budget. Ask vendors to price both scopes.
3. **Choose the payment aggregator by written quote.** Compare IremboPay, Flutterwave and DPO on fees, settlement, payouts and webhook reliability. Keep the adapter interface as the SRS specifies.
4. **Make WhatsApp and verification the signature experience.** These are the two things competitors either charge extra for (Hivebrite's WhatsApp channel) or do not offer (verified opportunity outcomes).
5. **Rebuild the revenue model around organisations and sponsors,** with individual dues as the secondary line, and validate prices in the Stage 1 survey.
6. **Start NCSA registration and decide hosting now,** before vendor selection.

## Open Questions for the Founder

1. What is the single promise a student or early-career professional should feel in their first week?
2. Will you accept collapsing 9 tiers into 4, with Mentor/Fellow as earned recognition?
3. Who will verify opportunities, and how many hours per week can they commit?
4. Which three to five organisations are committed (or close) as corporate or institutional members or sponsors in Year 1?
5. Is Rwanda hosting a firm requirement, or will you apply for an NCSA certificate for international cloud?
6. Will AGI Community register as a data controller under African Growth Insight Ltd once incorporated, and who is the data protection officer?
7. Is VAT registration expected in Year 1, and what invoicing obligations follow?
8. What Phase A tools are already in use, and how much data exists to migrate?
9. Are you willing to run a WhatsApp Business account as an official channel, with the moderation that implies?
10. Which universities and employers could validate student status and post opportunities directly?
11. Is the RWF 22.5M figure fixed, or can it flex if scope is retained?
12. Who are the volunteer pillar leads for the first two pillars?

## Caveats

- Pricing and features were taken from vendor pages and third-party reviews accessed in December 2026, and change frequently. Hivebrite's official pricing conflicts with older third-party figures; the official page was preferred.
- We did not perform hands-on trials; the scores are our assessment.
- Stripe's exclusion of Rwanda rests on the search-indexed copy of Stripe's global page, because a live fetch did not load the full list.
- Paystack mobile money in Rwanda, Pesapal in Rwanda and any Paygage platform fee could not be verified.
- Internet penetration figures conflict between subscription-based (RURA) and user-based (DataReportal, GSMA) measures.
- The revenue model uses assumed prices.
- Claims about African-built platforms (Benofy, membr360) are vendor statements only.
