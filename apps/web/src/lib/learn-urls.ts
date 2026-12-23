import { siteUrl } from './site-url';

/**
 * Addresses for AGI Learn. With LEARN_URL (for example https://learn.growthinsightafrica.com) the LMS has its own
 * subdomain and its pages sit at the root there; without it (development, previews) it lives at /learn on this site.
 * Server only: LEARN_URL is read at request time, like APP_URL.
 */
export function learnOrigin(): string | null {
  const raw = process.env.LEARN_URL?.trim();
  if (!raw) return null;
  try {
    return new URL(raw).origin;
  } catch {
    return null;
  }
}

/** A link inside AGI Learn, used on AGI Learn pages. */
export function lp(path: string): string {
  const p = path.startsWith('/') ? path : `/${path}`;
  return learnOrigin() ? p : `/learn${p === '/' ? '' : p}`;
}

/** A link into AGI Learn from the main site (absolute when the LMS has its own subdomain). */
export function learnUrl(path = '/'): string {
  const o = learnOrigin();
  return o ? `${o}${path}` : lp(path);
}

/** A link from AGI Learn back to the main site (absolute when the LMS has its own subdomain). */
export function mainUrl(path = '/'): string {
  return learnOrigin() ? `${siteUrl()}${path}` : path;
}

/**
 * Sign-in lives on the main site. The return address is the /learn path, which the main site forwards to the
 * subdomain, so the sign-in form only ever accepts addresses on its own site.
 */
export function learnSignIn(path: string): string {
  return mainUrl(`/login?next=${encodeURIComponent(`/learn${path === '/' ? '' : path}`)}`);
}
