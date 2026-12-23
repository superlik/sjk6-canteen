const CACHE = 'sjk6-v1';
const ASSETS = [
  './',
  './index.html',
  './admin.html',
  './firebase-config.js',
  './schedule-util.js',
  './firebase-init.js',
  './menu-data.js',
  './manifest.json',
  './icon.svg'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(c => {
      // Only cache assets that actually exist; don't fail the whole install on one 404.
      return Promise.all(
        ASSETS.map(a =>
          fetch(a).then(resp => resp.ok ? c.put(a, resp.clone()) : null)
            .catch(() => { /* skip missing assets */ })
        )
      ).then(() => self.skipWaiting());
    })
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;

  // Navigation: network-first, fallback to cached index.html (offline shell)
  if (e.request.mode === 'navigate') {
    e.respondWith(
      fetch(e.request).catch(() => caches.match('./index.html'))
    );
    return;
  }

  // Other same-origin: cache-first, update in background
  e.respondWith(
    caches.match(e.request).then(cached => {
      const networked = fetch(e.request).then(resp => {
        if (resp.ok) {
          const copy = resp.clone(); // clone synchronously before the body is consumed
          caches.open(CACHE).then(c => c.put(e.request, copy));
        }
        return resp;
      }).catch(() => cached);
      return cached || networked;
    })
  );
});
