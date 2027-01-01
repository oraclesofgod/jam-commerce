const BASE_PATH = new URL(".", self.location).pathname.replace(/\/$/, "");
const CACHE_NAME = `jam-shell-v11${BASE_PATH.replace(/[^a-z0-9]/gi, "-")}`;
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
    if (response && (response.ok || response.type === "opaque")) await cache.put(request, response.clone());
    return response;
  } catch {
    return null;
  }
}

function isCacheableStaticAsset(url) {
  return url.pathname.includes("/_next/static/") || url.pathname.endsWith("/_next/image")
    || /\.(?:css|js|svg|png|jpe?g|webp|woff2?)$/i.test(url.pathname);
}

function isCacheablePublicImage(request, url) {
  if (request.destination !== "image" || url.protocol !== "https:") return false;
  // Do not persist authenticated or signed/private image requests.
  if (request.headers.has("authorization")) return false;
  const privateQueryKeys = [
    "token", "signature", "x-amz-signature", "x-amz-credential",
    "x-amz-security-token", "googleaccessid", "x-goog-signature", "expires", "policy", "key-pair-id",
  ];
  if ([...url.searchParams.keys()].some((key) => privateQueryKeys.includes(key.toLowerCase()))) return false;

  // Supabase images are cacheable only from JAM's public product bucket.
  if (url.hostname === "fbidnisbrbvgdzsdtkdl.supabase.co") {
    return url.pathname.includes("/storage/v1/object/public/jam-product-media/");
  }

  // Product images can be hosted on third-party CDNs. Cache only ordinary
  // HTTPS image requests; signed URLs and authenticated requests are excluded.
  return url.hostname !== self.location.hostname;
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);

  // Cache public product/campaign imagery across the known external origins.
  // Opaque image responses are supported; private customer images are excluded.
  if (isCacheablePublicImage(request, url)) {
    const imageCachePromise = caches.open(CACHE_NAME);
    const update = imageCachePromise.then((cache) => refreshCachedResponse(request, cache));
    event.waitUntil(update.then(() => undefined));
    event.respondWith(imageCachePromise.then(async (cache) => {
      const cached = await cache.match(request);
      if (cached) return cached;
      return (await update) || Response.error();
    }));
    return;
  }

  if (url.origin !== self.location.origin || !url.pathname.startsWith(`${BASE_PATH}/`)) return;
  const cachePromise = caches.open(CACHE_NAME);

  if (request.mode === "navigate") {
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
