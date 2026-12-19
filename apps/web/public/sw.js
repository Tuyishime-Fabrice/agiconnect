// AGI Connect service worker: offline page, cached static assets and recently viewed pages.
// API responses are never cached here, so private data does not linger on shared phones.
const VERSION = 'agi-v7'; // bump when cached pages, images or their headers change
const OFFLINE = '/offline';
const PRECACHE = [OFFLINE, '/mark.svg', '/icon-192.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(VERSION)
      .then(async (c) => {
        await c.addAll(PRECACHE);
        // Also keep the scripts and styles the offline page loads, or it cannot start without a connection.
        const page = await c.match(OFFLINE);
        const html = page ? await page.text() : '';
        const assets = [...new Set([...html.matchAll(/(?:src|href)="(\/_next\/static\/[^"]+)"/g)].map((m) => m[1]))];
        await c.addAll(assets);
      })
      .then(() => self.skipWaiting()),
  );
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
  // Build assets have the content in their name, so a saved copy is never out of date: cache first.
  if (url.pathname.startsWith('/_next/static/')) {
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
  // Images and the logo keep their names when they change, so show the saved copy at once
  // and fetch a fresh one in the background for next time.
  if (/\.(svg|png|webp|avif|ico)$/.test(url.pathname)) {
    e.respondWith(
      caches.open(VERSION).then((c) =>
        c.match(req).then((hit) => {
          const fresh = fetch(req)
            .then((res) => {
              if (res.ok) c.put(req, res.clone());
              return res;
            })
            .catch(() => hit);
          if (hit) e.waitUntil(fresh);
          return hit || fresh;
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
