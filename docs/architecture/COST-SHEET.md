# Running cost sheet

What AGI Connect costs to run each month. Every price below is unknown until quotes come in, so each is marked `[FOUNDER TO CONFIRM]` and listed in `docs/DECISIONS-OPEN.md`. Do not fill in a number without a written quote.

## Fixed monthly costs

| Item | What it covers | Sizing for Year 1 | Monthly cost (RWF) |
|---|---|---|---|
| Application server | Web app, API and worker in containers | 4 vCPU, 8 GB RAM is enough; Chromium for PDFs needs about 1 GB | `[FOUNDER TO CONFIRM]` |
| Managed PostgreSQL, or a second server | All records | 2 vCPU, 4 GB, 50 GB disk | `[FOUNDER TO CONFIRM]` |
| Redis | Queues and rate limits | Smallest size offered | `[FOUNDER TO CONFIRM]` |
| Object storage | Uploads, PDFs, materials | 20 GB in Year 1 | `[FOUNDER TO CONFIRM]` |
| Off-site backups in Rwanda | Daily encrypted database dumps | 30 days kept | `[FOUNDER TO CONFIRM]` |
| Domain and TLS | `[FOUNDER TO CONFIRM]` domain; TLS from Let's Encrypt is free | | `[FOUNDER TO CONFIRM]` |
| Staging | Smaller copy of production | Half the production size | `[FOUNDER TO CONFIRM]` |

## Costs that grow with use

| Item | Unit | Price per unit | Notes |
|---|---|---|---|
| Mobile money collection | Per successful payment | `[FOUNDER TO CONFIRM]` percent | Aggregator fee; see ADR 0004 |
| Card payments | Per successful payment | `[FOUNDER TO CONFIRM]` percent | |
| SMS | Per message | `[FOUNDER TO CONFIRM]` | Used for codes and urgent notices only |
| WhatsApp Business | Per conversation | `[FOUNDER TO CONFIRM]` | Template messages only; see ADR 0007 |
| Email | Per 1,000 emails | `[FOUNDER TO CONFIRM]` | Many providers have a free tier at this volume |

The admin report at `/admin/reports` shows message volumes and cost per channel each month, using the unit prices set in `/admin/settings`, so the founder can compare this sheet with what is actually spent.
