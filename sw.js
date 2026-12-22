// Wadner Labs service worker: keeps the app itself available offline. It never stores your data (that lives in IndexedDB).
const V = 'wadnet-v23';
const SHELL = ['./', './index.html', './app.js', './tasks.js', './connect.js', './jobs.js', './help.js', './theme.js', './i18n.js', './lock.js', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // AI calls go straight to the provider
  if (e.request.mode === 'navigate') { // newest app first, cached copy when offline
    e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(V).then(c => c.put('./', copy)); return r; }).catch(() => caches.match('./')));
    return;
  }
  // newest copy first, so an update shows up the next time you open Wadner Labs; the cached copy when offline
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok && !u.search) { const copy = r.clone(); caches.open(V).then(c => c.put(e.request, copy)); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true })));
});
