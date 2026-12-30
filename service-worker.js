const CACHE_PREFIX = "les-mots-qui-guerissent-citations-";
const CACHE_NAME = `${CACHE_PREFIX}v1-20261230`;
const APP_BASE = new URL("./", self.location.href);
const INDEX_URL = new URL("index.html", APP_BASE);
const CORE_URLS = [
  APP_BASE.href,
  INDEX_URL.href,
  new URL("manifest.webmanifest", APP_BASE).href,
  new URL("icons/icon-180.png", APP_BASE).href,
  new URL("icons/icon-192.png", APP_BASE).href,
  new URL("icons/icon-512.png", APP_BASE).href,
];

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(CORE_URLS);
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names
      .filter((name) => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME)
      .map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const requestUrl = new URL(request.url);
  if (requestUrl.origin !== self.location.origin || !requestUrl.pathname.startsWith(APP_BASE.pathname)) return;

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      try {
        const response = await fetch(request);
        if (response.ok) await cache.put(request, response.clone());
        return response;
      } catch {
        return (await cache.match(request, { ignoreSearch: true }))
          || (await cache.match(APP_BASE.href))
          || (await cache.match(INDEX_URL.href))
          || new Response("Tu es hors ligne. Reconnecte-toi à Internet pour actualiser cette page.", {
            status: 503,
            headers: { "Content-Type": "text/plain; charset=utf-8" },
          });
      }
    })());
    return;
  }

  const cacheable = ["style", "script", "image", "font"].includes(request.destination)
    || requestUrl.pathname.endsWith(".webmanifest");
  if (!cacheable) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    try {
      const response = await fetch(request);
      if (response.ok && response.type === "basic") await cache.put(request, response.clone());
      return response;
    } catch {
      return (await cache.match(request, { ignoreSearch: true })) || Response.error();
    }
  })());
});
