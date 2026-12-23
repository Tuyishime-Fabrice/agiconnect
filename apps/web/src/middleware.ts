import { NextResponse, type NextRequest } from 'next/server';

/**
 * Content-Security-Policy with a fresh nonce for every page (see docs/architecture/THREAT-MODEL.md).
 * Next.js reads the nonce from the request header below and adds it to its own scripts, so only scripts
 * that the app itself sent can run. 'strict-dynamic' lets those scripts load the app's code chunks.
 */
/**
 * AGI Learn pages may embed YouTube: only the privacy-enhanced player (youtube-nocookie.com), its thumbnails
 * (i.ytimg.com) and the IFrame API script (www.youtube.com). Nothing else, and only on AGI Learn pages and the course
 * builder (which previews a pasted video).
 */
const YOUTUBE = { frame: 'https://www.youtube-nocookie.com', img: 'https://i.ytimg.com', script: 'https://www.youtube.com' };

export function buildCsp(nonce: string, opts: { dev: boolean; extraSources: string[]; youtube?: boolean }) {
  const extra = opts.extraSources.join(' ');
  const yt = !!opts.youtube;
  return [
    "default-src 'self'",
    // React needs eval only for its development tools; production builds never get it. The YouTube host is for
    // browsers without 'strict-dynamic'; the others load the IFrame API through the app's own trusted script.
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${yt ? ` ${YOUTUBE.script}` : ''}${opts.dev ? " 'unsafe-eval'" : ''}`,
    // Inline style attributes are used by components; styles cannot run script.
    "style-src 'self' 'unsafe-inline'",
    // data: for QR codes rendered by the API; extra sources for uploads in object storage.
    `img-src 'self' data: blob:${extra ? ` ${extra}` : ''}${yt ? ` ${YOUTUBE.img}` : ''}`,
    `media-src 'self'${extra ? ` ${extra}` : ''}`,
    "font-src 'self'",
    // AGI Learn sends assignment files straight to object storage, so its pages may also connect there.
    `connect-src 'self'${yt && extra ? ` ${extra}` : ''}`,
    "worker-src 'self'",
    "manifest-src 'self'",
    "object-src 'none'",
    yt ? `frame-src ${YOUTUBE.frame}` : "frame-src 'none'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ');
}

/** Origins allowed for images and media besides this site, for example the object storage host in production. */
function extraSources(): string[] {
  return (process.env.CSP_EXTRA_SOURCES ?? '')
    .split(/[\s,]+/)
    .filter((s) => /^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(s));
}

function learnOrigin(): URL | null {
  try {
    return process.env.LEARN_URL ? new URL(process.env.LEARN_URL) : null;
  } catch {
    return null;
  }
}

/** Paths that belong to AGI Learn, as they appear on the learn subdomain. */
const LEARN_PATH = /^\/(?:$|courses(?:\/|$)|my(?:\/|$)|certificates\/)/;

/** Old course addresses on the main site (LMS Phase 4) and where they live in AGI Learn now. */
function oldCoursePath(p: string): string | null {
  if (p === '/courses' || p === '/courses/') return '/';
  const m = p.match(/^\/courses\/([^/]+)(?:\/(?:lessons\/([^/]+)|(quiz)))?\/?$/);
  if (!m) return null;
  return m[2] ? `/courses/${m[1]}/${m[2]}` : m[3] ? `/courses/${m[1]}/quiz` : `/courses/${m[1]}`;
}

/**
 * Routing for AGI Learn. With LEARN_URL set, the learn subdomain serves the /learn pages at its root, and the main
 * site sends /learn and the old /courses addresses there. Without LEARN_URL, AGI Learn is at /learn on this site.
 */
function route(req: NextRequest): { redirect?: string; rewrite?: string; learn: boolean } {
  const learn = learnOrigin();
  const p = req.nextUrl.pathname;
  const qs = req.nextUrl.search;
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host');
  const app = (process.env.APP_URL ?? '').replace(/\/$/, '');
  if (learn && host === learn.host) {
    if (p === '/learn' || p.startsWith('/learn/')) return { redirect: `${learn.origin}${p.slice(6) || '/'}${qs}`, learn: true };
    // Sign-in, profiles, Verify and the rest stay on the main site.
    if (!LEARN_PATH.test(p)) return app ? { redirect: `${app}${p}${qs}`, learn: false } : { learn: false };
    return { rewrite: `/learn${p === '/' ? '' : p}${qs}`, learn: true };
  }
  if (p === '/learn' || p.startsWith('/learn/')) return learn ? { redirect: `${learn.origin}${p.slice(6) || '/'}${qs}`, learn: true } : { learn: true };
  const old = oldCoursePath(p);
  if (old) return { redirect: learn ? `${learn.origin}${old}${qs}` : `/learn${old === '/' ? '' : old}${qs}`, learn: true };
  return { learn: false };
}

/** AGI Learn pages that need an account: My learning, certificates, lessons and the final quiz (not the catalogue or course pages). */
const LEARN_PRIVATE = /^\/(?:my(?:\/|$)|certificates\/|courses\/[^/]+\/[^/]+)/;

export function middleware(req: NextRequest) {
  const r = route(req);
  if (r.redirect) return NextResponse.redirect(new URL(r.redirect, req.url), 308);
  // A prefetch needs the learn subdomain's rewrite and nothing else (no nonce: it renders no document).
  if (req.headers.get('next-router-prefetch') || req.headers.get('purpose') === 'prefetch') {
    return r.rewrite ? NextResponse.rewrite(new URL(r.rewrite, req.url)) : NextResponse.next();
  }
  // No session cookie at all: straight to sign-in, then back. (A stale cookie is caught by the page itself.)
  if (r.learn && !req.cookies.get('agi_session')) {
    const inner = (r.rewrite ?? req.nextUrl.pathname).split('?')[0].replace(/^\/learn/, '') || '/';
    if (LEARN_PRIVATE.test(inner)) {
      const app = (process.env.APP_URL ?? '').replace(/\/$/, '');
      const login = `${learnOrigin() ? app : ''}/login?next=${encodeURIComponent('/learn' + inner + req.nextUrl.search)}`;
      return NextResponse.redirect(new URL(login, req.url), 307);
    }
  }
  const nonce = Buffer.from(crypto.randomUUID()).toString('base64');
  const csp = buildCsp(nonce, { dev: process.env.NODE_ENV === 'development', extraSources: extraSources(), youtube: r.learn || req.nextUrl.pathname.startsWith('/admin/courses/') });
  const requestHeaders = new Headers(req.headers);
  requestHeaders.set('x-nonce', nonce);
  requestHeaders.set('Content-Security-Policy', csp);
  // The root layout leaves out the main site's header and footer on AGI Learn pages.
  if (r.learn) {
    requestHeaders.set('x-agi-space', 'learn');
    // The page's address inside AGI Learn, for the top bar's current section.
    const inner = (r.rewrite ? r.rewrite : req.nextUrl.pathname).split('?')[0].replace(/^\/learn/, '') || '/';
    requestHeaders.set('x-learn-path', inner);
  } else {
    requestHeaders.delete('x-agi-space');
    requestHeaders.delete('x-learn-path');
  }
  const res = r.rewrite
    ? NextResponse.rewrite(new URL(r.rewrite, req.url), { request: { headers: requestHeaders } })
    : NextResponse.next({ request: { headers: requestHeaders } });
  res.headers.set('Content-Security-Policy', csp);
  return res;
}

export const config = {
  // Node runtime, so CSP_EXTRA_SOURCES is read when the server starts rather than fixed at build time.
  runtime: 'nodejs',
  matcher: [
    {
      // Pages only: API responses set their own headers, and static files carry no script.
      // Prefetches come through too, for the AGI Learn routing only (see the start of middleware()).
      source: '/((?!api/|_next/static|_next/image|sw\\.js|manifest\\.webmanifest|.*\\.(?:png|svg|ico|jpg|webp|avif|txt|xml)$).*)',
    },
  ],
};
