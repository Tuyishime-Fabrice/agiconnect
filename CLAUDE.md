# AGI Connect: guide for agents and developers

AGI Connect is the digital platform of AGI Community (African Growth Insight Ltd., Kigali): a public website, a member portal and an administrator dashboard. Founder and product owner: Thacien HARAGIRIMANA.

## Current status

- Phases 1 and 2 (research and SRS assessment) are complete.
- Phase 3 (MVP scope) is drafted and **waiting for Gate 1 approval**. Start with `docs/GATE-1-SUMMARY.md`.
- There is no application code yet. Do not start Phase 4 work or any build beyond a gate until the founder has approved that gate in writing (build prompt Part 9).

## Where things are

| Path | Contents |
|---|---|
| `docs/GATE-1-SUMMARY.md` | One-page summary for the founder |
| `docs/MVP-SCOPE.md` | MVP promise, metrics, tiers, pillars, scope, exclusions, cut line |
| `docs/CHANGELOG-SCOPE.md` | Every SRS requirement moved, merged, split or dropped, with reasons |
| `docs/BACKLOG.md` | Epics and user stories (generated, do not edit by hand) |
| `docs/ESTIMATE.md` | Effort for both scopes against RWF 22.5M (generated, do not edit by hand) |
| `docs/DECISIONS-OPEN.md` | Open decisions register and assumptions |
| `docs/reference/` | Source documents: SRS v2.0 (original .docx and a Markdown conversion), research report, build prompt, logo |
| `tools/backlog/` | Story data, estimate template and the renderer for BACKLOG.md and ESTIMATE.md |

## Commands

```bash
python3 tools/backlog/render.py docs
```

Regenerates `docs/BACKLOG.md` and `docs/ESTIMATE.md` after editing `tools/backlog/backlog_data.py` or `tools/backlog/ESTIMATE.tmpl.md`. Install, run, test, lint, migrate and seed commands will be added here in Sprint 0 (build prompt Part 6.3).

## Rules that apply to all work

1. The SRS v2.0 is the requirements baseline. The build prompt decides MVP sequencing. SRS quality, security, privacy and performance standards are never weakened silently.
2. Every requirement moved, merged, split or dropped goes into `docs/CHANGELOG-SCOPE.md` with the SRS ID, change, reason and release.
3. Do not invent facts. Unknown prices, fees, legal deadlines, partner names and member numbers are written as `[FOUNDER TO CONFIRM]` and added to `docs/DECISIONS-OPEN.md`.
4. Mobile first, low data, Android first: design and test at 360 px on throttled 3G or 4G.
5. Writing style: plain, warm, professional English. **No em dashes or en dashes anywhere** (documents, interface copy, code comments, commit messages). Use commas, colons, parentheses or full stops. Files in `docs/reference/` are verbatim sources and are exempt.
6. All interface strings live in locale files. English at launch; French and Kinyarwanda in R2.
7. Never commit secrets. Use the mock payment provider until sandbox keys are supplied. Never call production payment, SMS or WhatsApp endpoints from development. Never use real member data outside production.
8. When something is ambiguous, record the question in `docs/DECISIONS-OPEN.md`, choose the safer reading and mention it in the sprint summary.

Check for forbidden dashes before committing:

```bash
LC_ALL=C.UTF-8 grep -rnP '[\x{2013}\x{2014}]' --include='*.md' --include='*.py' --include='*.ts' --include='*.tsx' --include='*.json' . | grep -v '^./docs/reference/'
```
