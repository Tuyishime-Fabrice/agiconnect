# ADR 0001: Stack and repository layout

- Status: Accepted for the MVP (Gate 3 waived by the session user, founder to ratify)
- Date: 2026-12-14

## Context

The build prompt (Part 5.1) asks for one TypeScript monorepo, Next.js for the web, a NestJS modular monolith, PostgreSQL 16, Redis with BullMQ, shared Zod validation and generated OpenAPI. The team is small (two developers or fewer), so the stack must be boring and well documented.

## Decision

- **pnpm workspaces** with three packages: `apps/web` (Next.js 15 App Router, React 19, Tailwind CSS 4), `apps/api` (NestJS 11 on Express, Prisma 6) and `packages/shared` (Zod schemas, constants, permission matrix and pure business rules used by both apps).
- **PostgreSQL 16** with Prisma migrations. **Redis 7** with BullMQ for reminders, digests, webhook processing, reconciliation and retention jobs. A separate worker process (`dist/worker.js`) runs the queues.
- **OpenAPI 3.1** is generated from the controllers (`pnpm --filter @agi/api openapi`, output in `docs/architecture/openapi.json`). Field rules live in the shared Zod schemas.
- Node 22 everywhere; versions pinned exactly in `package.json`.

## Deviation from the prompt

The prompt suggests `packages/ui`, `packages/config` and `packages/types`. We use a single `packages/shared` and keep UI components inside `apps/web/src/components`, because only one app renders UI in the MVP. Splitting later is mechanical. Recorded in `docs/CHANGELOG-SCOPE.md`.

## Consequences

One language and one validation library across the stack. The API is one deployable plus a worker using the same image. Module boundaries are enforced by convention (modules call each other's services, not each other's tables) rather than by separate deployables.
