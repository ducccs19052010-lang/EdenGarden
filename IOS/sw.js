const CACHE_NAME = 'eden-garden-pwa-v1';
const SHELL_ASSETS = [
  './',
  './index.html',
  './timer.html',
  './manifest.json',
  './css/app.css',
  './js/themes.js',
  './js/store.js',
  './js/ui.js',
  './js/shortcuts.js',
  './js/app.js',
  './js/stats.js',
  './js/timer.js',
  './icons/apple-touch-icon.png',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache =>
      Promise.allSettled(SHELL_ASSETS.map(url => cache.add(url)))
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (!req || req.method !== 'GET') return;

  let url;
  try {
    url = new URL(req.url);
  } catch (e) {
    return;
  }

  // Never cache Gemini API calls
  if (url.hostname === 'generativelanguage.googleapis.com') return;

  if (url.origin === self.location.origin) {
    // App shell: Network-first so updates arrive fast, fallback to cache offline
    event.respondWith(
      fetch(req)
        .then(res => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(req, { ignoreSearch: true }).then(hit => hit || caches.match('./index.html')))
    );
    return;
  }

  // Third-party static CDNs (Tailwind, Lucide, Chart.js, Fonts): Stale-while-revalidate
  if (/^(cdn\.tailwindcss\.com|unpkg\.com|cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com)$/i.test(url.hostname)) {
    event.respondWith(
      caches.match(req).then(cached => {
        const netPromise = fetch(req)
          .then(res => {
            if (res && (res.ok || res.type === 'opaque')) {
              const copy = res.clone();
              caches.open(CACHE_NAME).then(cache => cache.put(req, copy)).catch(() => {});
            }
            return res;
          })
          .catch(() => null);
        return cached || netPromise;
      })
    );
  }
});
