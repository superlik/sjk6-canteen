const CACHE = 'sjk6-v1';
const ASSETS = [
  './',
  './index.html',
  './admin.html',
  './firebase-config.js',
  './schedule-util.js',
  './firebase-init.js',
  '../menu-data.js'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting())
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
  const url = new URL(e.request.url);
  // Only handle same-origin GET requests; skip cross-origin (Firebase, etc.)
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;

  // Navigation requests: network-first, fallback cache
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
        if (resp.ok) caches.open(CACHE).then(c => c.put(e.request, resp.clone()));
        return resp;
      }).catch(() => cached);
      return cached || networked;
    })
  );
});