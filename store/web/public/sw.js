const CACHE = "chopi-shell-v3";
const SHELL = [
  "/",
  "/manifest.json",
  "/offline.html",
  "/branding/logo.svg",
  "/branding/chopi-mascot.svg",
  "/icon.svg",
];
const SAFE_PATHS = new Set(SHELL);

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key))),
    ),
  );
  self.clients.claim();
});

self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  const isSafeStaticAsset =
    SAFE_PATHS.has(url.pathname) ||
    (url.pathname.startsWith("/_next/static/") &&
      ["script", "style", "font"].includes(request.destination));

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => {
        if (url.pathname === "/") {
          const home = await caches.match("/");
          if (home) return home;
        }
        return (await caches.match("/offline.html"));
      }),
    );
    return;
  }

  if (!isSafeStaticAsset) return;
  event.respondWith(
    fetch(request)
      .then(response => {
        if (response.ok) {
          const copy = response.clone();
          void caches.open(CACHE).then(cache => cache.put(request, copy));
        }
        return response;
      })
      .catch(async () => (await caches.match(request)) || Response.error()),
  );
});
