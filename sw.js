const CACHE_NAME = "yanyana-shell-v41";
const SHARE_CACHE = "yanyana-shared-content-v1";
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
  "./icon-v4-192.png",
  "./icon-v4-512.png",
  "./icon-v5-192.png",
  "./icon-v5-512.png",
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
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  const shareUrl = new URL("./share-target", self.registration.scope);
  if (event.request.method === "POST" && url.pathname === shareUrl.pathname) {
    event.respondWith(receiveSharedContent(event.request));
    return;
  }
  if (event.request.method !== "GET") return;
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

async function receiveSharedContent(request) {
  const destination = new URL("./", self.registration.scope);
  try {
    const form = await request.formData();
    const files = form.getAll("files").filter((item) => typeof item !== "string" && item.size > 0);
    const text = ["title", "text", "url"].map((key) => {
      const value = form.get(key);
      return typeof value === "string" ? value.trim() : "";
    });
    const types = ["image/jpeg", "image/png", "image/webp", "image/gif", "video/mp4", "video/webm", "video/3gpp"];
    let error = "";
    if (files.length > 1) error = "multiple";
    else if (files.some((file) => !types.includes(file.type.toLowerCase()))) error = "type";
    else if (files.some((file) => file.size > (file.type.toLowerCase().startsWith("video/") ? 50 : 10) * 1024 * 1024)) error = "size";
    else if (text.some((value) => value.length > 4000)) error = "text";
    else if (!files.length && !text.some(Boolean)) error = "empty";
    if (error) {
      destination.searchParams.set("share_error", error);
    } else {
      const cache = await caches.open(SHARE_CACHE);
      for (const key of await cache.keys()) {
        const cached = await cache.match(key);
        if (cached && Number(cached.headers.get("X-Yanyana-Expires")) < Date.now()) await cache.delete(key);
      }
      const id = crypto.randomUUID();
      const key = new URL(`./__incoming_share__/${id}`, self.registration.scope);
      const clean = new FormData();
      ["title", "text", "url"].forEach((name, index) => clean.append(name, text[index]));
      if (files.length) clean.append("files", files[0]);
      const response = new Response(clean, { headers: { "X-Yanyana-Expires": String(Date.now() + 86400000) } });
      await cache.put(key.href, response);
      destination.searchParams.set("share", id);
    }
  } catch (error) {
    console.error("Shared content could not be stored:", error);
    destination.searchParams.set("share_error", "storage");
  }
  return Response.redirect(destination.href, 303);
}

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
      icon: new URL("./icon-v5-192.png", self.registration.scope).href,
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
