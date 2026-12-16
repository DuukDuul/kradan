const scope = new URL(self.registration.scope);
const cachePrefix = `kradan-shell:${scope.pathname}:`;
const cacheName = `${cachePrefix}1`;
const appPage = new URL('kradan.html', scope).href;
const appFiles = new Set(['kradan.html', 'kradan.webmanifest', 'kradan-192.png', 'kradan-512.png', 'kradan-cloud.js']
  .map(path => new URL(path, scope).href));

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll([...appFiles])));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(names => Promise.all(names
    .filter(name => name.startsWith(cachePrefix) && name !== cacheName)
    .map(name => caches.delete(name)))));
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  url.search = '';
  const atEntry = event.request.mode === 'navigate' && url.href === scope.href;
  if (!appFiles.has(url.href) && !atEntry) return;
  const cacheKey = atEntry ? appPage : url.href;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    try {
      const response = await fetch(event.request);
      if (!response.ok && response.status >= 500) return await cache.match(cacheKey) || response;
      if (response.ok && !atEntry) {
        await cache.put(cacheKey, response.clone()).catch(() => {});
      }
      return response;
    } catch (error) {
      const cached = await cache.match(cacheKey);
      if (cached) return cached;
      throw error;
    }
  })());
});
