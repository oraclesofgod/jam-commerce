const BASE_PATH = new URL(".", self.location).pathname.replace(/\/$/, "");
const CACHE_NAME = `jam-shell-v9${BASE_PATH.replace(/[^a-z0-9]/gi, "-")}`;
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

async function refreshCachedResponse(request, cache) {
  try {
    const response = await fetch(request, { cache: "no-store" });
    if (response && response.ok) await cache.put(request, response.clone());
    return response;
  } catch {
    return null;
  }
}

function isCacheableStaticAsset(url) {
  return url.pathname.includes("/_next/static/") || url.pathname.endsWith("/_next/image")
    || /\.(?:css|js|svg|png|jpe?g|webp|woff2?)$/i.test(url.pathname);
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(`${BASE_PATH}/`)) return;

  const cachePromise = caches.open(CACHE_NAME);

  if (request.mode === "navigate") {
    // Cached pages render immediately; a fresh copy replaces them in the
    // background. Slow mobile networks never hold the app shell hostage.
    const update = cachePromise.then((cache) => refreshCachedResponse(request, cache));
    event.waitUntil(update.then(() => undefined));
    event.respondWith(cachePromise.then(async (cache) => {
      const cached = await cache.match(request);
      if (cached) return cached;
      const fresh = await update;
      return fresh || (await cache.match(OFFLINE_URL)) || Response.error();
    }));
    return;
  }

  if (url.pathname.endsWith("/catalog-snapshot.json") || isCacheableStaticAsset(url)) {
    // Serve static app assets from cache immediately and revalidate quietly.
    // A newly deployed service worker uses a new cache version, so old assets
    // are discarded when the new worker activates.
    const update = cachePromise.then((cache) => refreshCachedResponse(request, cache));
    event.waitUntil(update.then(() => undefined));
    event.respondWith(cachePromise.then(async (cache) => {
      const cached = await cache.match(request);
      if (cached) return cached;
      const fresh = await update;
      return fresh || Response.error();
    }));
  }
});
