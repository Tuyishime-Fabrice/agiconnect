# ADR 0002: Authentication with server-side sessions

- Status: Accepted for the MVP
- Date: 2026-12-14

## Context

SRS IAM-01 to IAM-08 require email and password, Google and LinkedIn sign-in, two-factor for staff, revocable sessions and idle timeouts. The web app is a single first-party site, so the browser never needs to hold a bearer token.

## Decision

- **Opaque session id in an HTTP-only cookie** (`agi_session`, SameSite Lax, Secure in production), with the session stored in PostgreSQL. Idle timeout 30 days for members and 12 hours for staff (IAM-08). Members can see and revoke sessions from Security settings.
- **CSRF**: double-submit token. A readable `agi_csrf` cookie must match the `x-csrf-token` header on every non-GET request; the token rotates at sign-in.
- **Passwords**: Argon2id (`@node-rs/argon2`), minimum 10 characters, checks against the email and common passwords, constant-time handling of unknown emails, rate limits on sign-in and reset. Staff authenticator codes are accepted once only (replay protection).
- **Two-factor**: TOTP (RFC 6238) with one-time recovery codes. Mandatory for every staff role before the admin area opens; the session records whether the code was checked (`mfaVerified`).
- **Google and LinkedIn**: OpenID Connect authorisation code flow with a single-use state value (stored hashed, 10 minute expiry), switched on per deployment (`GOOGLE_*`, `LINKEDIN_*`, `AUTH_PROVIDERS`). Accounts are linked by verified email only.
- The web server proxies `/api/*` to the API so cookies stay first-party.

## Alternatives considered

JWT access and refresh tokens: harder to revoke at once (IAM-05) and adds token storage risk in the browser, for no benefit in a single web app. Rejected.

## Consequences

Every API request reads the session row (indexed lookup). Revocation is immediate. A native app in R2 can reuse the same sessions through a cookie jar or get its own token flow then.
