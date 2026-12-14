# Gate record

The build prompt (Part 9) defines five approval gates. This file records what happened at each.

| Gate | Status | Date | Notes |
|---|---|---|---|
| Gate 1: Scope | Package presented; gate waived by the session user | 2026-12-14 | The person running the build session asked for all remaining phases to be completed in one go. Open decisions were given provisional defaults (see DECISIONS-OPEN.md, "Decided"). **This is not the founder's written approval.** The founder should review the scope package and ratify or change the defaults. |
| Gate 2: Experience | Waived by the session user | 2026-12-14 | UX and design documents in `docs/ux/` and `docs/design/`. Usability testing with 8 real participants has not happened and must happen before launch. |
| Gate 3: Architecture | Waived by the session user | 2026-12-14 | ADRs, ERD, threat model and cost sheet in `docs/architecture/`. Hosting, NCSA status and aggregator remain open. |
| Gate 4: UAT | Not reached | | Needs a staging deployment, UAT with 10 to 15 real members, an independent penetration test and an accessibility audit. |
| Gate 5: Go-live | Not reached | | See `docs/GO-LIVE-CHECKLIST.md`. |

Because gates 1 to 3 were waived rather than approved, any founder decision that differs from a default may require rework. The defaults were chosen to keep that rework small (configuration rather than code wherever possible).
