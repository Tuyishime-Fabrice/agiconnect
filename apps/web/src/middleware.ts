import { NextResponse, type NextRequest } from 'next/server';

/**
 * Content-Security-Policy with a fresh nonce for every page (see docs/architecture/THREAT-MODEL.md).
 * Next.js reads the nonce from the request header below and adds it to its own scripts, so only scripts
 * that the app itself sent can run. 'strict-dynamic' lets those scripts load the app's code chunks.
 */
export function buildCsp(nonce: string, opts: { dev: boolean; extraSources: string[] }) {
  const extra = opts.extraSources.join(' ');
  return [
    "default-src 'self'",
    // React needs eval only for its development tools; production builds never get it.
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${opts.dev ? " 'unsafe-eval'" : ''}`,
    // Inline style attributes are used by components; styles cannot run script.
    "style-src 'self' 'unsafe-inline'",
    // data: for QR codes rendered by the API; extra sources for uploads in object storage.
    `img-src 'self' data: blob:${extra ? ` ${extra}` : ''}`,
    `media-src 'self'${extra ? ` ${extra}` : ''}`,
    "font-src 'self'",
    "connect-src 'self'",
    "worker-src 'self'",
    "manifest-src 'self'",
    "object-src 'none'",
    "frame-src 'none'",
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

export function middleware(req: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString('base64');
  const csp = buildCsp(nonce, { dev: process.env.NODE_ENV === 'development', extraSources: extraSources() });
  const requestHeaders = new Headers(req.headers);
  requestHeaders.set('x-nonce', nonce);
  requestHeaders.set('Content-Security-Policy', csp);
  const res = NextResponse.next({ request: { headers: requestHeaders } });
  res.headers.set('Content-Security-Policy', csp);
  return res;
}

export const config = {
  // Node runtime, so CSP_EXTRA_SOURCES is read when the server starts rather than fixed at build time.
  runtime: 'nodejs',
  matcher: [
    {
      // Pages only: API responses set their own headers, and static files carry no script.
      source: '/((?!api/|_next/static|_next/image|sw\\.js|manifest\\.webmanifest|.*\\.(?:png|svg|ico|jpg|webp|avif|txt|xml)$).*)',
      missing: [
        { type: 'header', key: 'next-router-prefetch' },
        { type: 'header', key: 'purpose', value: 'prefetch' },
      ],
    },
  ],
};
