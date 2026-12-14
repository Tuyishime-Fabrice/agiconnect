<img src="brand/agi-logo.png" title="logo_agi.png" style="width:3.60417in;height:1.27083in" alt="logo_agi.png" />

**DIGITAL PLATFORM**

Software Requirements Specification

AGI Connect: Public Website, Member Portal and Administrator Dashboard

|                               |                                                                           |
|-------------------------------|---------------------------------------------------------------------------|
| **Document**                  | Technical Development Document: Software Requirements Specification (SRS) |
| **Company**                   | African Growth Insight Ltd. (proposed; registration in progress)          |
| **Community and platform**    | AGI Community; platform: AGI Connect                                      |
| **Founder and product owner** | Thacien HARAGIRIMANA                                                      |
| **Version and date**          | Version 2.0 – 11 December 2026 (supersedes the AKORA draft, version 1.0)  |
| **Intended audience**         | Software development teams and vendors, technical reviewers, founder      |
| **Related document**          | AGI Community: Concept and Development Document, version 2.0              |

<table>
<colgroup>
<col style="width: 100%" />
</colgroup>
<tbody>
<tr class="odd">
<td><p><strong>Status of this document</strong></p>
<p>Draft for founder review and vendor briefing. Requirements, priorities and estimates must be confirmed during discovery. Legal points (data protection, hosting, payments, tax) must be verified with competent authorities.</p></td>
</tr>
</tbody>
</table>

**Table of Contents**

**1. Introduction 4**

> 1.1 Purpose 4
>
> 1.2 Product scope 4
>
> 1.3 Definitions 4
>
> 1.4 References 5
>
> 1.5 Conventions 5

**2. Overall Description 6**

> 2.1 Product perspective 6
>
> 2.2 Product functions (summary) 6
>
> 2.3 User classes 6
>
> 2.4 Operating environment 7
>
> 2.5 Design and implementation constraints 7
>
> 2.6 Assumptions and dependencies 7

**3. User Roles and Permissions 9**

> 3.1 Founder / Super Administrator safeguards 10

**4. Key User Journeys 11**

**5. Functional Requirements 12**

> 5.1 Public website and content management (PUB) 12
>
> 5.2 Identity and access management (IAM) 12
>
> 5.3 Member profiles (PRF) 13
>
> 5.4 Membership and payments (MEM / PAY) 13
>
> 5.5 Dashboard and notifications (DSH / NTF) 14
>
> 5.6 Events and webinars (EVT) 15
>
> 5.7 Speaker management (SPK) 15
>
> 5.8 Opportunities hub (OPP) 16
>
> 5.9 Knowledge library and research (LIB) 16
>
> 5.10 Community spaces, Circles, directory and messaging (COM) 17
>
> 5.11 Mentorship (MNT) 17
>
> 5.12 Competitions (CMP) 17
>
> 5.13 Recognition: certificates, badges and points (REC) 18
>
> 5.14 Partners and sponsorship (PRT) 18
>
> 5.15 Administration and moderation (ADM) 18
>
> 5.16 Reports and analytics (RPT) 19
>
> 5.17 Advanced and AI features (AI) 19

**6. Non-Functional Requirements 20**

**7. Data Model 21**

> 7.1 Entity catalogue 21

**8. API Requirements 23**

> 8.1 Conventions 23
>
> 8.2 Endpoint groups (indicative) 23

**9. Integrations 24**

> 9.1 Mobile-money payment flow 24
>
> 9.2 Migration from Phase A tools 24

**10. Security and Privacy Design 25**

> 10.1 Key controls 25
>
> 10.2 Personal data and retention 25
>
> 10.3 Data subject rights 25

**11. Architecture, Hosting and Operations 26**

> 11.1 Recommended technology stack 26
>
> 11.2 Environments 26
>
> 11.3 Hosting decision \[to verify\] 26

**12. Testing and Acceptance 27**

> 12.1 Definition of done (per requirement) 27
>
> 12.2 Go-live checklist 27

**13. Delivery Plan and Vendor Requirements 28**

> 13.1 Indicative timeline (MVP) 28
>
> 13.2 Vendor team (indicative) 28
>
> 13.3 Vendor selection criteria 28
>
> 13.4 Contract essentials 28

**14. Open Questions 30**

**Appendix A. Screen Inventory 31**

**Appendix B. Notification Catalogue (MVP) 32**

# 1. Introduction

## 1.1 Purpose

This Software Requirements Specification (SRS) describes what **AGI Connect**, the digital platform of the AGI Community operated by African Growth Insight Ltd., must do and how well it must do it. It is written so that a professional software development team can estimate, design, build, test and deliver the platform, and so that the founder can accept or reject each deliverable against clear criteria. It is the technical companion to the AGI Community Concept and Development Document (version 2.0).

## 1.2 Product scope

AGI Connect is the digital home of a professional community for finance, data, technology, entrepreneurship and research, starting in Rwanda and designed to scale to African chapters. It has three parts: a **public website**, a **member portal** and an **administrator dashboard**, supported by an application API and integrations for payments (mobile money and cards), email and SMS, video conferencing and sign-in with external accounts.

<table>
<colgroup>
<col style="width: 100%" />
</colgroup>
<tbody>
<tr class="odd">
<td><p><strong>Delivery approach</strong></p>
<p><strong>Phase A (before this build):</strong> an interim website and ready-made tools run the community for the first 9–12 months. Data from these tools must be importable (Section 9.2).</p>
<p><strong>Release 1 – MVP:</strong> requirements marked <strong>MVP</strong> in this document.</p>
<p><strong>Release 2:</strong> requirements marked <strong>R2</strong> (about 3–6 months after MVP).</p>
<p><strong>Release 3:</strong> requirements marked <strong>R3</strong> (advanced and AI features), subject to funding and evidence from usage.</p></td>
</tr>
</tbody>
</table>

## 1.3 Definitions

| **Term**            | **Definition**                                                                                                                                                                      |
|---------------------|-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Member              | A registered user with a verified account (any tier, including the free Explorer tier)                                                                                              |
| Paid member         | A member with an active paid membership tier                                                                                                                                        |
| Tier                | A membership category: Explorer, Student, Graduate, Early-Career, Professional, Senior, Mentor & Expert Fellow, Corporate seat, Institutional seat                                  |
| Pillar              | A thematic community area: Finance & Banking; Data Science & AI; Entrepreneurship & Innovation; Careers & Opportunities; Research & Knowledge; Leadership & Professional Excellence |
| Circle              | A small, time-bound learning group of 8–15 members on one topic                                                                                                                     |
| Opportunity         | A job, internship, scholarship, fellowship, grant, competition, consulting or freelance call published after verification                                                           |
| Contribution points | Points awarded for recognised contributions (speaking, mentoring, publishing, helping others)                                                                                       |
| Super Administrator | The founder’s role with full control of the platform                                                                                                                                |

## 1.4 References

- AGI Community: Concept and Development Document, version 2.0, 11 December 2026 (African Growth Insight Ltd.).

- Rwanda Law Nº 058/2021 of 13/10/2021 relating to the protection of personal data and privacy (supervised by the NCSA).

- Web Content Accessibility Guidelines (WCAG) 2.1, level AA.

- OWASP Application Security Verification Standard (ASVS) 4.x, level 2; OWASP Top 10.

- RFC 7807 (problem details for HTTP APIs); OpenAPI 3.1.

## 1.5 Conventions

- Requirement IDs use a module prefix and number, for example **EVT-07**.

- Priority: **MVP** (must be in Release 1), **R2** (Release 2), **R3** (Release 3 / could have).

- “Must” denotes a binding requirement; “should” denotes a strong recommendation that may be traded off with the founder’s written approval.

- Acceptance criteria are written so that a tester can mark each as pass or fail.

# 2. Overall Description

## 2.1 Product perspective

<img src="srs-media/fig-2-1-system-context.png" title="Figure 2.1 System context and target architecture" style="width:6.30208in;height:4.0625in" alt="Figure 2.1 System context and target architecture" />

*Figure 2.1 System context and target architecture*

## 2.2 Product functions (summary)

| **Area**                | **Main functions**                                                                                                                                                                                                                               |
|-------------------------|--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Public website          | Explain the AGI Community; show pillars, programmes, events, opportunities preview, library preview, partners, news; convert visitors to members                                                                                                 |
| Member portal           | Registration, verification, profiles, dashboard, membership and payments, events and webinars, resources, opportunities, competitions, mentorship, discussion spaces, directory, notifications, certificates, achievements, saved items, history |
| Administrator dashboard | Members, verification, tiers, events, speakers, webinars, opportunities, moderation, competitions, mentorship, partners, payments, notifications, reports                                                                                        |

## 2.3 User classes

| **User class**                | **Description**                                       | **Typical volume (Year 1–3)**      |
|-------------------------------|-------------------------------------------------------|------------------------------------|
| Public visitor                | Not signed in                                         | Thousands per month                |
| Registered member (Explorer)  | Free tier                                             | 800 → 4,300                        |
| Student member                | Paid student tier with verified enrolment             | 90 → 540                           |
| Professional member           | Graduate, Early-Career, Professional and Senior tiers | 110 → 660                          |
| Mentor                        | Approved mentor (any professional tier or Fellow)     | 20 → 150                           |
| Speaker                       | Invited speaker; may not be a member                  | 30 → 80 per year                   |
| Content contributor           | Member allowed to submit articles and resources       | 10 → 60                            |
| Community moderator           | Volunteer or staff moderating spaces                  | 3 → 15                             |
| Event coordinator             | Staff or volunteer managing events                    | 1 → 6                              |
| Corporate administrator       | Manages a corporate membership and seats              | 1 → 12 organisations               |
| Administrator                 | Staff with broad admin rights                         | 1 → 5                              |
| Founder / Super Administrator | Thacien HARAGIRIMANA; full control                    | 1 (plus one sealed backup account) |

*Volumes follow the moderate scenario in the Concept Document and are for capacity planning only.*

## 2.4 Operating environment

- Modern browsers (latest two versions of Chrome, Edge, Firefox, Safari; Chrome on Android 10+; Safari on iOS 15+).

- Mobile-first: most members will use Android smartphones, often on 3G/4G connections with data costs. Pages must be light and work on screens 360 px wide.

- Installable progressive web app (PWA) for home-screen access and push notifications where supported.

## 2.5 Design and implementation constraints

| **Constraint**                               | **Implication**                                                                                                                                                                                       |
|----------------------------------------------|-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Data protection law (Rwanda Law Nº 058/2021) | Lawful basis and consent records; data subject rights; registration with the NCSA; personal data stored in Rwanda unless the NCSA authorises storage outside Rwanda (confirm before hosting decision) |
| Payments in RWF via mobile money             | Integrate an aggregator supporting MTN MoMo, Airtel Money and cards; asynchronous confirmation via webhooks                                                                                           |
| Small team to operate                        | Modular monolith; managed services; infrastructure as code; minimal custom operations                                                                                                                 |
| Budget                                       | MVP build envelope of about RWF 22.5M (Concept Document, Section 9); open-source components preferred                                                                                                 |
| Languages                                    | English at launch; interface must be translation-ready (French and Kinyarwanda in R2)                                                                                                                 |
| Founder control                              | Super Administrator role with full rights; ownership of code, data, domains and cloud accounts held by African Growth Insight Ltd.                                                                    |

## 2.6 Assumptions and dependencies

- African Growth Insight Ltd. is registered and holds contracts with the vendor, payment aggregator and hosting provider before go-live.

- NCSA registration is in place and the hosting location decision is confirmed in writing.

- Content (pages, images, initial library items) is supplied by African Growth Insight Ltd. in agreed formats before content freeze.

- Video sessions use Zoom, Google Meet or YouTube Live; the platform stores links and attendance, not video streams.

- Intellectual property in all deliverables, source code and documentation is assigned to African Growth Insight Ltd.

# 3. User Roles and Permissions

Roles are additive: a member can hold several (for example Professional + Mentor + Speaker). Permissions are enforced in the API, never only in the interface. C = create, R = read, U = update, D = delete; Own = only own records; Ltd = limited; Prev. = preview; \* = restricted scope (own spaces, own events, own organisation, or refunds below a threshold set by the Super Administrator).

| **Capability**                       | **Visitor** | **Explorer** | **Student** | **Prof.** | **Mentor** | **Speaker** | **Contrib.** | **Moder.** | **Event co.** | **Corp. admin** | **Admin**    | **Super admin** |
|--------------------------------------|-------------|--------------|-------------|-----------|------------|-------------|--------------|------------|---------------|-----------------|--------------|-----------------|
| View public pages                    | R           | R            | R           | R         | R          | R           | R            | R          | R             | R               | R            | R               |
| Register / manage own account        | C           | RU           | RU          | RU        | RU         | RU          | RU           | RU         | RU            | RU              | RU           | RU              |
| Register for public events           | —           | C            | C           | C         | C          | C           | C            | C          | C             | C               | C            | C               |
| Register for member-only events      | —           | —            | C           | C         | C          | —           | C            | C          | C             | C               | C            | C               |
| Full library and recordings          | —           | Ltd          | R           | R         | R          | Own         | R            | R          | R             | R               | R            | R               |
| View opportunities                   | Prev.       | R            | R           | R         | R          | —           | R            | R          | R             | R               | R            | R               |
| Submit opportunity for review        | —           | C            | C           | C         | C          | —           | C            | C          | C             | C               | CRUD         | CRUD            |
| Publish / verify opportunities       | —           | —            | —           | —         | —          | —           | —            | —          | —             | —               | CRUD         | CRUD            |
| Member directory                     | —           | —            | R           | R         | R          | —           | R            | R          | R             | R\*             | R            | R               |
| Discussion spaces (post)             | —           | R            | CRU         | CRU       | CRU        | —           | CRU          | CRUD\*     | CRU           | CRU             | CRUD         | CRUD            |
| Apply as mentee                      | —           | —            | C           | C         | —          | —           | —            | —          | —             | —               | —            | —               |
| Mentor profile and sessions          | —           | —            | —           | C         | CRU        | —           | —            | —          | —             | —               | CRUD         | CRUD            |
| Submit content (articles, resources) | —           | —            | —           | —         | —          | Own         | CRU          | —          | —             | —               | CRUD         | CRUD            |
| Moderate content and reports         | —           | —            | —           | —         | —          | —           | —            | RU         | —             | —               | CRUD         | CRUD            |
| Create and manage events             | —           | —            | —           | —         | —          | —           | —            | —          | CRUD          | —               | CRUD         | CRUD            |
| Manage speakers                      | —           | —            | —           | —         | —          | Own         | —            | —          | CRUD          | —               | CRUD         | CRUD            |
| Manage corporate seats               | —           | —            | —           | —         | —          | —           | —            | —          | —             | CRUD            | CRUD         | CRUD            |
| Manage members and verification      | —           | —            | —           | —         | —          | —           | —            | —          | —             | —               | CRUD         | CRUD            |
| Payments and refunds                 | —           | Own          | Own         | Own       | Own        | —           | Own          | Own        | Own           | Own             | R / refund\* | CRUD            |
| Reports and analytics                | —           | —            | —           | —         | —          | —           | —            | R\*        | R\*           | R\*             | R            | R               |
| Roles, tiers, settings, integrations | —           | —            | —           | —         | —          | —           | —            | —          | —             | —               | —            | CRUD            |
| Audit log                            | —           | —            | —           | —         | —          | —           | —            | —          | —             | —               | R            | R               |

## 3.1 Founder / Super Administrator safeguards

- Only a Super Administrator can create or remove Administrators, change roles and tiers, change payment and integration settings, export all data or delete data in bulk.

- Two-factor authentication is mandatory for Super Administrator, Administrator, Event coordinator and Moderator roles.

- A sealed break-glass Super Administrator account (credentials held offline by the founder) must exist; its use is logged and alerted.

- Every administrative action is written to an append-only audit log retained for at least 2 years.

# 4. Key User Journeys

<img src="srs-media/fig-4-1-registration-journey.png" title="Figure 4.1 Registration and onboarding journey" style="width:6.39583in;height:1.77083in" alt="Figure 4.1 Registration and onboarding journey" />

*Figure 4.1 Registration and onboarding journey*

| **Journey**                           | **Steps**                                                                                                                                                                                                                                                                                                               | **Done when**                                                  |
|---------------------------------------|-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|----------------------------------------------------------------|
| J1. Join and pay                      | 1\. Visitor clicks Join. 2. Signs up with email or Google/LinkedIn. 3. Verifies email (and phone if paying by mobile money). 4. Completes profile (pillars, goals). 5. Chooses tier; students upload proof. 6. Pays with MoMo, Airtel Money or card. 7. Receives receipt and welcome email; dashboard shows next steps. | Membership active; receipt in inbox; welcome checklist visible |
| J2. Attend an event                   | 1\. Member browses events filtered by pillar. 2. Registers (and pays if ticketed). 3. Receives confirmation with calendar file. 4. Gets reminders 24 h and 1 h before. 5. Joins via link or checks in by QR on site. 6. Completes 2-question feedback. 7. Receives certificate and recording link.                      | Attendance recorded; certificate in profile; points awarded    |
| J3. Find and apply for an opportunity | 1\. Member opens Opportunities, filters by type, level, country, deadline. 2. Saves item; sets reminder. 3. Clicks official link to apply. 4. Later reports outcome (applied / shortlisted / won).                                                                                                                      | Outcome recorded; counts in KPI reports                        |
| J4. Mentorship                        | 1\. Admin opens a cohort. 2. Mentees apply with goals; mentors confirm capacity. 3. Admin (R2) or matching suggestion (R3) pairs them. 4. Pairs log sessions and goals. 5. Mid-point and final check-ins. 6. Completion certificate.                                                                                    | Cohort completion rate and feedback captured                   |
| J5. Publish a verified opportunity    | 1\. Member or admin submits. 2. Opportunities editor checks the source against the verification checklist. 3. Publishes with tags and deadline. 4. Item appears in digest. 5. Auto-archives after deadline.                                                                                                             | Listing shows verifier and verification date                   |
| J6. Corporate member onboarding       | 1\. Admin creates organisation and invoice. 2. Corporate admin accepts invitation. 3. Invites staff by email up to seat limit. 4. Posts jobs for review. 5. Views usage report.                                                                                                                                         | Seats active; usage report available                           |

# 5. Functional Requirements

## 5.1 Public website and content management (PUB)

| **ID** | **Requirement**                                                                                                                                                                                                                                                                                               | **Priority**                    | **Acceptance criteria**                                                              |
|--------|---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|---------------------------------|--------------------------------------------------------------------------------------|
| PUB-01 | The public site must provide these pages: Home, About, Vision & Mission, Membership, Community Pillars, Programmes, Events, Webinars, Opportunities (preview), Competitions, Entrepreneurship, Mentorship, Knowledge Library (preview), Research, Partnerships, News & Articles, Contact, Join the Community. | MVP                             | All pages reachable from navigation or footer; each editable in the CMS without code |
| PUB-02 | Administrators must create, edit, schedule and unpublish pages, news articles and partner logos through a CMS with draft/preview.                                                                                                                                                                             | MVP                             | Draft not visible publicly; scheduled article appears at set time ±5 min             |
| PUB-03 | Home page must show upcoming events, latest opportunities (titles only), featured content, partners and a Join call to action.                                                                                                                                                                                | MVP                             | Lists update automatically from the database                                         |
| PUB-04 | Contact form with spam protection routes messages to a shared inbox and stores them in the admin dashboard.                                                                                                                                                                                                   | MVP                             | Message received in inbox and admin within 1 minute; spam bot test blocked           |
| PUB-05 | Pages must have SEO metadata, Open Graph images, sitemap.xml and structured data for events.                                                                                                                                                                                                                  | MVP                             | Lighthouse SEO score ≥ 90 on key pages                                               |
| PUB-06 | Cookie and privacy notices must be shown; non-essential analytics only after consent.                                                                                                                                                                                                                         | MVP                             | No analytics cookie set before consent (verified in browser tools)                   |
| PUB-07 | Interface text must be stored in translation files to support French and Kinyarwanda.                                                                                                                                                                                                                         | MVP (ready) / R2 (translations) | Switching locale changes interface strings with no code change                       |

## 5.2 Identity and access management (IAM)

| **ID** | **Requirement**                                                                                                          | **Priority** | **Acceptance criteria**                                                             |
|--------|--------------------------------------------------------------------------------------------------------------------------|--------------|-------------------------------------------------------------------------------------|
| IAM-01 | Users can register with email and password, or with Google or LinkedIn (OpenID Connect).                                 | MVP          | Account created; duplicate email prevented; social account linked to existing email |
| IAM-02 | Email verification via one-time link valid 24 hours; unverified accounts cannot access member features.                  | MVP          | Expired link rejected; resend works                                                 |
| IAM-03 | Optional phone verification by SMS one-time code; required before mobile-money payment.                                  | MVP          | Code valid 10 minutes; max 5 attempts; rate limited                                 |
| IAM-04 | Passwords: minimum 10 characters, checked against common-password list, stored with Argon2id or bcrypt.                  | MVP          | Security test confirms hashing; weak password rejected                              |
| IAM-05 | Password reset by email link; all sessions revoked after reset.                                                          | MVP          | Old session invalid after reset                                                     |
| IAM-06 | Two-factor authentication (TOTP app) optional for members, mandatory for admin roles.                                    | MVP          | Admin cannot access dashboard without second factor                                 |
| IAM-07 | Role-based access control with multiple roles per user; permissions checked server-side for every request.               | MVP          | Automated tests cover the permission matrix in Section 3                            |
| IAM-08 | Sessions expire after 30 days of inactivity (members) and 12 hours (admins); users can view and sign out other sessions. | MVP          | Session list shows device and last activity                                         |
| IAM-09 | Account deletion request flow (see PRV requirements).                                                                    | MVP          | Request recorded; completed within policy time                                      |

## 5.3 Member profiles (PRF)

| **ID** | **Requirement**                                                                                                                                                                                   | **Priority** | **Acceptance criteria**                                      |
|--------|---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|--------------|--------------------------------------------------------------|
| PRF-01 | Profile fields: name, photo, headline, organisation, role, country, city, pillars of interest, skills (tag list), goals, education, LinkedIn URL, short bio, languages, mentor availability flag. | MVP          | All fields saved and validated; photo resized and compressed |
| PRF-02 | Profile completeness meter with prompts for missing fields.                                                                                                                                       | MVP          | Meter reflects completed fields                              |
| PRF-03 | Privacy settings: show profile to members only / hide from directory / hide contact details.                                                                                                      | MVP          | Hidden profile not returned by directory API                 |
| PRF-04 | Students upload proof of enrolment (PDF/JPG ≤ 5 MB) for verification; file accessible only to administrators.                                                                                     | MVP          | File stored privately; signed URL expires in 10 minutes      |
| PRF-05 | Participation history: events attended, Circles, mentorship, competitions, contributions.                                                                                                         | MVP          | History matches records                                      |
| PRF-06 | Public professional portfolio page (opt-in) showing badges, certificates and projects.                                                                                                            | R3           | Portfolio URL shareable; respects privacy setting            |

## 5.4 Membership and payments (MEM / PAY)

| **ID** | **Requirement**                                                                                                                                                         | **Priority** | **Acceptance criteria**                                                |
|--------|-------------------------------------------------------------------------------------------------------------------------------------------------------------------------|--------------|------------------------------------------------------------------------|
| MEM-01 | Administrators configure tiers: name, eligibility text, price (RWF), duration, benefits, permission set, whether verification is required.                              | MVP          | New tier appears on Membership page and in checkout                    |
| MEM-02 | Members can upgrade, renew, or let a tier lapse to Explorer; renewal reminders at 30, 7 and 1 day before expiry.                                                        | MVP          | Reminders sent; lapsed member keeps Explorer access                    |
| MEM-03 | Fee waivers and discount codes (percentage or fixed, usage limit, expiry, tier restriction).                                                                            | MVP          | Code applied correctly; usage count enforced                           |
| MEM-04 | Administrators can grant a tier manually (e.g. Mentor & Expert Fellow) with reason recorded.                                                                            | MVP          | Audit log entry created                                                |
| MEM-05 | Corporate memberships: organisation record, seat limit, corporate admin, staff invitations, seat reassignment.                                                          | R2           | Seat limit enforced; invite accepted by staff                          |
| MEM-06 | Digital membership card with name, tier, member number, expiry and QR code (verifiable at events).                                                                      | R2           | QR scan shows valid / expired status                                   |
| PAY-01 | Payments via an aggregator supporting MTN MoMo, Airtel Money and Visa/Mastercard in RWF.                                                                                | MVP          | Successful test transactions for each method in sandbox and production |
| PAY-02 | Payment state machine: pending → successful / failed / expired / refunded; confirmation only via signed webhook or verified status query, never from the browser alone. | MVP          | Forged browser callback does not activate membership                   |
| PAY-03 | Idempotency keys on payment creation; duplicate webhooks do not double-credit.                                                                                          | MVP          | Replay of webhook leaves state unchanged                               |
| PAY-04 | Automatic receipt (PDF and email) with African Growth Insight Ltd. legal details, reference, amount, method, date, and tax fields configurable for later VAT needs.     | MVP          | Receipt numbering sequential and unique                                |
| PAY-05 | Monthly instalment option for annual tiers (R2) using repeat mobile-money requests or card subscriptions.                                                               | R2           | Instalments tracked; access suspended after 14 days overdue            |
| PAY-06 | Administrators can record offline payments (bank transfer, invoice) and issue refunds (permission controlled).                                                          | MVP          | Refund reflected in reports and audit log                              |
| PAY-07 | Paid event tickets use the same payment service.                                                                                                                        | MVP          | Ticket issued only after confirmed payment                             |

## 5.5 Dashboard and notifications (DSH / NTF)

| **ID** | **Requirement**                                                                                                                                                                                                 | **Priority** | **Acceptance criteria**                                                      |
|--------|-----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|--------------|------------------------------------------------------------------------------|
| DSH-01 | Personalised dashboard: upcoming registered events, recommended events by pillar, new opportunities matching profile tags, Circles, mentorship status, membership status, next step on the Contribution Ladder. | MVP          | Content reflects profile and registrations                                   |
| DSH-02 | Saved items (events, opportunities, resources) with reminders.                                                                                                                                                  | MVP          | Saved list persists; reminder sent before deadline                           |
| NTF-01 | Notification centre in the portal (read/unread).                                                                                                                                                                | MVP          | Unread count accurate                                                        |
| NTF-02 | Email notifications for transactional events and a weekly digest; members manage preferences per category.                                                                                                      | MVP          | Unsubscribe link works per category; transactional emails cannot be disabled |
| NTF-03 | SMS for one-time codes and critical event changes only.                                                                                                                                                         | MVP          | SMS cost logged per message                                                  |
| NTF-04 | Web push notifications for PWA installs (opt-in).                                                                                                                                                               | R2           | Push received on Android Chrome                                              |
| NTF-05 | Administrators send announcements to segments (tier, pillar, country, event attendees) with preview and scheduling.                                                                                             | MVP          | Segment count shown before sending; send logged                              |

## 5.6 Events and webinars (EVT)

| **ID** | **Requirement**                                                                                                                                                                                                                                               | **Priority** | **Acceptance criteria**                                     |
|--------|---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|--------------|-------------------------------------------------------------|
| EVT-01 | Create events: title, description, pillar(s), type (webinar, physical, hybrid, roundtable, Circle meeting), date/time with time zone, venue or video link, capacity, audience (public / members / tiers / invitation), price, speakers, sponsor, cover image. | MVP          | Event page renders all fields; time shown in user time zone |
| EVT-02 | Registration with capacity and waitlist; automatic promotion from waitlist when places free up.                                                                                                                                                               | MVP          | Capacity never exceeded; waitlist promotion emails sent     |
| EVT-03 | Confirmation email with calendar file (.ics) and reminders at 24 h and 1 h.                                                                                                                                                                                   | MVP          | Calendar file imports correctly in Google and Outlook       |
| EVT-04 | Video link revealed only to registered attendees shortly before start (configurable).                                                                                                                                                                         | MVP          | Unregistered users cannot see link                          |
| EVT-05 | Attendance capture: QR check-in for physical events; attendance import from Zoom/Meet reports or manual marking for online events.                                                                                                                            | MVP          | Attendance list exportable to CSV                           |
| EVT-06 | Post-event feedback form (rating 1–5, one open question) sent automatically.                                                                                                                                                                                  | MVP          | Responses linked to event; average shown                    |
| EVT-07 | Recordings and slides attached after the event and made available to the right audience.                                                                                                                                                                      | MVP          | Access respects audience rules                              |
| EVT-08 | Recurring event series (e.g. Expert Sessions) with shared settings.                                                                                                                                                                                           | R2           | Series created with one form                                |
| EVT-09 | Event check-in app view for coordinators on mobile.                                                                                                                                                                                                           | R2           | Scan to check-in in under 3 seconds                         |

## 5.7 Speaker management (SPK)

| **ID** | **Requirement**                                                                                                                                                          | **Priority** | **Acceptance criteria**                                          |
|--------|--------------------------------------------------------------------------------------------------------------------------------------------------------------------------|--------------|------------------------------------------------------------------|
| SPK-01 | Speaker records: name, title, organisation, bio, photo, expertise, pillar, country, contact, consent to publish, conflicts of interest, internal notes, ratings history. | MVP          | Speaker linked to events; consent required before public display |
| SPK-02 | Speaker workflow status: prospect → invited → confirmed → briefed → delivered → thanked.                                                                                 | MVP          | Status changes logged; list filterable by status                 |
| SPK-03 | Speaker portal page to upload bio, photo and slides without needing full membership.                                                                                     | R2           | Upload via secure invitation link                                |

## 5.8 Opportunities hub (OPP)

| **ID** | **Requirement**                                                                                                                                                                                                                                                                                        | **Priority** | **Acceptance criteria**                                                    |
|--------|--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|--------------|----------------------------------------------------------------------------|
| OPP-01 | Opportunity fields: title, organisation, type (job, internship, scholarship, fellowship, grant, competition, consulting, freelance, certification), pillar(s), level, location / remote, country, eligibility, deadline, official link, description, verification status, verifier, verification date. | MVP          | Cannot publish without official link, deadline (or “rolling”) and verifier |
| OPP-02 | Submission by members and partners into a review queue; editors approve, edit or reject with reason.                                                                                                                                                                                                   | MVP          | Submitter notified of decision                                             |
| OPP-03 | Search and filters (keyword, type, pillar, level, country, remote, deadline window); sort by deadline or newest.                                                                                                                                                                                       | MVP          | Results correct for combined filters; response \< 1 s for 10,000 items     |
| OPP-04 | Auto-archive after deadline; archived items searchable by admins only.                                                                                                                                                                                                                                 | MVP          | Item hidden at 00:00 Kigali time after deadline                            |
| OPP-05 | Save and deadline reminders; “I applied / shortlisted / won” outcome reporting.                                                                                                                                                                                                                        | MVP          | Outcome counts appear in reports                                           |
| OPP-06 | Report a suspicious listing; listing hidden for review after 3 reports.                                                                                                                                                                                                                                | MVP          | Report reaches moderators                                                  |
| OPP-07 | Opportunity alerts by saved search (email digest).                                                                                                                                                                                                                                                     | R2           | Alert sent within 24 h of matching publication                             |
| OPP-08 | Corporate members post jobs directly (still subject to review).                                                                                                                                                                                                                                        | R2           | Job shows corporate badge                                                  |

## 5.9 Knowledge library and research (LIB)

| **ID** | **Requirement**                                                                                                        | **Priority** | **Acceptance criteria**                  |
|--------|------------------------------------------------------------------------------------------------------------------------|--------------|------------------------------------------|
| LIB-01 | Resource types: recording, slide deck, article, knowledge brief, report, dataset link, template, external course link. | MVP          | Each type displays correctly             |
| LIB-02 | Metadata: title, summary, authors, pillar(s), tags, date, access level, licence, file or URL.                          | MVP          | Licence shown on resource page           |
| LIB-03 | Full-text search over titles, summaries and tags; filters by pillar, type, date.                                       | MVP          | Relevant results for test queries        |
| LIB-04 | Access control by tier; public previews for member-only items.                                                         | MVP          | Explorer sees preview and upgrade prompt |
| LIB-05 | Contributor submission and editorial review workflow.                                                                  | R2           | Draft → in review → published states     |
| LIB-06 | Research collaboration board: post a research idea, call for collaborators, express interest.                          | R2           | Interest notifications sent to owner     |
| LIB-07 | Learning pathways: ordered sequences of resources and events with progress tracking.                                   | R3           | Progress percentage per member           |

## 5.10 Community spaces, Circles, directory and messaging (COM)

| **ID** | **Requirement**                                                                                                              | **Priority** | **Acceptance criteria**                                     |
|--------|------------------------------------------------------------------------------------------------------------------------------|--------------|-------------------------------------------------------------|
| COM-01 | Discussion spaces per pillar and per Circle: posts, comments, reactions, mentions, attachments (images, PDF ≤ 10 MB).        | R2           | Posts visible only to space members                         |
| COM-02 | Circles: create (admin), set lead, capacity, schedule, application or open join, attendance per meeting.                     | R2           | Capacity enforced; attendance recorded                      |
| COM-03 | Member directory with search by name, pillar, skills, organisation, country, mentor availability; respects privacy settings. | R2           | Hidden profiles excluded                                    |
| COM-04 | Direct messages between members (with block and report); rate limits to prevent spam.                                        | R2           | Blocked user cannot message; limit 30 new conversations/day |
| COM-05 | Code of conduct acceptance and reporting flow for posts, comments, messages and profiles.                                    | R2           | Report queue visible to moderators within 1 minute          |

## 5.11 Mentorship (MNT)

| **ID** | **Requirement**                                                                                                  | **Priority** | **Acceptance criteria**                    |
|--------|------------------------------------------------------------------------------------------------------------------|--------------|--------------------------------------------|
| MNT-01 | Mentor profiles: expertise areas, pillars, capacity per cohort, preferred mentee level, availability, languages. | R2           | Profile searchable by admins               |
| MNT-02 | Cohorts: dates, capacity, eligibility, application form, selection status.                                       | R2           | Applications listed with filters           |
| MNT-03 | Manual matching by admin with suggestions ranked by overlap of goals, skills and pillars.                        | R2           | Match notification to both parties         |
| MNT-04 | Pair workspace: goals, session log, notes, mid-point and final check-in forms.                                   | R2           | Check-in completion tracked                |
| MNT-05 | Completion certificate and feedback on both sides.                                                               | R2           | Certificate issued to completed pairs only |
| MNT-06 | AI-assisted matching (explainable scores, admin approval required).                                              | R3           | Admin sees reasons for each suggestion     |

## 5.12 Competitions (CMP)

| **ID** | **Requirement**                                                                                                                                                                             | **Priority** | **Acceptance criteria**                                            |
|--------|---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|--------------|--------------------------------------------------------------------|
| CMP-01 | MVP approach: list competitions as opportunities/events linking to external platforms (Devpost, Kaggle, Zindi).                                                                             | MVP          | Competition pages link correctly                                   |
| CMP-02 | Native competitions: brief, rules, timeline, eligibility, team formation (max size), registration, file or link submission, judging rubric, judge assignment, scoring, results publication. | R3           | Judges see only assigned submissions; scores aggregated per rubric |
| CMP-03 | Automated leaderboard for data challenges (metric scoring against hidden test set).                                                                                                         | R3           | Score computed within 5 minutes of submission                      |

## 5.13 Recognition: certificates, badges and points (REC)

| **ID** | **Requirement**                                                                                                                                                   | **Priority** | **Acceptance criteria**                   |
|--------|-------------------------------------------------------------------------------------------------------------------------------------------------------------------|--------------|-------------------------------------------|
| REC-01 | Certificates of attendance and completion generated as PDF with unique verification code and public verification page.                                            | MVP          | Verification page confirms authenticity   |
| REC-02 | Contribution points for defined actions (attend, speak, mentor, publish, verified opportunity submitted, help answer); rules configurable by Super Administrator. | R2           | Points ledger auditable                   |
| REC-03 | Badges and Contribution Ladder levels (Join, Learn, Connect, Contribute, Lead).                                                                                   | R2           | Level shown on profile; criteria visible  |
| REC-04 | Award nominations and voting for annual Excellence Awards.                                                                                                        | R3           | One vote per eligible member per category |

## 5.14 Partners and sponsorship (PRT)

| **ID** | **Requirement**                                                                                                                                                                             | **Priority** | **Acceptance criteria**                                            |
|--------|---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|--------------|--------------------------------------------------------------------|
| PRT-01 | Partner records: organisation, type, contacts, partnership level, agreement dates, value (cash/in-kind), deliverables, logo usage permission, status (prospect → active → renewal → ended). | MVP          | Partners listed; only “active with logo permission” shown publicly |
| PRT-02 | Link sponsors to events, series, challenges and cohorts; display sponsor branding accordingly.                                                                                              | MVP          | Sponsor logo appears on linked items                               |
| PRT-03 | Partner impact report generator (attendance, reach, applications, demographics in aggregate).                                                                                               | R2           | PDF report produced for a date range                               |

## 5.15 Administration and moderation (ADM)

| **ID** | **Requirement**                                                                                                                              | **Priority**                         | **Acceptance criteria**                                  |
|--------|----------------------------------------------------------------------------------------------------------------------------------------------|--------------------------------------|----------------------------------------------------------|
| ADM-01 | Member management: search, filter, view profile, change tier, suspend, reactivate, verify, merge duplicates, export (permission controlled). | MVP                                  | All actions logged                                       |
| ADM-02 | Verification queue for student proofs and professional claims with approve/reject and reason.                                                | MVP                                  | Member notified; document deleted 90 days after decision |
| ADM-03 | Moderation queue: reported items, actions (dismiss, hide, remove, warn, suspend), enforcement history per member.                            | MVP (opportunities) / R2 (community) | Action applied and logged                                |
| ADM-04 | Settings: organisation details, tiers, email templates, notification rules, payment settings, integrations, legal pages.                     | MVP                                  | Super Administrator only for payments and integrations   |
| ADM-05 | Bulk import of members, events and opportunities from CSV (Phase A migration).                                                               | MVP                                  | Import report shows created, updated, rejected rows      |
| ADM-06 | Chapter management: chapters with own admins, events and members, under global standards.                                                    | R3                                   | Chapter admin limited to own chapter                     |

## 5.16 Reports and analytics (RPT)

| **ID** | **Requirement**                                                                                                                                                                                                                                                                 | **Priority**           | **Acceptance criteria**                            |
|--------|---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|------------------------|----------------------------------------------------|
| RPT-01 | KPI dashboard covering the indicators in the Concept Document (Section 11): registered and paid members, monthly active members, webinar attendance, opportunities published, reported outcomes, mentorship pairs, partnerships, revenue, retention, countries, gender balance. | MVP (core) / R2 (full) | Figures match underlying data in test dataset      |
| RPT-02 | Filters by date range, pillar, tier, country; export CSV.                                                                                                                                                                                                                       | MVP                    | Export opens in Excel with correct encoding        |
| RPT-03 | Financial report: payments by method, tier, period; refunds; outstanding instalments.                                                                                                                                                                                           | MVP                    | Totals reconcile with aggregator settlement report |
| RPT-04 | Cohort and retention analysis (renewal rates by joining month).                                                                                                                                                                                                                 | R2                     | Cohort table produced                              |

## 5.17 Advanced and AI features (AI)

| **ID** | **Requirement**                                                                                                                                                                                                                                            | **Priority** | **Acceptance criteria**                                                 |
|--------|------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|--------------|-------------------------------------------------------------------------|
| AI-01  | Recommendations for events, resources and opportunities based on profile and activity (rule-based in R2, model-based in R3).                                                                                                                               | R2 / R3      | Members can see why an item is recommended and turn recommendations off |
| AI-02  | AI knowledge assistant answering questions from the AGI Community’s own library with citations to sources; refuses when no source found.                                                                                                                   | R3           | Every answer shows source links; evaluation set accuracy ≥ 85%          |
| AI-03  | Opportunity matching alerts using profile skills and goals.                                                                                                                                                                                                | R3           | Precision reviewed on sample; opt-in only                               |
| AI-04  | AI governance: no personal data sent to external AI services without a data processing agreement and NCSA-compliant transfer basis; prompts and outputs logged for quality review; human review for any decision affecting members (e.g. mentor matching). | R3           | DPIA completed and approved before release                              |

# 6. Non-Functional Requirements

| **ID** | **Category**        | **Requirement**                                   | **Measure**                                                                                                                      |
|--------|---------------------|---------------------------------------------------|----------------------------------------------------------------------------------------------------------------------------------|
| NFR-01 | Performance         | Pages usable quickly on mid-range Android over 4G | Largest Contentful Paint ≤ 2.5 s at 75th percentile; first load ≤ 1.5 MB                                                         |
| NFR-02 | Performance         | API responsiveness                                | 95% of read requests ≤ 300 ms; writes ≤ 800 ms under expected load                                                               |
| NFR-03 | Capacity            | Support growth                                    | 10,000 members, 1,000 concurrent users, 500 simultaneous event registrations without degradation                                 |
| NFR-04 | Availability        | Service uptime                                    | 99.5% monthly, excluding announced maintenance (max 4 h/month, outside 07:00–22:00 Kigali time)                                  |
| NFR-05 | Backup and recovery | Data protection against loss                      | Daily encrypted backups, 30-day retention, point-in-time recovery 7 days; RPO ≤ 24 h, RTO ≤ 8 h; quarterly restore test          |
| NFR-06 | Security            | Application security standard                     | OWASP ASVS level 2; no critical or high findings open at go-live (independent penetration test)                                  |
| NFR-07 | Security            | Encryption                                        | TLS 1.2+ everywhere; HSTS; data at rest encrypted; secrets in a managed vault, never in code                                     |
| NFR-08 | Privacy             | Compliance with Law Nº 058/2021                   | Consent records, data subject request workflow, retention schedule, NCSA registration and hosting decision documented            |
| NFR-09 | Accessibility       | Inclusive design                                  | WCAG 2.1 AA for public site and portal; keyboard navigation; alt text; contrast checks                                           |
| NFR-10 | Usability           | Easy onboarding                                   | New user completes registration and profile in ≤ 5 minutes in usability tests with 8 users                                       |
| NFR-11 | Localisation        | Multi-language and formats                        | Translation files; RWF formatting; Kigali time zone default with user time zone display                                          |
| NFR-12 | Compatibility       | Browsers and devices                              | As Section 2.4; responsive from 360 px                                                                                           |
| NFR-13 | Maintainability     | Code quality                                      | TypeScript strict mode; automated tests ≥ 70% coverage on core modules; linting in CI; documented architecture decisions         |
| NFR-14 | Observability       | Monitoring                                        | Central logs (no secrets or full personal data), error tracking, uptime checks, alerting to founder and Technology Administrator |
| NFR-15 | Portability         | No lock-in                                        | Containerised deployment; infrastructure as code; full data export in open formats                                               |
| NFR-16 | Auditability        | Traceability                                      | Append-only audit log for admin, payment and permission events, retained 2 years                                                 |

# 7. Data Model

<img src="srs-media/fig-7-1-erd-overview.png" title="Figure 7.1 Simplified entity-relationship overview" style="width:6.39583in;height:4.25in" alt="Figure 7.1 Simplified entity-relationship overview" />

*Figure 7.1 Simplified entity-relationship overview*

## 7.1 Entity catalogue

| **Entity**                                                   | **Key attributes**                                                                                                                                                         | **Notes**                                               |
|--------------------------------------------------------------|----------------------------------------------------------------------------------------------------------------------------------------------------------------------------|---------------------------------------------------------|
| User                                                         | id, email, email_verified_at, phone, phone_verified_at, password_hash, status, last_login_at, locale, time_zone                                                            | Authentication identity; soft-delete with anonymisation |
| AuthIdentity                                                 | user_id, provider (google, linkedin), provider_user_id                                                                                                                     | Social sign-in links                                    |
| Role / UserRole                                              | role key, permissions\[\]; user_id, role_id, scope (e.g. chapter_id, space_id)                                                                                             | Scoped roles support moderators and chapters            |
| MemberProfile                                                | user_id, names, photo_url, headline, organisation, job_title, country, city, bio, skills\[\], pillars\[\], goals, education, linkedin_url, privacy settings, completeness  | One per user                                            |
| MembershipTier                                               | key, name, price_rwf, duration_months, requires_verification, benefits, permission_set, active                                                                             | Configurable by Super Administrator                     |
| Membership                                                   | user_id, tier_id, status, start_at, end_at, source (paid, granted, corporate), organisation_id                                                                             | History kept; one active at a time                      |
| VerificationRequest                                          | user_id, type, file_key, status, reviewer_id, decided_at, reason                                                                                                           | File deleted 90 days after decision                     |
| Organisation                                                 | name, type, country, seat_limit, corporate_admin_id, partner_level                                                                                                         | Corporate members and partners                          |
| Payment                                                      | user_id, purpose (membership, ticket), amount_rwf, method, provider_ref, idempotency_key, status, receipt_no, paid_at, refunded_amount                                     | Webhook-driven state                                    |
| DiscountCode                                                 | code, type, value, max_uses, used, valid_from, valid_to, tier_ids\[\]                                                                                                      |                                                         |
| Event                                                        | title, slug, description, type, pillars\[\], starts_at, ends_at, tz, venue, video_url, capacity, audience_rule, price_rwf, sponsor_id, series_id, status                   |                                                         |
| EventRegistration                                            | event_id, user_id, status (registered, waitlisted, cancelled, attended), checked_in_at, feedback_rating, feedback_text                                                     | Unique (event, user)                                    |
| Speaker / EventSpeaker                                       | name, bio, organisation, photo, expertise, consent_publish, coi_notes, status; event_id, speaker_id, role                                                                  | Speaker may link to a user                              |
| Opportunity                                                  | title, organisation, type, pillars\[\], level, location, remote, country, eligibility, deadline, official_url, description, status, submitted_by, verified_by, verified_at | Auto-archive after deadline                             |
| SavedItem / OpportunityOutcome                               | user_id, item_type, item_id, remind_at; user_id, opportunity_id, outcome, reported_at                                                                                      | Outcome tracking for KPIs                               |
| Resource                                                     | type, title, summary, authors\[\], pillars\[\], tags\[\], access_level, licence, file_key / url, published_at                                                              | Library and research                                    |
| Space / Post / Comment / Report                              | space type (pillar, circle); post body, attachments; report target, reason, status                                                                                         | Community (R2)                                          |
| Circle / CircleMembership                                    | topic, lead_id, capacity, schedule, status; user_id, role, attendance\[\]                                                                                                  | R2                                                      |
| MentorProfile / Cohort / MentorshipMatch / MentorshipSession | expertise, capacity; dates, eligibility; mentor_id, mentee_id, status, goals; date, notes, checkin                                                                         | R2                                                      |
| Competition / Team / Submission / Score                      | brief, rules, timeline; members; file/link; judge_id, rubric scores                                                                                                        | R3                                                      |
| Certificate / Badge / PointsLedger                           | type, user_id, ref, verification_code, issued_at; badge key; action, points, ref                                                                                           |                                                         |
| Partner / Sponsorship                                        | organisation_id, level, value_cash, value_inkind, start, end, deliverables, logo_permission; linked item                                                                   |                                                         |
| Notification / NotificationPreference / Announcement         | user_id, type, payload, read_at; category opt-ins; segment rule, scheduled_at, sent_count                                                                                  |                                                         |
| ConsentRecord / DataSubjectRequest                           | user_id, purpose, version, granted, timestamp; type (access, correction, deletion, objection), status, due_at                                                              | Privacy compliance                                      |
| AuditLog                                                     | actor_id, action, entity, entity_id, before, after, ip, timestamp                                                                                                          | Append-only                                             |

All entities carry id (UUID v7), created_at, updated_at and, where relevant, created_by. Money is stored as integer RWF. Timestamps are stored in UTC and displayed in the user’s time zone.

# 8. API Requirements

## 8.1 Conventions

- REST over HTTPS with JSON; base path /api/v1; OpenAPI 3.1 specification generated from code and published to the vendor and AGI.

- Authentication: secure, HTTP-only session cookies for the web app (with CSRF protection) or short-lived JWT access tokens (15 min) with rotating refresh tokens; the vendor must justify the choice.

- Errors follow RFC 7807 problem details; validation errors list field names.

- Cursor-based pagination (limit ≤ 100); filtering and sorting via query parameters.

- Rate limiting per IP and per user (stricter on authentication, OTP and messaging endpoints).

- Idempotency-Key header required on payment and registration creation endpoints.

- Outgoing webhooks (R2) for partners (e.g. new registrations for a sponsored event), signed with HMAC-SHA256.

## 8.2 Endpoint groups (indicative)

| **Group**     | **Examples**                                                                                                                                                                                                                         | **Release** |
|---------------|--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|-------------|
| Auth          | POST /auth/register, /auth/login, /auth/logout, /auth/verify-email, /auth/otp/send, /auth/otp/verify, /auth/password/reset, /auth/oauth/{provider}/callback, GET /auth/sessions                                                      | MVP         |
| Profile       | GET/PATCH /me, /me/profile, /me/privacy, POST /me/verification, GET /me/history, GET /me/certificates                                                                                                                                | MVP         |
| Membership    | GET /tiers, POST /memberships/checkout, GET /me/membership, POST /discounts/validate                                                                                                                                                 | MVP         |
| Payments      | POST /payments, GET /payments/{id}, POST /webhooks/payments/{provider}, GET /me/receipts/{id}                                                                                                                                        | MVP         |
| Events        | GET /events, GET /events/{slug}, POST /events/{id}/registrations, DELETE /events/{id}/registrations/me, POST /events/{id}/checkin, POST /events/{id}/feedback                                                                        | MVP         |
| Opportunities | GET /opportunities, GET /opportunities/{id}, POST /opportunities (submit), POST /opportunities/{id}/save, POST /opportunities/{id}/outcome, POST /opportunities/{id}/report                                                          | MVP         |
| Library       | GET /resources, GET /resources/{id}, GET /resources/{id}/download                                                                                                                                                                    | MVP         |
| Notifications | GET /notifications, PATCH /notifications/{id}, GET/PATCH /me/notification-preferences                                                                                                                                                | MVP         |
| Certificates  | GET /certificates/verify/{code} (public)                                                                                                                                                                                             | MVP         |
| Admin         | /admin/members, /admin/verifications, /admin/tiers, /admin/events, /admin/speakers, /admin/opportunities, /admin/resources, /admin/partners, /admin/payments, /admin/announcements, /admin/reports, /admin/audit-log, /admin/imports | MVP         |
| Community     | /spaces, /spaces/{id}/posts, /posts/{id}/comments, /circles, /directory, /messages, /reports                                                                                                                                         | R2          |
| Mentorship    | /mentors, /cohorts, /cohorts/{id}/applications, /matches, /matches/{id}/sessions                                                                                                                                                     | R2          |
| Organisations | /organisations/{id}/seats, /organisations/{id}/jobs, /organisations/{id}/usage                                                                                                                                                       | R2          |
| Competitions  | /competitions, /competitions/{id}/teams, /submissions, /judging                                                                                                                                                                      | R3          |
| AI            | /assistant/query, /recommendations                                                                                                                                                                                                   | R2/R3       |

# 9. Integrations

| **Integration**                                                                 | **Purpose**                                | **Requirements**                                                                                                   |
|---------------------------------------------------------------------------------|--------------------------------------------|--------------------------------------------------------------------------------------------------------------------|
| Payment aggregator (e.g. IremboPay, Flutterwave or a licensed local aggregator) | MTN MoMo, Airtel Money, cards in RWF       | Sandbox and production keys; signed webhooks; settlement reports; adapter interface so the provider can be changed |
| Transactional email service                                                     | Verification, receipts, reminders, digests | SPF, DKIM and DMARC configured on the AGI domain; bounce and complaint handling                                    |
| SMS gateway (local)                                                             | OTP and critical alerts                    | Delivery reports; cost tracking; sender ID registration                                                            |
| Google and LinkedIn sign-in                                                     | Low-friction registration                  | OpenID Connect; minimal scopes (email, name, profile picture)                                                      |
| Zoom / Google Meet / YouTube Live                                               | Webinars and meetings                      | Store join links; import attendance reports (CSV or API)                                                           |
| Calendar (.ics)                                                                 | Add events to calendars                    | Standards-compliant files with time zones                                                                          |
| Analytics                                                                       | Usage measurement                          | Privacy-friendly tool; consent-based; no sale or sharing of personal data                                          |
| Object storage and CDN                                                          | Files and media                            | Private buckets for documents; signed URLs; image resizing                                                         |

## 9.1 Mobile-money payment flow

1.  Member selects tier and payment method; the API creates a Payment (pending) with an idempotency key.

2.  The API asks the aggregator to start the charge; the member approves the request on their phone (USSD prompt or app).

3.  The aggregator sends a signed webhook; the API verifies the signature and, where available, re-queries status.

4.  On success the API activates the membership, issues the receipt and notifies the member; on failure or after 15 minutes without confirmation, the payment is marked failed/expired and the member can retry.

5.  A nightly job reconciles payments with the aggregator’s settlement report and flags mismatches to administrators.

## 9.2 Migration from Phase A tools

The vendor must provide CSV import templates and scripts for members (with consent status), events and attendance, opportunities and library items from the interim tools, and run a test migration before go-live.

# 10. Security and Privacy Design

## 10.1 Key controls

| **Threat**            | **Control**                                                                                                                   |
|-----------------------|-------------------------------------------------------------------------------------------------------------------------------|
| Account takeover      | Strong password policy, rate limiting, breached-password check, 2FA for admins, session management, login alerts              |
| Broken access control | Central authorisation layer; deny by default; automated permission tests; object-level checks (users access only own records) |
| Injection and XSS     | Parameterised queries/ORM; output encoding; Content Security Policy; sanitised rich text                                      |
| Payment fraud         | Server-side confirmation only; signed webhooks; idempotency; reconciliation; refund permissions                               |
| Data leakage          | Private storage with signed URLs; field-level privacy in directory API; logs exclude personal data                            |
| Spam and abuse        | CAPTCHA on public forms; rate limits; reporting and moderation queues                                                         |
| Insider misuse        | Least privilege; audit log; quarterly access review by founder                                                                |
| Supply chain          | Dependency scanning; pinned versions; signed builds in CI                                                                     |

## 10.2 Personal data and retention

| **Data**                      | **Purpose**                    | **Retention**                                                                          |
|-------------------------------|--------------------------------|----------------------------------------------------------------------------------------|
| Account and profile           | Membership services            | While account active; anonymised 30 days after deletion request (except legal records) |
| Enrolment proofs              | Tier verification              | Deleted 90 days after decision                                                         |
| Payment records and receipts  | Accounting and tax             | As required by Rwandan tax law (confirm period with accountant)                        |
| Event attendance and feedback | Programmes, certificates, KPIs | 5 years, then aggregated                                                               |
| Messages and posts            | Community                      | While account active; removed content kept 1 year for moderation evidence              |
| Audit log                     | Security                       | 2 years                                                                                |
| Marketing consent             | Newsletters                    | Until withdrawn                                                                        |

## 10.3 Data subject rights

Members must be able, from their settings, to download their data (JSON/CSV), correct their profile, withdraw consents and request deletion. Administrators track each request with a due date and outcome. The response time must follow Law Nº 058/2021 and the company’s privacy policy (confirm statutory time limits with counsel).

# 11. Architecture, Hosting and Operations

## 11.1 Recommended technology stack

| **Layer**      | **Recommendation**                                                  | **Acceptable alternatives**                                 |
|----------------|---------------------------------------------------------------------|-------------------------------------------------------------|
| Frontend       | Next.js (React, TypeScript), Tailwind CSS, PWA                      | Nuxt (Vue) or SvelteKit if the vendor is stronger there     |
| Backend        | NestJS (Node.js, TypeScript) modular monolith                       | Django (Python) or Laravel (PHP) with equivalent modularity |
| Database       | PostgreSQL 15+                                                      | —                                                           |
| Cache and jobs | Redis with a job queue (e.g. BullMQ)                                | Managed queue service                                       |
| Search         | PostgreSQL full-text search (MVP); Meilisearch or OpenSearch later  | —                                                           |
| CMS            | Headless CMS (e.g. Strapi or Payload) or admin-built pages          | WordPress only for Phase A                                  |
| Storage        | S3-compatible object storage with CDN                               | —                                                           |
| Infrastructure | Docker containers; infrastructure as code (Terraform or equivalent) | —                                                           |
| CI/CD          | GitHub Actions or GitLab CI with automated tests and security scans | —                                                           |

## 11.2 Environments

- **Development**: vendor environments with synthetic data only.

- **Staging**: production-like, sandbox payment keys, anonymised data; used for UAT.

- **Production**: hosted per the NCSA-compliant decision; access limited to named people with 2FA.

## 11.3 Hosting decision \[to verify\]

| **Option**                             | **Description**                                         | **Notes**                                                                                   |
|----------------------------------------|---------------------------------------------------------|---------------------------------------------------------------------------------------------|
| Rwanda-based hosting                   | Local data centre or cloud provider operating in Rwanda | Simplest compliance with data localisation; check managed database and backup services      |
| International cloud with authorisation | Major cloud region (e.g. Africa or Europe)              | Requires NCSA authorisation to store personal data outside Rwanda; broader managed services |
| Hybrid                                 | Personal data in Rwanda; static assets and CDN abroad   | Balances compliance and performance                                                         |

Estimated running cost: RWF 2.5–4.0M per year for hosting, monitoring, backups, email and SMS at Year 2 volumes \[estimate\]; the vendor must provide a detailed quote.

# 12. Testing and Acceptance

| **Level**                     | **Scope**                                                       | **Owner**               |
|-------------------------------|-----------------------------------------------------------------|-------------------------|
| Unit and integration tests    | Core modules, permissions, payments state machine               | Vendor                  |
| End-to-end tests              | Journeys J1–J6 automated                                        | Vendor                  |
| Performance test              | NFR-01 to NFR-03                                                | Vendor, reviewed by AGI |
| Security test                 | Independent penetration test (NFR-06)                           | Independent firm        |
| Accessibility audit           | WCAG 2.1 AA sample of pages                                     | Vendor + external check |
| User acceptance testing (UAT) | 10–15 real members across tiers plus admins, 2 weeks on staging | AGI founder             |

## 12.1 Definition of done (per requirement)

- Code reviewed and merged; automated tests pass; acceptance criteria demonstrated on staging.

- Documentation updated (API spec, admin guide).

- No open critical or high defects.

## 12.2 Go-live checklist

- All MVP requirements accepted in writing by the founder.

- Penetration test findings fixed or formally accepted.

- Production payment keys live; test transactions for each method successful and refunded.

- Backups running and one restore tested.

- NCSA registration and hosting decision on file; privacy policy and terms published.

- Admin guide and member help pages published; admins trained.

- Data migrated from Phase A and spot-checked.

- Monitoring and alerting active; on-call contact agreed for the first 30 days.

# 13. Delivery Plan and Vendor Requirements

## 13.1 Indicative timeline (MVP)

| **Phase**        | **Duration** | **Outputs**                                                                                     |
|------------------|--------------|-------------------------------------------------------------------------------------------------|
| Discovery and UX | 4 weeks      | Confirmed backlog, wireframes, design system, clickable prototype, architecture decision record |
| Build sprint 1–2 | 4 weeks      | Auth, profiles, tiers, admin foundations, CMS pages                                             |
| Build sprint 3–4 | 4 weeks      | Payments, events and webinars, notifications                                                    |
| Build sprint 5–6 | 4 weeks      | Opportunities, library, reports, certificates, imports                                          |
| Hardening        | 3 weeks      | Performance, security test and fixes, accessibility                                             |
| UAT and launch   | 3 weeks      | UAT, migration, training, go-live, 30-day hypercare                                             |

Total: about 22 weeks (5–6 months) from contract to MVP launch, consistent with Stage 4 of the roadmap (months 8–18 including procurement and Release 2).

## 13.2 Vendor team (indicative)

- Product/project manager (part-time)

- UX/UI designer

- 2 full-stack developers (TypeScript)

- QA engineer (part-time)

- DevOps engineer (part-time)

## 13.3 Vendor selection criteria

| **Criterion**                                                                   | **Weight** |
|---------------------------------------------------------------------------------|------------|
| Relevant experience (membership, events, payments in East Africa, mobile money) | 25%        |
| Technical approach and quality practices                                        | 20%        |
| Security and data protection competence                                         | 15%        |
| Price and payment milestones                                                    | 20%        |
| Team, references and support model                                              | 10%        |
| IP assignment, source code escrow and handover terms                            | 10%        |

## 13.4 Contract essentials

- Fixed-price milestones tied to accepted requirements; 10–15% retention until 30 days after go-live.

- Full IP assignment and source code in repositories owned by African Growth Insight Ltd. from day one.

- Warranty period of 90 days for defects; optional support and maintenance agreement with service levels.

- Data processing agreement compliant with Law Nº 058/2021.

# 14. Open Questions

| **\#** | **Question**                                           | **Owner**         | **Needed by**                |
|--------|--------------------------------------------------------|-------------------|------------------------------|
| 1      | Final organisation name and domain                     | Founder           | Before design                |
| 2      | Hosting location and NCSA authorisation need           | Founder + counsel | Before architecture sign-off |
| 3      | Payment aggregator selection and fees                  | Founder           | Before sprint 3              |
| 4      | VAT and receipt requirements for membership fees       | Accountant        | Before sprint 3              |
| 5      | Final membership tiers and prices after Stage 1 survey | Founder           | Before sprint 1              |
| 6      | Which Phase A tools to migrate from                    | Founder           | Before sprint 5              |
| 7      | Languages at launch beyond English                     | Founder           | Before content freeze        |

# Appendix A. Screen Inventory

| **Area** | **Screens**                                                                                                                                                                                                                                                                                                                                                                                                                    |
|----------|--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Public   | Home; About; Vision & Mission; Membership & pricing; Pillars (index + 6 pillar pages); Programmes; Events list and detail; Webinars; Opportunities preview; Competitions; Entrepreneurship; Mentorship; Library preview; Research; Partnerships; News list and article; Contact; Join; Certificate verification; Legal pages                                                                                                   |
| Member   | Sign up; Sign in; Verify; Onboarding wizard; Dashboard; Profile (view/edit/privacy); Membership & payments; Receipts; Events (list, detail, my events); Opportunities (list, detail, saved, outcomes); Library (list, detail); Notifications; Settings; Data & privacy; Certificates & achievements; Participation history; \[R2\] Spaces, Circles, Directory, Messages, Mentorship; \[R3\] Competitions, Assistant, Portfolio |
| Admin    | Overview KPIs; Members; Member detail; Verification queue; Tiers; Discounts; Events; Event detail and attendance; Speakers; Opportunities and review queue; Library; Partners and sponsorships; Payments and refunds; Announcements; Moderation queue; Reports; Imports; Settings; Audit log                                                                                                                                   |

# Appendix B. Notification Catalogue (MVP)

| **Trigger**                                                | **Channel**                             | **Can opt out?**  |
|------------------------------------------------------------|-----------------------------------------|-------------------|
| Email verification / OTP                                   | Email / SMS                             | No                |
| Payment success, failure, receipt                          | Email + in-app                          | No                |
| Membership expiring (30/7/1 days)                          | Email + in-app                          | No                |
| Event registration, waitlist promotion, reminders, changes | Email + in-app (+ SMS for cancellation) | Reminders: yes    |
| Opportunity deadline reminder (saved)                      | Email + in-app                          | Yes               |
| Weekly digest                                              | Email                                   | Yes               |
| Verification decision                                      | Email + in-app                          | No                |
| Opportunity submission decision                            | Email + in-app                          | No                |
| Announcements                                              | Email + in-app                          | Yes (by category) |
