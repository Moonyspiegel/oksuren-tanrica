/* Öksüren Tanrıça: çevrimdışı çalışma için service worker */
const SURUM = 'oksuren-1a1aa62750';
const CEKIRDEK = [
  './',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './maskable-192.png',
  './maskable-512.png',
  './apple-touch-icon.png'
];
const FONT_CSS = [
  'https://fonts.googleapis.com/css2?family=Cinzel:wght@400;600&family=Lancelot&family=Marcellus&display=swap',
  'https://fonts.googleapis.com/css2?family=Gilda+Display&text=0123456789%2F%2B%25%E2%88%92%C3%97&display=swap'
];
const FONT_HOST = ['fonts.googleapis.com', 'fonts.gstatic.com'];

async function fontlariSakla(cache) {
  for (const url of FONT_CSS) {
    try {
      const r = await fetch(url);
      if (!r.ok) continue;
      await cache.put(url, r.clone());
      const css = await r.text();
      const dosyalar = [...css.matchAll(/url\((https:[^)]+)\)/g)].map(m => m[1]);
      await Promise.all(dosyalar.map(u =>
        fetch(u).then(f => f.ok && cache.put(u, f)).catch(() => {})
      ));
    } catch (e) { /* internet yoksa fontlar sonra saklanır */ }
  }
}

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const cache = await caches.open(SURUM);
    /* cache:'reload' so a new version never precaches the browser's stale copy of the page */
    await cache.addAll(CEKIRDEK.map(u => new Request(u, { cache: 'reload' })));
    await fontlariSakla(cache);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const ad of await caches.keys()) {
      if (ad !== SURUM) await caches.delete(ad);
    }
    await self.clients.claim();
  })());
});

/* Sayfa: önce internetten dene (yeni sürüm gelsin), 5 sn'de cevap yoksa ya da çevrimdışıysa kayıtlı kopyayı aç */
async function sayfa(istek) {
  const cache = await caches.open(SURUM);
  /* no-cache: always ask GitHub whether the page changed (a cheap 304 when it hasn't) */
  const ag = fetch(new Request(istek.url, { cache: 'no-cache', credentials: 'same-origin' })).then(r => {
    if (r.ok) cache.put('./', r.clone());
    return r;
  });
  const zaman = new Promise(res => setTimeout(() => res(null), 5000));
  try {
    const r = await Promise.race([ag, zaman]);
    if (r) return r;
  } catch (e) { /* çevrimdışı */ }
  const kayitli = await cache.match('./');
  return kayitli || ag;
}

/* Fontlar ve simgeler: önce kayıtlı kopya, yoksa internetten alıp sakla */
async function onceKayit(istek) {
  const cache = await caches.open(SURUM);
  const kayitli = await cache.match(istek, { ignoreVary: true, ignoreSearch: false });
  if (kayitli) return kayitli;
  const r = await fetch(istek);
  if (r.ok || r.type === 'opaque') cache.put(istek, r.clone());
  return r;
}

self.addEventListener('fetch', e => {
  const istek = e.request;
  if (istek.method !== 'GET') return;
  const url = new URL(istek.url);
  if (istek.mode === 'navigate') {
    e.respondWith(sayfa(istek));
  } else if (url.origin === location.origin || FONT_HOST.includes(url.hostname)) {
    e.respondWith(onceKayit(istek));
  }
});
