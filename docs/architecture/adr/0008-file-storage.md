# ADR 0008: File storage

- Status: Accepted
- Date: 2026-12-14

## Decision

- A storage service with two drivers: a local folder (development and single-server installs) and any S3-compatible bucket (MinIO if self-hosted in Rwanda).
- Buckets are private. Files are served through signed links that expire after 10 minutes (PRF-04).
- Uploads are checked by type and size per purpose (photo, verification proof, logo, cover, library file, audio), and by magic bytes, not just the file name.
- Verification proofs are deleted 90 days after the decision (SRS 10.2), by the daily retention job.
