const CACHE = 'godutch-v2';

// The app can live at the domain root or under a subpath (GitHub Pages).
const scope = self.registration.scope;
const SHELL = ['', 'index.html', 'manifest.webmanifest', 'icon.svg'].map(
  (path) => new URL(path, scope).href,
);

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(SHELL))
      .catch(() => undefined)
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  if (new URL(request.url).origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    const fallback = new URL('index.html', scope).href;
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(fallback, copy));
          return response;
        })
        .catch(() =>
          caches
            .match(fallback)
            .then((hit) => hit || caches.match(scope))
            .then((hit) => hit || new Response('Offline', { status: 503 })),
        ),
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((hit) => {
      if (hit) return hit;
      return fetch(request).then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      });
    }),
  );
});
