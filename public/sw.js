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
const CACHE = "alai-oosai-shell-v2";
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

/**
 * Staff alerts (Web Push). Shows a system notification when no panel window is
 * visible — a visible one already shows a toast. `tag` is the alert's id, so
 * the same alert arriving by push and by the page collapses into one.
 */
self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = {};
  }
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      if (windows.some((w) => w.visibilityState === "visible")) return;
      await self.registration.showNotification(data.title || "Alai Oosai", {
        body: data.message || "",
        tag: data.id,
        icon: "/icons/icon-192.png",
        data: { link: data.link || "/" },
      });
    })(),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const link = (event.notification.data && event.notification.data.link) || "/";
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const w of windows) {
        await w.focus();
        if ("navigate" in w) await w.navigate(link);
        return;
      }
      await self.clients.openWindow(link);
    })(),
  );
});
