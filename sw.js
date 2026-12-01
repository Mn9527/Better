const appScope = new URL(self.registration.scope);
const entryUrl = new URL('index.html', appScope).href;
const cacheName = 'beitong-values-offline:' + appScope.pathname;

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.add(new Request(entryUrl, { cache: 'reload' }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil(self.clients.claim());
});

async function loadQuiz(request) {
  let response;
  try {
    response = await fetch(request, { cache: 'no-cache' });
  } catch (error) {
    const saved = await caches.match(entryUrl, { cacheName });
    if (saved) return saved;
    throw error;
  }
  if (response.status >= 500) {
    return (await caches.match(entryUrl, { cacheName })) || response;
  }
  if (response.ok && !response.redirected && response.headers.get('Content-Type')?.includes('text/html')) {
    try {
      const cache = await caches.open(cacheName);
      await cache.put(entryUrl, response.clone());
    } catch {
      // A full cache must not prevent an online visit.
    }
  }
  return response;
}

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET' || request.mode !== 'navigate') return;
  const url = new URL(request.url);
  if (url.origin === appScope.origin && (url.pathname === appScope.pathname || url.pathname === new URL(entryUrl).pathname)) {
    event.respondWith(loadQuiz(request));
  }
});
