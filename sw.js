// Fait fonctionner l'app sans réseau.
// Avec internet : prend toujours la dernière version en ligne. Sans internet : utilise la copie gardée.
const CACHE = "muscu-v16";
const FICHIERS = ["./", "index.html", "manifest.webmanifest", "nunito.woff2", "icon-180.png", "icon-192.png", "icon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(noms => Promise.all(noms.filter(n => n.startsWith("muscu-") && n !== CACHE).map(n => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const reseau = fetch(e.request, { cache: "no-cache" });
    const valable = reseau.then(r => {
      if (!r.ok) throw new Error("Réponse " + r.status);
      cache.put(e.request, r.clone());
      return r;
    });
    valable.catch(() => {});
    // Réseau trop lent, coupé ou site en panne : on prend la copie, au plus tard après 2,5 s
    const attente = new Promise((_, non) => setTimeout(non, 2500));
    try { return await Promise.race([valable, attente]); }
    catch { return (await cache.match(e.request, { ignoreSearch: true })) || reseau; }
  })());
});
