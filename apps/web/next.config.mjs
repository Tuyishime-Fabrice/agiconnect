import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** @type {import('next').NextConfig} */
const api = process.env.API_INTERNAL_URL || 'http://localhost:4000';

const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Permissions-Policy', value: 'camera=(self), microphone=(), geolocation=()' },
  // Browsers only honour this over HTTPS. One year, this host only: includeSubDomains and preload wait until
  // the founder confirms every AGI subdomain serves HTTPS (DECISIONS-OPEN). The Content-Security-Policy is
  // set per request in src/middleware.ts, because it carries a fresh nonce.
  { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
];

export default {
  reactStrictMode: true,
  poweredByHeader: false,
  output: 'standalone',
  // Trace from the monorepo root so the standalone build includes the shared package.
  outputFileTracingRoot: path.join(path.dirname(fileURLToPath(import.meta.url)), '../..'),
  transpilePackages: ['@agi/shared'],
  // The browser only ever talks to this origin. API calls are proxied so session cookies stay first-party.
  // On Vercel the top-level rewrites in /vercel.json send /api to the api service first, so this one is only used
  // with docker compose and in development.
  async rewrites() {
    return [{ source: '/api/:path*', destination: `${api}/api/:path*` }];
  },
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
  images: { formats: ['image/avif', 'image/webp'] },
};
