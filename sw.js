/* ──────────────────────────────────────────────────────────
   Service Worker — Renda Passiva B3
   Cache-first para assets estáticos.
   data.js (bundle estático) é cacheado se existir.
────────────────────────────────────────────────────────── */
const CACHE_NAME = 'comparador-b3-v6';
const STATIC_ASSETS = [
  'index.html',
  'style.css',
  'app.js',
  'icon.svg',
  'https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js',
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache =>
      cache.addAll(STATIC_ASSETS)
        .catch(() => {})
        .then(() => fetch('data.js').then(r => r.ok ? cache.put('data.js', r) : null).catch(() => {}))
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  // Apenas cache de GETs de assets estáticos (não APIs de dados)
  if (event.request.method !== 'GET') return;
  if (url.host.includes('yahoo') || url.host.includes('corsproxy') || url.host.includes('allorigins')) return;

  event.respondWith(
    caches.match(event.request)
      .then(cached => {
        if (cached) return cached;
        return fetch(event.request).then(response => {
          if (!response || response.status !== 200 || response.type === 'opaque') return response;
          return caches.open(CACHE_NAME).then(cache => {
            cache.put(event.request, response.clone());
            return response;
          });
        });
      })
      .catch(() => caches.match('index.html'))
  );
});
