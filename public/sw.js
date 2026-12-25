const BASE_PATH = new URL(".", self.location).pathname.replace(/\/$/, "");
const CACHE_NAME = `jam-shell-v6${BASE_PATH.replace(/[^a-z0-9]/gi, "-")}`;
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

async function updateCachedResponse(request, cache) {
  try {
    const response = await fetch(request, { cache: "no-store" });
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
  if (url.origin !== self.location.origin || !url.pathname.startsWith(`${BASE_PATH}/`)) return;

  if (request.mode === "navigate") {
    const cachePromise = caches.open(CACHE_NAME);
    const networkPromise = cachePromise.then((cache) => updateCachedResponse(request, cache));
    event.waitUntil(networkPromise.then(() => undefined));
    event.respondWith(networkPromise.then(async (response) => {
      if (response) return response;
      const cache = await cachePromise;
      return (await cache.match(request)) || (await cache.match(OFFLINE_URL)) || Response.error();
    }));
    return;
  }

  if (url.pathname.endsWith("/catalog-snapshot.json")) {
    const cachePromise = caches.open(CACHE_NAME);
    const networkPromise = cachePromise.then((cache) => updateCachedResponse(request, cache));
    event.waitUntil(networkPromise.then(() => undefined));
    event.respondWith(networkPromise.then(async (response) => {
      if (response) return response;
      return (await (await cachePromise).match(request)) || Response.error();
    }));
    return;
  }

  if (url.pathname.includes("/_next/static/") || /\\.(?:css|js|svg|png|jpe?g|webp|woff2?)$/i.test(url.pathname)) {
    // Prefer current deployed assets; use cached files only when offline.
    // The v6 cache invalidates older iOS service-worker asset caches.
    const cachePromise = caches.open(CACHE_NAME);
    const networkPromise = cachePromise.then((cache) => updateCachedResponse(request, cache));
    event.waitUntil(networkPromise.then(() => undefined));
    event.respondWith(networkPromise.then(async (response) => {
      if (response) return response;
      return (await (await cachePromise).match(request)) || Response.error();
    }));
  }
});
