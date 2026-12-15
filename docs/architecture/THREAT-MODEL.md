# Threat model

Scope: the three areas the build prompt names (payments, sign-in and uploads), plus the admin area. Method: list the assets, walk each flow, name what could go wrong (STRIDE), and record the control in the code or the gap still open. Review this file whenever a flow changes and before go-live.

## Assets

- Member personal data: names, emails, phone numbers, career details, verification documents (student cards, IDs).
- Money: membership and event payments, refunds.
- Trust: certificates and verified opportunities. A fake certificate or a scam opportunity hurts members and AGI's reputation.
- Staff accounts, which can read personal data and move money.

## Payments

| Threat | Control in the code | Status |
|---|---|---|
| Forged "payment successful" webhook (spoofing) | Webhooks must carry a valid HMAC signature; every webhook, valid or not, is stored in `payment_event`. On a valid webhook the API also **queries the provider** for the payment's real status before completing it. | In place (mock provider). Repeat for the real provider when keys arrive. |
| Paying less than the price (tampering) | The amount is set on the server from the tier or event price. A successful status with a different amount is recorded as `amount_mismatch` and does not complete the payment. | In place |
| Double charge from a double tap or a retried request | Idempotency key on payment creation; the state machine only moves forward once (`complete` returns false if already successful). | In place |
| Webhook lost or delayed | Members see a "check your phone" page that polls; a daily reconciliation job compares records with the provider; staff can press "Check with provider" on a payment (audited; a closed payment is flagged, never changed). | In place |
| Refund abuse by staff (elevation, repudiation) | Refunds need the `payments.refund` permission and a written reason; every refund is in the audit log. | In place |
| Calling a live payment endpoint from development | The API refuses to start in production with the mock provider, and development uses the mock only. Live keys are never in the repository. | In place |
| A demo mistaken for the real service, or a demo that takes real money | `DEMO_MODE` is off by default. With it on, the API refuses to start unless the payment, SMS and WhatsApp providers are all mocks and no real provider key is set, and every page shows a demo banner. Every other production rail (secrets, encryption key, secure cookies, developer tools off) still applies. Demo credentials are public, so a demo holds test data only | In place |
| Phone number in logs | Payment logs record ids and statuses, not phone numbers. | Check again when the real adapter is written |

## Sign-in and sessions

| Threat | Control in the code | Status |
|---|---|---|
| Password guessing | Argon2id hashes; at least 10 characters; common passwords and passwords containing the email name are refused; rate limits per email (8 per 15 minutes) and per IP (30 per 15 minutes). | In place |
| Account enumeration | Unknown emails take the same time as known ones; forgot-password always answers the same way. | In place |
| Stolen session cookie | `HttpOnly`, `SameSite=Lax`, `Secure` required in production; sessions are stored hashed on the server and can be revoked; idle timeouts of 30 days for members and 12 hours for staff (IAM-08). | In place |
| Cross-site request forgery | Double submit token (`agi_csrf` cookie and `x-csrf-token` header) on every state-changing request. | In place |
| Staff account takeover | Staff must use an authenticator app (TOTP); each code works only once; recovery codes are stored hashed; two-factor attempts are rate limited. Admin pages check two-factor, not only the role. | In place |
| Database copy or backup leaks staff authenticator seeds | Seeds are encrypted with AES-256-GCM under `ENCRYPTION_KEY`, a key kept apart from the database and from `SESSION_SECRET` (ADR 0009). Production refuses to start without it. Keys can be rotated without locking staff out. | In place |
| OAuth login CSRF or account linking by an unverified email | Single-use state value stored hashed with a 10 minute expiry; only verified provider emails are accepted. | In place. A nonce check is not implemented; add it if the provider returns ID tokens directly. |
| Phone OTP abuse (SMS cost) | 3 codes per user per hour, 5 per phone number per day. | In place |

## Uploads

| Threat | Control in the code | Status |
|---|---|---|
| Malware or a disguised file | Allow list of types per purpose, size limits, and magic-byte checks for JPEG, PNG, WebP and PDF. | In place. Virus scanning is not in the MVP; see DECISIONS-OPEN. |
| Script inside an uploaded file (stored XSS) | SVG is refused. Served files carry `X-Content-Type-Options: nosniff` and a sandboxing `Content-Security-Policy`; non-images are served with `Content-Disposition`. | In place |
| Reading someone else's verification document | All files are private; access is through short-lived signed links issued only to the owner or to staff with the right permission. Verification files are deleted 90 days after the decision. | In place |
| Filling the disk | Size limits per purpose; uploads need a signed-in user. | In place |

## The website itself

| Threat | Control in the code | Status |
|---|---|---|
| Injected script runs in a member's browser (XSS) | A `Content-Security-Policy` with a fresh nonce on every page (`apps/web/src/middleware.ts`): only scripts the app sent with that nonce run, plus the code chunks they load (`'strict-dynamic'`). No `unsafe-inline` or `unsafe-eval` for scripts in production; `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`. Checked by `packages/e2e/tests/security-headers.spec.ts`. | In place |
| Data sent to another site by injected code | `connect-src 'self'`: the browser can only call this site. Images and media from other hosts only if listed in `CSP_EXTRA_SOURCES` (the object storage host in production). | In place |
| Clickjacking | `frame-ancestors 'none'` and `X-Frame-Options: DENY`. | In place |
| Downgrade to plain HTTP | `Strict-Transport-Security: max-age=31536000` (one year). Subdomains and the browser preload list wait on DECISIONS-OPEN D-29. | In place |
| Styles | `style-src` allows inline styles, which components use for sizes; styles cannot run script. | Accepted |

## Admin area

| Threat | Control | Status |
|---|---|---|
| Staff seeing more than they need | Role permissions per action (`apps/api/src/common/auth.guard.ts`); the admin navigation only shows what the role allows. | In place |
| Untraceable changes | Audit log of staff actions with the reason where one is required; kept 730 days. | In place |
| Bulk export of member data | Exports need the reports permission and are audited. | In place |

## Gaps to close before go-live

1. Penetration test by an independent tester (SRS 11.2), after the real payment adapter is in.
2. Decide on virus scanning for uploads.
3. Confirm with counsel the breach notification steps in `docs/INCIDENT-RUNBOOK.md`.
