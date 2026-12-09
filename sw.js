/* CutReceipt service worker: works offline after the first visit (app files + OCR data are cached). */
const V = 'cutreceipt-v2.0.0';
const CORE = ['./', 'index.html', 'core.js', 'dict.js', 'i18n.js', 'app.js', 'manifest.webmanifest', 'icon.svg', 'vendor/qrcode.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  const big = u.pathname.includes('/vendor/');
  // vendor files (OCR engine, language data) never change for a version: cache first; app files: network first, cache fallback
  e.respondWith(big
    ? caches.match(e.request).then(r => r || fetch(e.request).then(res => { const cp = res.clone(); caches.open(V).then(c => c.put(e.request, cp)); return res; }))
    : fetch(e.request).then(res => { if (u.origin === location.origin) { const cp = res.clone(); caches.open(V).then(c => c.put(e.request, cp)); } return res; }).catch(() => caches.match(e.request)));
});
