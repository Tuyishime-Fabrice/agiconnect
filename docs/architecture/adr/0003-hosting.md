# ADR 0003: Hosting

- Status: **Proposed, decision open** (DECISIONS-OPEN D-07)
- Date: 2026-12-14

## Context

Law N° 058/2021 on personal data protection and the SRS (11.3) point to hosting personal data in Rwanda, or holding NCSA authorisation to store it elsewhere. The founder has not yet chosen a provider or confirmed NCSA registration status. `[FOUNDER TO CONFIRM]`

## Decision (what is fixed now)

- Everything runs in **containers** (`infra/docker/api.Dockerfile`, `infra/docker/web.Dockerfile`), so the platform can move providers in a day. `docker-compose.yml` describes the full stack.
- Three environments: development (laptop, mock providers), staging (same images, sandbox providers, synthetic data only) and production. See `ENVIRONMENTS.md`.
- Default plan: personal data hosted with a provider operating in Rwanda (quotes from at least two), encrypted daily database backups to a second location in Rwanda or covered by NCSA authorisation, restore tested quarterly (NFR-05).
- Static assets may use a CDN only if no personal data passes through it, subject to counsel's advice.

## Open

Provider, NCSA status, backup location and the production orchestrator (a single VM with Docker Compose is enough for Year 1 volumes; a managed container service if the provider offers one).
