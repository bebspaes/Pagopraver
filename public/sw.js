// Service worker do Pago Pra Ver:
// - guarda o app no aparelho para abrir rápido e funcionar sem internet;
// - recebe as notificações (push) e mostra os avisos.
const CACHE = "ppv-v24";
const FILES = ["./", "./index.html", "./manifest.webmanifest", "./icons/icon.svg", "./icons/icon-192.png", "./icons/icon-512.png", "./icons/icon-180.png", "./icons/icon-maskable-512.png", "./icons/favicon-32.png", "./privacidade.html"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

// Rede primeiro (pega a versão nova); sem internet, usa a cópia guardada. A API nunca é guardada.
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.origin === location.origin && url.pathname.startsWith("/api/")) return;
  e.respondWith(
    fetch(e.request).then(r => {
      if (r.ok && url.origin === location.origin) {
        const copy = r.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy));
      }
      return r;
    }).catch(() => caches.match(e.request).then(m => m || caches.match("./index.html")))
  );
});

// Notificações: o aviso chega vazio; o aparelho busca as mensagens no servidor.
self.addEventListener("push", e => {
  e.waitUntil((async () => {
    let items = [];
    try {
      const sub = await self.registration.pushManager.getSubscription();
      if (sub) {
        const r = await fetch("/api/inbox?endpoint=" + encodeURIComponent(sub.endpoint), { cache: "no-store" });
        if (r.ok) items = (await r.json()).items || [];
      }
    } catch (err) {}
    if (!items.length) items = [{ title: "Pago Pra Ver", body: "Tem novidade nos seus shows. Toque para ver.", url: "/#inicio" }];
    for (const [i, it] of items.slice(0, 5).entries()) {
      await self.registration.showNotification(it.title, {
        body: it.body, icon: "/icons/icon-192.png", badge: "/icons/favicon-32.png",
        tag: "ppv-" + Date.now() + "-" + i, data: { url: it.url || "/" }
      });
    }
    if (items.length > 5) {
      await self.registration.showNotification("Pago Pra Ver", { body: `E mais ${items.length - 5} avisos. Toque para ver.`, icon: "/icons/icon-192.png", tag: "ppv-mais", data: { url: "/#inicio" } });
    }
  })());
});

self.addEventListener("notificationclick", e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || "/";
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of all) { if ("focus" in c) { await c.navigate(url).catch(() => {}); return c.focus(); } }
    return self.clients.openWindow(url);
  })());
});
