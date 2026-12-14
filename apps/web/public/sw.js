// AGI Connect service worker: offline page, cached static assets and recently viewed pages.
// API responses are never cached here, so private data does not linger on shared phones.
const VERSION = 'agi-v1';
const OFFLINE = '/offline';
const PRECACHE = [OFFLINE, '/mark.svg', '/icon-192.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;
  // Static build assets: cache first.
  if (url.pathname.startsWith('/_next/static/') || /\.(svg|png|webp|avif|ico)$/.test(url.pathname)) {
    e.respondWith(
      caches.match(req).then(
        (hit) => hit || fetch(req).then((res) => {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put(req, copy));
          return res;
        }),
      ),
    );
    return;
  }
  // Public pages: network first, fall back to the last copy, then the offline page.
  if (req.mode === 'navigate') {
    const publicPage = /^\/($|about|membership|pillars|events|opportunities|partners|news|legal|verify|library|circles)/.test(url.pathname);
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (publicPage && res.ok) {
            const copy = res.clone();
            caches.open(VERSION).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req).then((hit) => hit || caches.match(OFFLINE))),
    );
  }
});
