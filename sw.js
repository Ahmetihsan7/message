const CACHE_NAME = "yanyana-shell-v32";
const APP_SHELL = [
  "./",
  "./index.html",
  "./styles.css",
  "./config.js",
  "./app.js",
  "./manifest.json",
  "./icon.svg",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-v3-192.png",
  "./icon-v3-512.png",
  "./blond-run.png",
  "./blond-call.png",
  "./black-haired-run.png",
  "./black-haired-stand.png",
  "./avatars/forest.jpg",
  "./avatars/lake.jpg",
  "./avatars/dog.jpg",
  "./avatars/cat.jpg",
  "./avatars/sports.jpg",
  "./avatars/classic.jpg"
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(
    APP_SHELL.map((url) => new Request(url, { cache: "reload" }))
  )));
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "ACTIVATE_UPDATE") event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith("yanyana-shell-") && key !== CACHE_NAME)
      .map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  url.search = "";
  url.hash = "";
  const shellUrls = new Set(APP_SHELL.map((path) => new URL(path, self.registration.scope).href));
  if (!shellUrls.has(url.href)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(url.href);
    return cached || new Response("Uygulama dosyası önbellekte bulunamadı.", { status: 503 });
  })());
});

self.addEventListener("push", (event) => {
  event.waitUntil((async () => {
    const scope = new URL(self.registration.scope);
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const visible = windows.some((client) => {
      const url = new URL(client.url);
      return client.visibilityState === "visible"
        && url.origin === scope.origin && url.pathname.startsWith(scope.pathname);
    });
    if (visible) return;
    await self.registration.showNotification("Yanyana", {
      body: "Yeni mesajın var",
      icon: new URL("./icon-v3-192.png", self.registration.scope).href,
      badge: new URL("./icon-192.png", self.registration.scope).href
    });
  })());
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil((async () => {
    const scope = new URL(self.registration.scope);
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const existing = windows.find((client) => {
      const url = new URL(client.url);
      return url.origin === scope.origin && url.pathname.startsWith(scope.pathname);
    });
    if (existing) await existing.focus();
    else await self.clients.openWindow(scope.href);
  })());
});
