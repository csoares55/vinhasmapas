// Service worker das Vinhas. Para publicar uma versão nova da app, mude o número em CACHE.
const CACHE = "vinhas-v10";
const SHELL = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "apple-touch-icon.png", "favicon-48.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET") return;
  const u = new URL(r.url);
  const guardar = res => { if (res && (res.ok || res.type === "opaque")) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); } return res; };

  if (u.origin === location.origin) {
    // Ficheiros da própria app: rede primeiro (apanha sempre a versão nova), cache como reserva sem ligação.
    e.respondWith(fetch(r).then(guardar).catch(() => caches.match(r).then(m => m || caches.match("index.html"))));
  } else if (u.hostname === "cdn.jsdelivr.net") {
    // Biblioteca do Supabase: cache primeiro.
    e.respondWith(caches.match(r).then(m => m || fetch(r).then(guardar)));
  }
  // Tudo o resto (os dados do Supabase) vai sempre direto à rede, nunca fica em cache.
});
