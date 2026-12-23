const CACHE_NAME = "jam-shell-v2";
const BASE_PATH = "/jam-commerce";
const OFFLINE_URL = `${BASE_PATH}/offline.html`;
const CORE_URLS = [
  OFFLINE_URL,
  `${BASE_PATH}/`,
  `${BASE_PATH}/catalog/`,
  `${BASE_PATH}/catalog-snapshot.json`,
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_URLS).catch(() => Promise.resolve()))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith("jam-shell-") && key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

async function refreshCache(request, cache) {
  try {
    const response = await fetch(request);
    if (response && response.ok) await cache.put(request, response.clone());
    return response;
  } catch {
    return null;
  }
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(BASE_PATH)) return;

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(request);
      const refresh = refreshCache(request, cache);
      if (cached) {
        event.waitUntil(refresh.then(() => undefined));
        return cached;
      }
      return (await refresh) || (await cache.match(OFFLINE_URL)) || Response.error();
    })());
    return;
  }

  if (
    url.pathname.includes("/_next/static/") ||
    url.pathname.endsWith("/catalog-snapshot.json") ||
    /\\.(?:css|js|svg|png|jpe?g|webp|woff2?)$/i.test(url.pathname)
  ) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(request);
      const refresh = refreshCache(request, cache);
      if (cached) {
        event.waitUntil(refresh.then(() => undefined));
        return cached;
      }
      return (await refresh) || Response.error();
    })());
  }
});
