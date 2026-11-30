/* Offline-Cache für das Mockup. Version erhöhen, wenn Dateien geändert werden. */
const CACHE = "podflow-v1";
const FILES = ["./", "index.html", "tokens.css", "styles.css", "config.js", "app.js", "manifest.webmanifest", "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png"];
self.addEventListener("install", (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
// Netzwerk zuerst (Änderungen sofort sichtbar), Cache als Fallback offline
self.addEventListener("fetch", (e) => e.respondWith(fetch(e.request).then((r) => { const cp = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, cp)); return r; }).catch(() => caches.match(e.request))));
