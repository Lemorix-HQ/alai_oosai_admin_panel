/**
 * Service worker for the installable panel.
 *
 * Deliberately caches NO application data. Every page is rendered per user
 * from an httpOnly session cookie, often on a shared parish computer, so a
 * cached page could show one person's census to the next. The only thing kept
 * is a static offline page, returned when a navigation fails for lack of a
 * network. Everything else — server actions, RSC payloads, assets — goes to
 * the network untouched.
 *
 * Bump CACHE when offline.html or the icons change.
 */
const CACHE = "alai-oosai-shell-v1";
const OFFLINE_URL = "/offline.html";
const PRECACHE = [OFFLINE_URL, "/icons/icon-192.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || request.mode !== "navigate") return;

  event.respondWith(
    fetch(request).catch(() =>
      caches.match(OFFLINE_URL).then((cached) => cached || Response.error()),
    ),
  );
});
