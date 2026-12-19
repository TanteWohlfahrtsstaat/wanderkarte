// Service Worker: hält die App selbst offline verfügbar und merkt sich
// zuletzt angesehene Kartenkacheln. Echte Offline-Regionen folgen in Meilenstein 6.
const VERSION = 'v16';
const APP_CACHE = 'app-' + VERSION;
const TILE_CACHE = 'tiles-v1';
const TILE_LIMIT = 3000;

const APP_FILES = [
  './',
  'index.html',
  'style.css',
  'app.js',
  'manifest.webmanifest',
  'vendor/maplibre-gl.js',
  'vendor/maplibre-gl.css',
  'vendor/pmtiles.js',
  'wanderstil.js',
  'etappen.js',
  'data/touren/av1.geojson',
  'icons/icon.svg',
  'icons/icon-180.png',
  'icons/icon-192.png',
  'icons/icon-512.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(APP_CACHE).then((c) => c.addAll(APP_FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys.filter((k) => k.startsWith('app-') && k !== APP_CACHE).map((k) => caches.delete(k))
    )).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;

  // Kartendateien werden stückweise gelesen (Range-Requests); die speichert später der Regionen-Download.
  if (url.pathname.endsWith('.pmtiles')) return;

  // Eigene Dateien: zuerst Netz (damit Updates sofort ankommen), sonst Cache.
  if (url.origin === location.origin) {
    e.respondWith(
      fetch(e.request, { cache: 'no-cache' }).then((res) => {
        const copy = res.clone();
        caches.open(APP_CACHE).then((c) => c.put(e.request, copy));
        return res;
      }).catch(() => caches.match(e.request, { ignoreSearch: true }))
    );
    return;
  }

  // Kartenkacheln: zuerst Cache, sonst Netz, und dann merken.
  if (/\.(png|jpg|webp|pbf|mvt)$/.test(url.pathname)) {
    e.respondWith(
      caches.open(TILE_CACHE).then(async (cache) => {
        const hit = await cache.match(e.request);
        if (hit) return hit;
        const res = await fetch(e.request);
        if (res.ok) {
          cache.put(e.request, res.clone());
          trim(cache);
        }
        return res;
      })
    );
  }
});

let trimming = false;
async function trim(cache) {
  if (trimming) return;
  trimming = true;
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - TILE_LIMIT; i++) await cache.delete(keys[i]);
  trimming = false;
}
