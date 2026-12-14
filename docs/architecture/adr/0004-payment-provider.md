# ADR 0004: Payment provider abstraction

- Status: Accepted (adapter design); aggregator choice open (DECISIONS-OPEN D-06)
- Date: 2026-12-14

## Context

Members pay by MTN MoMo, Airtel Money or card. The aggregator (IremboPay, Flutterwave or a local aggregator) depends on written fee quotes the founder has not received. `[FOUNDER TO CONFIRM]`

## Decision

- A `PaymentProvider` interface (`apps/api/src/modules/payments/provider.ts`): `initiate`, `query`, `verifyWebhook`, `parseWebhook`, `refund`. Settlement report fetching is added with the first real adapter.
- **Mock provider first and by default.** Outcomes are chosen by the phone number's last digit (1 insufficient funds, 2 timeout, 3 wrong PIN, 4 duplicate callback, others succeed), so every path is testable without money. Production refuses to start with the mock provider.
- A **Flutterwave adapter** exists because its API is publicly documented. It has not been run against a sandbox account and must be checked against current documentation before use.
- State machine in `packages/shared` (`canTransition`): `pending` to `successful`, `failed` or `expired`; `successful` to `refunded` or `partially_refunded`. Only a verified webhook or a server-side status query moves a payment out of `pending`. Payments expire after 15 minutes.
- Idempotency keys on checkout; every raw callback stored in `payment_event`; processing is idempotent so replays change nothing (PAY-03).
- Nightly reconciliation; mismatches appear on the admin Today screen.
- Receipts are numbered sequentially per year. Tax fields exist but stay off until the VAT and EBM position is confirmed (D-08).

## Consequences

Adding IremboPay or another aggregator is one new class plus configuration. Nothing outside `payments` changes.
