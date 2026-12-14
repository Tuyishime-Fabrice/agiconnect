# User flows J1 to J10

Each journey from the build prompt (Part 3.3), as built. Every flow lists the screen states and the messages sent. The automated end-to-end tests in `packages/e2e/tests/` walk the same journeys at 360 px (file names start with the journey id).

Screen states used across the app:

- **Loading**: skeleton or a short "Loading" line; no spinners that block the whole page.
- **Empty**: always a next step (for example "No saved opportunities yet. Browse opportunities.").
- **Error**: what happened and what to do next, in plain words; form errors sit under the field.
- **Offline**: the service worker shows `/offline` with the pages saved earlier; forms say that nothing was sent.
- **Success**: a clear heading and the next action.

## J1 Join and pay with mobile money

```mermaid
flowchart TD
  A[/join: name, email, password, terms/] -->|or Google, LinkedIn| B[/check-email/]
  B -->|link in email| C[/verify-email/]
  C --> D[Onboarding step 1: pillars]
  D --> E[Step 2: goals, career stage, skills, place]
  E --> F[Step 3: directory, introductions, WhatsApp opt in]
  F --> G[/home with three suggested actions/]
  G --> H[/membership: choose tier/]
  H --> I[/checkout: number, network detected from prefix/]
  I --> J[/pay/id: Check your phone, countdown/]
  J -->|success| K[Payment received, receipt]
  J -->|failed| L[Reason in plain words, Try again]
  L --> I
```

- Messages: verification email; payment receipt by email and in app; WhatsApp or SMS confirmation if opted in.
- Paid tiers that need verification (Member) ask for proof after payment; Professional does not.
- Target: under 5 minutes end to end, onboarding under 3 (NFR-10). Measure in usability testing.

## J2 Attend an event

```mermaid
flowchart TD
  A[/events, filter by pillar/] --> B[/events/slug/]
  B -->|free| C[Registered, calendar file]
  B -->|ticketed| D[/checkout/] --> C
  B -->|full| W[Waitlist, promoted automatically]
  C --> R[Reminders by email or WhatsApp]
  R --> E[Join link online, or QR check in at the door]
  E --> F[Admin finalises attendance]
  F --> G[Certificate and CPD hours in /me/certificates]
  G --> H[Two question feedback]
```

## J3 Find, apply and report an outcome

`/opportunities` (search, pillar, type, level, remote, closing within N days) → detail page with trust level and verifier → Save (reminder before the deadline) → official link opens the organisation's own site → 14 days after the deadline, the worker prompts members who saved it to report what happened → outcome recorded.

## J5 Publish a verified opportunity

Organisation or member submits at `/opportunities/submit` → red flag scan (fees, requests for mobile money, personal emails) → admin opens it from the review queue → checklist of seven checks (build prompt Part 2) → the trust level comes from the source (1 partner or staff, 2 official domain of a known organisation, 3 unknown); level 3 also needs a second reviewer who did not complete the checklist → publish → the public page shows who verified it and when. Red flags and past deadlines block publishing.

## J7 Request an introduction

`/people` → profile → "Request an introduction" with a short reason and topic → the other member sees it in `/me/introductions` → accept (contact details shared both ways) or decline (no details shared, no reason required).

## J8 Join and complete a Circle

`/circles/slug` → join (or request to join, if the Circle is closed) → sessions with attendance → when the lead closes the Circle, every member at or above its completion threshold (75 percent of sessions by default) completes it and receives a certificate.

## J9 Administrator's morning triage

`/admin` Today screen lists queue counts: opportunities waiting, verifications, reports, failed payments, failed messages, privacy requests due. Each count links to its queue. Done when every queue is cleared or assigned.

## J10 Organisation onboarding (manual in the MVP)

Admin creates the organisation at `/admin/organisations`, adds contacts, uploads a logo (with permission to show it), marks it verified → invoiced tier and seats are recorded by staff → its submissions start at trust level 1.
