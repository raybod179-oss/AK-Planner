const CACHE = 'ak-planner-v6';
const SHELL = [
  '/', '/index.html', '/manifest.webmanifest',
  '/css/style.css', '/js/jalali.js', '/js/app.js',
  '/fonts/Peyda-Regular.ttf', '/fonts/FiraCode.ttf', '/fonts/fa-solid-900.woff2',
  '/assets/icons/icon-192.png', '/assets/icons/favicon-32.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// network first so deployments show up immediately; cache is the offline fallback
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;

  event.respondWith(
    fetch(request)
      .then((response) => {
        const copy = response.clone();
        caches.open(CACHE).then((cache) => cache.put(request, copy));
        return response;
      })
      .catch(() => caches.match(request).then((hit) => hit || caches.match('/index.html')))
  );
});
