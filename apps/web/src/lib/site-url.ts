/**
 * The public address of the site, for link previews and share links. APP_URL is set on every deployment
 * (docs/DEPLOY-VERCEL.md); Vercel's own production address is the fallback.
 */
export function siteUrl(): string {
  const raw = process.env.APP_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000');
  return raw.replace(/\/$/, '');
}
