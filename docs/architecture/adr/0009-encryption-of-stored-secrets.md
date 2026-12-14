# ADR 0009: Encryption of secrets stored at rest

- Status: Accepted
- Date: 2026-12-14

## Context

Staff authenticator seeds (SEC-03) must be readable by the API to check codes, so they cannot be hashed. They are encrypted in the database. The first build derived the encryption key from `SESSION_SECRET`. That tied two unrelated secrets together: rotating the session secret, the normal response to a leaked session secret, would have made every seed unreadable and locked all staff out of two-factor.

## Decision

- A separate key, `ENCRYPTION_KEY`: 32 random bytes in base64 (`openssl rand -base64 32`). In production the API refuses to start if it is missing, the wrong length, or equal to `SESSION_SECRET`. Development and tests use a fixed development key when it is empty.
- AES-256-GCM with a random 96-bit IV per value (`apps/api/src/common/crypto.ts`). Stored format: `v2.<key id>.<iv>.<tag>.<ciphertext>`. The key id is the first 8 hex characters of the key's SHA-256, so it identifies the key without revealing it.
- Rotation: old keys go in `ENCRYPTION_KEY_PREVIOUS` (comma separated) and stay readable. `pnpm --filter @agi/api secrets:reencrypt` moves every value to the current key. It is safe to repeat, and prints counts only.
- Compatibility: `v1` values from the first build are still read with the old derived key. A value under an old key is re-encrypted when its owner next signs in with two-factor, or by the command above.

## Consequences

- `SESSION_SECRET` can be rotated without touching two-factor, once `secrets:reencrypt` has run (procedure in `docs/INCIDENT-RUNBOOK.md`).
- Losing `ENCRYPTION_KEY` means staff must set up two-factor again, so a copy must be kept outside the server (DECISIONS-OPEN D-30).
- A database leak alone does not reveal the seeds. A leak of the database and the key together does: then staff must re-enrol.
- New kinds of stored secret (for example provider tokens added later) use the same `encrypt` and `decrypt`, and must be added to `secrets:reencrypt`.
