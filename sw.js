// Fait fonctionner l'app sans réseau.
// Avec internet : prend toujours la dernière version en ligne. Sans internet : utilise la copie gardée.
const CACHE = "muscu-v10";
const FICHIERS = ["./", "index.html", "manifest.webmanifest", "barlow-condensed-700.woff2", "icon-180.png", "icon-192.png", "icon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS)).then(() => self.skipWaiting()));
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
    const reseau = fetch(e.request, { cache: "no-cache" }).then(r => {
      if (r.ok) cache.put(e.request, r.clone());
      return r;
    });
    reseau.catch(() => {});
    // Réseau trop lent (salle en sous-sol) : au bout de 2,5 s on prend la copie
    const attente = new Promise((_, non) => setTimeout(non, 2500));
    try { return await Promise.race([reseau, attente]); }
    catch { return (await cache.match(e.request, { ignoreSearch: true })) || reseau; }
  })());
});
