// Network-first: always fetch the newest site, never serve a stale old build.
const CACHE_NAME = 'fire-arena-v2';

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// No fetch handler on purpose: the browser's normal fast network/HTTP cache is used.
