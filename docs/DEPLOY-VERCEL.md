# Putting the website on Vercel

Vercel can host the **website** (`apps/web`: public site, member app and admin screens). It cannot host the rest of AGI Connect:

| Part | Where it can run |
|---|---|
| Website (`apps/web`, Next.js) | Vercel, or the web Docker image |
| API (`apps/api`, NestJS) | A server or container host that keeps a process running (the API Docker image) |
| Worker (`apps/api`, `dist/worker.js`) | The same kind of host: it runs all the time and is not a web request |
| PostgreSQL 16 and Redis 7 | Managed databases or the same server |

Every page that shows data asks the API, so **the website on Vercel only works once the API is running somewhere** with a public HTTPS address. Without it, data pages show the "Something went wrong" screen.

## Data in Rwanda (read before using real member data)

Vercel's servers are outside Rwanda. Every page and API call, including sign-in details and member data, passes through them. Until the hosting decision (D-07) and D-32 are settled with NCSA, use a Vercel deployment **only as a demo with demo data and mock providers**, never with real members. For launch, the whole stack (`docker compose`) can run with a Rwandan provider instead.

## Steps (in the Vercel dashboard)

1. **Add New Project**, import the GitHub repository `Tuyishime-Fabrice/agiconnect`.
2. **Root Directory**: `apps/web`. Vercel then reads `apps/web/vercel.json`, which installs the whole pnpm workspace and builds the shared package before the website.
3. **Node.js version**: 22.x (Project Settings, General).
4. **Environment variables** (Project Settings, Environment Variables), set **before** the first build:

   | Name | Value | Why |
   |---|---|---|
   | `API_INTERNAL_URL` | The API's public HTTPS address, without `/api` (for example `https://api.example.org`) | Calls to `/api` on the website are forwarded there; it is read at build time, so redeploy after changing it |
   | `CSP_EXTRA_SOURCES` | The file storage host, if uploads are on S3 | Lets uploaded images show under the Content-Security-Policy |
   | `AUTH_PROVIDERS` | Leave empty unless Google or LinkedIn sign-in is set up on the API | Shows the sign-in buttons |

5. **Deploy**. The production branch is the repository's default branch.
6. On the **API**, set `APP_URL` to the Vercel address (for example `https://agiconnect.vercel.app`, or the custom domain), so links in emails point to the website, and keep `COOKIE_SECURE=true`.

## Checks after the first deploy

- `/` and `/login` open; signing in with a demo account works (demo data only).
- Response headers include `Content-Security-Policy` with a nonce and `Strict-Transport-Security`.
- Vercel's preview toolbar may log Content-Security-Policy warnings on preview deployments. That is expected: the policy does not allow its script.
