const CACHE_NAME = 'gambit-shell-v2';
const BASE_URL = new URL('./', self.registration.scope).href;
const APP_SHELL = [
  BASE_URL,
  new URL('manifest.webmanifest', BASE_URL).href,
  new URL('icon-192.png', BASE_URL).href,
  new URL('icon-512.png', BASE_URL).href,
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

async function networkFirst(request, fallback = request) {
  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(CACHE_NAME);
      await cache.put(fallback, response.clone());
    }
    return response;
  } catch {
    return (await caches.match(fallback)) || Response.error();
  }
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request, BASE_URL));
    return;
  }
  event.respondWith(networkFirst(request));
});
