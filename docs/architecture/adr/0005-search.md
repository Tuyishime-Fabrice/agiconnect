# ADR 0005: Search in PostgreSQL

- Status: Accepted
- Date: 2026-12-14

## Decision

Opportunities and library items are searched with PostgreSQL full-text search (`to_tsvector` with `websearch_to_tsquery`, English configuration). The `pg_trgm` extension is installed for fuzzy matching on names. No separate search server.

## Why

Year 1 volumes are thousands of rows, not millions. One less service to host, secure and back up in Rwanda. SRS LIB-03 and OPP-03 are met.

## Revisit when

Search needs French or Kinyarwanda stemming (R2 languages), or query times pass 200 ms at the 95th percentile.
