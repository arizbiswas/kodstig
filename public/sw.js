// Kodstigs service worker: gör appen installerbar och låter den starta offline.
// - Sidan (HTML) och config.js hämtas alltid från nätet först, så uppdateringar
//   syns direkt. Den sparade kopian används bara när nätet saknas.
// - Byggda filer i assets/ har unika namn och sparas när de används.
// - Milos AI-modell och WebLLM-filerna sparas aldrig här (de hanteras av WebLLM
//   själv), och inget från andra domäner (Supabase, modellservrar) sparas.
const CACHE = 'kodstig-v1';
const SKIP = /\/assets\/(lib|milo-worker|webllm-engine)-[^/]+\.js$|\.wasm$/;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['./', 'config.js', 'manifest.webmanifest', 'icons/icon-192.png'])).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // SQLite (sql-wasm) sparas, så att SQL-spåret fungerar offline. Milos filer gör det inte.
  if (url.origin !== self.location.origin || (SKIP.test(url.pathname) && !/\/assets\/sql-wasm-[^/]+\.wasm$/.test(url.pathname))) return;

  const networkFirst = req.mode === 'navigate' || url.pathname.endsWith('/config.js');
  if (networkFirst) {
    // Bara appens egen sida sparas som './'. Statiska sidor (begrepp, om) sparas
    // under sin egen adress, så att de aldrig ersätter appen offline.
    const root = new URL('./', self.location).pathname;
    const isApp = req.mode === 'navigate' && (url.pathname === root || url.pathname === `${root}index.html`);
    const key = isApp ? './' : req;
    e.respondWith((async () => {
      try {
        const res = await fetch(req);
        if (res.ok) (await caches.open(CACHE)).put(key, res.clone());
        return res;
      } catch {
        return (await caches.match(key)) || Response.error();
      }
    })());
    return;
  }

  if (url.pathname.includes('/assets/') || url.pathname.includes('/icons/') || url.pathname.includes('/companions/')) {
    e.respondWith((async () => {
      const hit = await caches.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok) (await caches.open(CACHE)).put(req, res.clone());
      return res;
    })());
  }
});
