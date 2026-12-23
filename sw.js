// Wadner Labs service worker: opens the app with no internet. It never stores your data (that lives in IndexedDB).
// The saved copy is always used first, so a weak or missing signal can't hold the app up, and every file comes from the
// same version. A new version is downloaded whole in the background; the app then offers it. Change V with every release.
const V = 'wadnet-v31';
const SHELL = ['./', './index.html', './app.js', './tasks.js', './connect.js', './jobs.js', './help.js', './legal.js', './feed.js', './talk.js', './space.js', './team.js', './fonts/inter.woff2', './center.js', './theme.js', './i18n.js', './lock.js', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // AI calls go straight to the provider
  if (u.searchParams.has('check')) return; // the update check must see the newest file
  const key = e.request.mode === 'navigate' ? './' : e.request;
  e.respondWith(caches.open(V).then(c => c.match(key, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
