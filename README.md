# AGI Connect

The digital platform of AGI Community, operated by African Growth Insight Ltd. in Kigali: a public website, a member portal and an administrator dashboard for Rwanda's finance, data and business professionals and students.

**Status:** MVP built and tested locally with mock payment, SMS and WhatsApp providers. Not deployed. The approval gates were waived during the build session and the founder still has to ratify the scope and the provisional decisions. See [docs/SPRINT-SUMMARY.md](docs/SPRINT-SUMMARY.md) for what is done and what is left, and [docs/GO-LIVE-CHECKLIST.md](docs/GO-LIVE-CHECKLIST.md) for launch.

## Quick start (Docker)

```bash
docker compose up --build
```

Then open http://localhost:3000. The stack runs PostgreSQL, Redis, the API, the worker and the web app with mock providers. Load demo data with `docker compose run --rm -e SEED_DEMO=true api node dist/seed/seed.js` (development only).

## Developers and AI agents

Read [CLAUDE.md](CLAUDE.md) first: commands, layout and the rules every change must follow.

## Documents

- Scope: [docs/GATE-1-SUMMARY.md](docs/GATE-1-SUMMARY.md), [docs/MVP-SCOPE.md](docs/MVP-SCOPE.md), [docs/BACKLOG.md](docs/BACKLOG.md)
- Decisions: [docs/DECISIONS-OPEN.md](docs/DECISIONS-OPEN.md), [docs/GATES.md](docs/GATES.md)
- Architecture: [docs/architecture/README.md](docs/architecture/README.md)
- UX and design: [docs/ux/](docs/ux/), [docs/design/DESIGN-SYSTEM.md](docs/design/DESIGN-SYSTEM.md)
- Operations: [docs/INCIDENT-RUNBOOK.md](docs/INCIDENT-RUNBOOK.md)
