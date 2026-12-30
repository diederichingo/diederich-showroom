// v0.8.4 minimal service worker: lets Android offer "Install". Network first, no offline cache of the 3D assets.
const V = 'ap-0.9.14-1';   // bump to drop anything an older worker cached (e.g. the removed temporary song)
self.addEventListener('install', (e) => { self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const r = e.request;
  // leave audio/video (range requests), cross-origin and non-GET alone so voice playback is untouched
  if (r.method !== 'GET' || r.headers.has('range') || r.destination === 'audio' || r.destination === 'video' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).catch(() => caches.match(e.request)));
});
