# ADR 0007: WhatsApp and SMS providers

- Status: Accepted (adapters); accounts and budget open (DECISIONS-OPEN D-09)
- Date: 2026-12-14

## Decision

- One `NotificationService` with templates per event and channel adapters: in-app, email (SMTP), SMS (Pindo adapter) and WhatsApp (Meta WhatsApp Cloud API adapter). All default to **mock** in development and staging.
- Every send checks consent and preferences, respects quiet hours (21:00 to 07:00 Kigali time for non-urgent messages), logs cost for SMS and WhatsApp, and retries with backoff. Transactional messages cannot be switched off.
- WhatsApp: outbound approved templates only in the MVP; inbound handles the STOP opt-out only (D-22). A monthly cap (default USD 0, so marketing messages stay paused until the founder sets a budget) stops marketing sends when reached.

## Open

SMS sender ID approval for MTN and Airtel, WhatsApp Business verification and template approval, and the monthly WhatsApp budget. `[FOUNDER TO CONFIRM]`
