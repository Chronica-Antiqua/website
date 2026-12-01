const RUNTIME_CACHE = 'chronica-runtime-v1';

self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

function isCacheableStatic(url) {
  if (
    url.origin === 'https://fonts.googleapis.com' ||
    url.origin === 'https://fonts.gstatic.com'
  ) {
    return true;
  }
  if (url.origin !== self.location.origin) return false;
  return /\.(js|css|webp|png|jpg|jpeg|svg|woff2?|ico)(\?.*)?$/i.test(
    url.pathname,
  );
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  const isSameOrigin = url.origin === self.location.origin;
  const isFont =
    url.origin === 'https://fonts.googleapis.com' ||
    url.origin === 'https://fonts.gstatic.com';

  if (!isSameOrigin && !isFont) return;

  event.respondWith(
    (async () => {
      try {
        const networkRes = await fetch(req);
        if (networkRes && networkRes.ok && isCacheableStatic(url)) {
          const cache = await caches.open(RUNTIME_CACHE);
          cache.put(req, networkRes.clone()).catch(() => {});
        }
        return networkRes;
      } catch {
        const cached =
          (await caches.match(req, {ignoreSearch: true})) ||
          (req.mode === 'navigate'
            ? await caches.match(url.pathname, {ignoreSearch: true})
            : null);
        if (cached) return cached;
        return new Response('離線狀態：此頁面尚未下載至本機快取。', {
          status: 503,
          statusText: 'Offline',
          headers: {'Content-Type': 'text/plain; charset=utf-8'},
        });
      }
    })(),
  );
});
