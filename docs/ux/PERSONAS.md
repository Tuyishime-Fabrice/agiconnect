# Personas and assumptions to test

The five personas come from the build prompt (Part 3.1). They are **assumptions**, not research findings: each must be checked with at least 8 real people before Gate 2 (see `USABILITY-TEST-PLAN.md`). Nothing below is a quote from a real member.

## 1. Student

Final-year statistics or finance student in Kigali. Android phone, prepaid data, uses WhatsApp all day. Wants internships, scholarships and skills. Price sensitive.

- **Top tasks**: find opportunities that fit (J3), join free events (J2), get a certificate to show employers.
- **What the build does for them**: Explorer tier is free; Member tier is RWF 10,000 with student verification; low-data mode (`Lite` toggle); WhatsApp opt-in at onboarding; opportunities filter by deadline and pillar.
- **Assumptions to test**: they will verify their student status with a photo of their card; RWF 10,000 a year is affordable if the value is clear; they prefer WhatsApp reminders to email.

## 2. Early-career analyst

One to four years in a bank, NGO or start-up. Wants promotion, mentors, certificates employers recognise and a network beyond their office.

- **Top tasks**: pay for membership with mobile money (J1), attend events and collect CPD hours (J2), request introductions (J7), join a Circle (J8).
- **Assumptions to test**: CPD statements carry weight with their employer; they will request introductions if the request is short and private.

## 3. Senior professional or mentor

Ten years or more of experience. Wants to give back without being flooded with requests; values control over visibility and time.

- **Top tasks**: control who can see them in the directory; accept or decline introductions (J7); lead a Circle.
- **What the build does for them**: directory visibility and "open to introductions" are separate switches; introduction topics are chosen by the mentor; contact details are shared only when they accept.
- **Assumptions to test**: a monthly cap on introductions is wanted (not built; noted in DECISIONS-OPEN).

## 4. Organisation contact

HR or partnerships lead at a bank, development partner or university. Wants credible talent, visible brand impact and simple invoicing.

- **Top tasks**: submit opportunities (J5); be listed as a partner (J10).
- **What the build does for them**: manual onboarding by AGI staff in the MVP; organisation tier is invoiced; verified organisations publish at trust level 1 faster.
- **Assumptions to test**: they accept a manual, staff-led onboarding in Year 1.

## 5. Part-time administrator

One to five staff or volunteers. Needs to clear the day's queues in under 45 minutes from a laptop or phone.

- **Top tasks**: morning triage on the Today screen (J9); verify opportunities and members; reconcile payments.
- **What the build does for them**: one Today screen with counts that link straight to each queue; reasons are required only where a decision affects a member; every admin page works at 360 px.
- **Assumptions to test**: 45 minutes is enough at launch volumes; volunteers can follow the opportunity checklist without training beyond the help text.
