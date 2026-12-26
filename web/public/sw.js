/* SHUNNO PWA service worker.
 * Conservative by design:
 * - never intercepts non-GET or cross-origin requests;
 * - never caches API, auth, admin, dashboard, login or register routes;
 * - public navigations are network-first with an offline fallback page;
 * - hashed Next.js assets and icons are cache-first.
 */
const CACHE_VERSION = "v2";
const STATIC_CACHE = `shunno-static-${CACHE_VERSION}`;
const PAGE_CACHE = `shunno-pages-${CACHE_VERSION}`;
const OFFLINE_URL = "/offline.html";
const PRECACHE_URLS = [
  OFFLINE_URL,
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-512.png",
];
const PRIVATE_PATH = /^\/(?:admin|dashboard|login|register|api)(?:\/|$)/;
const PUBLIC_PAGE_CACHE_LIMIT = 24;

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(STATIC_CACHE);
      await Promise.allSettled(
        PRECACHE_URLS.map((url) => cache.add(new Request(url, { cache: "reload" }))),
      );
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const expected = new Set([STATIC_CACHE, PAGE_CACHE]);
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith("shunno-") && !expected.has(key))
          .map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

function isCacheableAsset(url) {
  return (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname === "/apple-touch-icon.png" ||
    url.pathname === "/manifest.webmanifest"
  );
}

async function trimPageCache() {
  const cache = await caches.open(PAGE_CACHE);
  const keys = await cache.keys();
  if (keys.length <= PUBLIC_PAGE_CACHE_LIMIT) {
    return;
  }
  const excess = keys.length - PUBLIC_PAGE_CACHE_LIMIT;
  await Promise.all(keys.slice(0, excess).map((key) => cache.delete(key)));
}

function shouldCacheResponse(response) {
  if (!response || !response.ok || response.type !== "basic" || response.redirected) {
    return false;
  }
  const cacheControl = (response.headers.get("cache-control") ?? "").toLowerCase();
  if (cacheControl.includes("no-store") || cacheControl.includes("private")) {
    return false;
  }
  return true;
}

async function handleNavigation(request) {
  try {
    const response = await fetch(request, { cache: "no-store" });
    if (shouldCacheResponse(response)) {
      const contentType = response.headers.get("content-type") ?? "";
      if (contentType.includes("text/html")) {
        const copy = response.clone();
        const cache = await caches.open(PAGE_CACHE);
        await cache.put(request, copy).then(trimPageCache).catch(() => undefined);
      }
    }
    return response;
  } catch {
    const pageCache = await caches.open(PAGE_CACHE);
    const cachedPage = await pageCache.match(request, { ignoreSearch: false });
    if (cachedPage) {
      return cachedPage;
    }
    const staticCache = await caches.open(STATIC_CACHE);
    const offline = await staticCache.match(OFFLINE_URL);
    if (offline) {
      return offline;
    }
    return new Response(
      "<!doctype html><title>SHUNNO offline</title><p>You are offline. Reconnect to continue.</p>",
      { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } },
    );
  }
}

async function handleAsset(request) {
  const cache = await caches.open(STATIC_CACHE);
  const cached = await cache.match(request);
  if (cached) {
    return cached;
  }
  const response = await fetch(request);
  if (shouldCacheResponse(response)) {
    const copy = response.clone();
    await cache.put(request, copy).catch(() => undefined);
  }
  return response;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") {
    return;
  }
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) {
    return;
  }
  if (PRIVATE_PATH.test(url.pathname)) {
    return;
  }
  if (request.mode === "navigate") {
    event.respondWith(handleNavigation(request));
    return;
  }
  if (isCacheableAsset(url)) {
    event.respondWith(handleAsset(request));
  }
});
