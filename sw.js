// Offline-Speicher für die Programm-App.
// Die Seite selbst kommt sofort aus dem Handyspeicher und wird im Hintergrund erneuert
// (eine neue Version auf GitHub ist also ab dem übernächsten Öffnen zu sehen).
// Die Programmdaten holt die Seite selbst von Google und merkt sich den letzten Stand.
const VERSION = "kuc-1";
const SCHALE = ["./", "kopf-gast.png", "kopf-intern.png", "icon-192.png", "icon-512.png",
  "icon-maskable-512.png", "apple-touch-icon.png", "manifest-gast.webmanifest", "manifest-intern.webmanifest"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SCHALE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION && k !== "kuc-schrift").map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // eigene Dateien: sofort aus dem Speicher, im Hintergrund erneuern
  if (url.origin === location.origin) {
    const schluessel = req.mode === "navigate" ? "./" : req;     // …/?intern ist dieselbe Seite
    e.respondWith(caches.open(VERSION).then(async c => {
      const alt = await c.match(schluessel, { ignoreSearch: true });
      const neu = fetch(req).then(r => { if (r.ok) c.put(schluessel, r.clone()); return r; }).catch(() => null);
      if (alt) { e.waitUntil(neu); return alt; }
      return (await neu) || new Response("offline", { status: 503 });
    }));
    return;
  }
  // Schrift von Google Fonts: einmal laden, dann aus dem Speicher
  if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
    e.respondWith(caches.open("kuc-schrift").then(async c => {
      const alt = await c.match(req);
      if (alt) return alt;
      const r = await fetch(req);
      if (r.ok || r.type === "opaque") c.put(req, r.clone());
      return r;
    }));
  }
  // alles andere (Programmdaten von Google) geht direkt ins Netz
});
