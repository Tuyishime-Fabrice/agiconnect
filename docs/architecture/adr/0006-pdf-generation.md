# ADR 0006: PDF receipts, certificates and CPD statements

- Status: Accepted
- Date: 2026-12-14

## Decision

PDFs are rendered from HTML templates with headless Chromium (`playwright-core`, one shared browser per process, launched on first use). The API image installs Debian's `chromium` package; `CHROMIUM_PATH` overrides the location. Certificates carry a public verification code checked at `/verify/{code}`.

## Why

One templating approach for web views and PDFs; correct text shaping for French and Kinyarwanda in R2; no paid PDF service.

## Consequences

The API image is larger (about 800 MB). PDF rendering is memory-heavy. Certificates are rendered once and cached by code; today finalising an event renders them inside the request. For large events this should move to the worker (tracked in the backlog as a follow-up).
