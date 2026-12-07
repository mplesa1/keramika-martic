// Omogućuje da alat za ponude radi i bez interneta.
// Stranica /ponuda/ ide prvo s mreže (da stignu izmjene), a ako mreže nema
// ili je prespora, uzima se spremljena kopija. Ostale datoteke (skripte,
// fontovi, logo) uzimaju se iz spremnika, a s mreže samo ako ih tamo nema.
// Kad se promijene fontovi, logo ili manifest, povećaj broj verzije.
const CACHE = 'ponude-v1';
const OSNOVNO = [
  '/ponuda/',
  '/ponuda/manifest.webmanifest',
  '/ponuda/Figtree-Regular.ttf',
  '/ponuda/Figtree-Bold.ttf',
  '/ponuda/Barlow-Bold.ttf',
  '/ponuda/logo.png',
  '/logo.svg',
  '/favicon.ico',
  '/favicon-512.png',
  '/apple-touch-icon.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(OSNOVNO)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Stranica javlja koje je datoteke učitala (skripte, fontovi, PDF modul) da se spreme.
self.addEventListener('message', (e) => {
  const urls = (e.data && e.data.spremi) || [];
  e.waitUntil(
    caches.open(CACHE).then(async (c) => {
      for (const u of urls) {
        const url = new URL(u, self.location.origin);
        if (url.origin !== self.location.origin) continue;
        if (await c.match(url.pathname)) continue;
        try {
          const r = await fetch(url.pathname);
          if (r.ok) await c.put(url.pathname, r);
        } catch {}
      }
    }),
  );
});

const sTimeoutom = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    e.respondWith(
      sTimeoutom(fetch(req), 4000)
        .then((r) => {
          if (r.ok) caches.open(CACHE).then((c) => c.put('/ponuda/', r.clone()));
          return r;
        })
        .catch(() => caches.match('/ponuda/')),
    );
    return;
  }

  e.respondWith(
    caches.match(url.pathname).then(
      (hit) =>
        hit ||
        fetch(req).then((r) => {
          if (r.ok) {
            const kopija = r.clone();
            caches.open(CACHE).then((c) => c.put(url.pathname, kopija));
          }
          return r;
        }),
    ),
  );
});
