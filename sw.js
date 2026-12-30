// =========================================================
// PLAY & DISCOVER — Resilient PWA Service Worker
// Network-first when online (instant updates, zero stale JS/HTML)
// with full offline cache fallback for Capacitor & offline browsers.
// =========================================================
const CACHE_NAME = 'play-discover-v6.0.0';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/tailwind.css',
  './css/styles.css',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './data/curriculum.js',
  './data/lessons.js',
  './data/scientists.js',
  './data/experiments.js',
  './data/virtual_labs_data.js',
  './data/experiment_videos.js',
  './data/quizzes.js',
  './js/storage.js',
  './js/zip-backup.js',
  './js/audio-video.js',
  './js/media-library.js',
  './js/exp-videos.js',
  './js/labs.js',
  './js/games.js',
  './js/quizzes-ui.js',
  './js/teacher.js',
  './js/journey-features.js',
  './js/app.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.allSettled(
        CORE_ASSETS.map((asset) =>
          fetch(asset, { cache: 'reload' }).then((resp) => {
            if (resp && resp.ok) return cache.put(asset, resp);
          })
        )
      ))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) {
    return;
  }

  event.respondWith(
    fetch(req)
      .then((resp) => {
        if (resp && resp.status === 200 && resp.type === 'basic') {
          const clone = resp.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {});
        }
        return resp;
      })
      .catch(async () => {
        const cached = await caches.match(req, { ignoreSearch: true });
        if (cached) return cached;
        if (req.mode === 'navigate') {
          const fallback = await caches.match('./index.html');
          if (fallback) return fallback;
        }
        return new Response('Offline', { status: 503, statusText: 'Offline' });
      })
  );
});
