/* MAPLE_CVD Service Worker v3.0.0 */
const CACHE = 'MAPLE_CVD_V3';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/app.css',
  './css/components.css',
  './js/store.js',
  './js/ui.js',
  './js/charts.js',
  './js/app.js',
  './assets/icon.svg',
  './assets/icons/icon-design-a.svg',
  './assets/icons/icon-design-b.svg',
  './assets/icons/icon-design-c.svg',
  './assets/icons/icon-design-d.svg',
  './assets/icons/icon-design-e.svg'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request).then(cached => {
      const fetchPromise = fetch(e.request).then(networkRes => {
        if (networkRes && networkRes.status === 200 && networkRes.type === 'basic') {
          const clone = networkRes.clone();
          caches.open(CACHE).then(c => c.put(e.request, clone));
        }
        return networkRes;
      }).catch(() => cached);
      return cached || fetchPromise;
    })
  );
});
