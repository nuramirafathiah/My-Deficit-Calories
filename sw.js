// Service worker: caches the whole app for offline use. Personal data is in IndexedDB,
// never in this cache. Bump VERSION whenever any file changes so users get the update.
const VERSION = 'my-balance-v1.0.0';
const ASSETS = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/app.css',
  'js/ai.js',
  'js/app.js',
  'js/calc.js',
  'js/charts.js',
  'js/dates.js',
  'js/db.js',
  'js/foods.js',
  'js/parser.js',
  'js/store.js',
  'js/ui.js',
  'js/views/activity.js',
  'js/views/addfood.js',
  'js/views/cycle.js',
  'js/views/diary.js',
  'js/views/home.js',
  'js/views/onboarding.js',
  'js/views/profile.js',
  'js/views/progress.js',
  'js/views/shared.js',
  'js/views/stepimport.js',
  'icons/apple-touch-icon.png',
  'icons/favicon-32.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/maskable-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(VERSION).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // never touch AI proxy or other origins
  // Navigations: serve the cached shell (offline-first), refresh in background
  if (req.mode === 'navigate') {
    event.respondWith(
      caches.match('index.html').then((cached) => {
        const net = fetch(req).then((res) => { if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put('index.html', copy)); } return res; }).catch(() => cached);
        return cached || net;
      }),
    );
    return;
  }
  // Static assets: cache first, fall back to network and cache the result
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((cached) => cached || fetch(req).then((res) => {
      if (res.ok && res.type === 'basic') { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
      return res;
    })),
  );
});
