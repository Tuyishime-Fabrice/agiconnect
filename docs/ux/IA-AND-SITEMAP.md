# Information architecture and sitemap

This is the structure as built. It follows the build prompt (Part 3.2). Pillars are filters and programme tracks across modules, not a separate navigation tree.

## Public site

```mermaid
flowchart LR
  home[/ Home/] --> about[/about/]
  home --> membership[/membership/]
  home --> pillars[/pillars/] --> pillar[/pillars/slug/]
  home --> events[/events/] --> event[/events/slug/]
  home --> opps[/opportunities/] --> opp[/opportunities/slug/]
  opps --> submit[/opportunities/submit/]
  home --> partners[/partners/]
  home --> news[/news: Insights/] --> article[/news/slug/]
  home --> library[/library/] --> resource[/library/slug/]
  home --> circles[/circles/] --> circle[/circles/slug/]
  home --> contact[/contact/]
  home --> join[/join/]
  home --> verify[/verify/] --> cert[/verify/code/]
  home --> legal[/legal/slug/]
```

Sign-in and account recovery: `/login`, `/join`, `/check-email`, `/verify-email`, `/forgot-password`, `/reset-password`, `/onboarding`.

## Member app

Bottom navigation on phones, left rail on desktop, five items: **Home** (`/home`), **Opportunities**, **Events**, **People** (`/people`), **Me** (`/me`). Library and Circles are reached from Home, pillar pages and Me.

| Me section | Route |
|---|---|
| Profile | `/me/profile` |
| Membership and payments | `/me/membership`, `/checkout`, `/pay/[id]` |
| Receipts | `/me/receipts` |
| Certificates and CPD | `/me/certificates` |
| Contribution ledger (points) | `/me/points` |
| Saved items | `/me/saved` |
| My events | `/me/events` |
| My Circles | `/me/circles` |
| Introductions | `/me/introductions` |
| My submitted opportunities | `/me/submissions` |
| Verification | `/me/verification`, `/me/verify-student` |
| Notification and security settings | `/me/settings`, `/me/settings/security` |
| Data and privacy | `/me/privacy` |

Also: `/notifications` and `/offline` (shown by the service worker when there is no connection).

## Admin

All under `/admin`, shown only to staff who signed in with two-factor. The menu only lists what the person's role allows.

Today, Members, Verification, Opportunities, Moderation, Events, Circles, Library, Organisations, Tiers and waivers, Payments (and Reconciliation), Announcements, Reports, Pages and news, Pillars, Imports, Messages, Inbox, Privacy requests, Settings, Audit log, System, Style guide.

Additions to the build prompt's list, and why:

- **Moderation**: reports on opportunities and profiles need a queue (SRS OPP and NET reporting).
- **Messages** and **System**: failed messages and failed jobs need a place to retry (NFR-14).
- **Inbox**: contact form messages.
- **Privacy requests**: data subject requests with a 30 day due date (PRV).
- **Tiers and waivers**, **Pillars**: editable configuration instead of code changes.
- **Style guide**: the design system reference (Phase 5 deliverable).
