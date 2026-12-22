// =========================================================
// PLAY & DISCOVER — Offline-First PWA Service Worker
// Caches core shell, offline CSS, JS modules, and curriculum data.
// External YouTube/font requests use network-first with graceful fallback.
// =========================================================
const CACHE_NAME = 'play-discover-v5.0.1';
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
      .then((cache) => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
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
  // Skip cross-origin embeds (YouTube, TikTok, Drive, etc.)
  if (url.origin !== self.location.origin) {
    return;
  }

  // Cache-first for static app shell & data, updating cache in background
  event.respondWith(
    caches.match(req).then((cached) => {
      const networkFetch = fetch(req).then((resp) => {
        if (resp && resp.status === 200 && resp.type === 'basic') {
          const clone = resp.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {});
        }
        return resp;
      }).catch(() => cached);

      return cached || networkFetch;
    })
  );
});
