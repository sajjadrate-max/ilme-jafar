// App shell cache for the main Ilm-e-Jafr site, so the app (and its
// offline-capable pages — Adad, Nujoom, Houses, Asar, etc.) still opens
// without internet. AI-backed features (/api/*) always go to the network;
// they show "No internet" in the page itself when offline, handled in
// index.html, not here.
const CACHE = 'ilmejafar-shell-v1';
const SHELL = ['/', '/manifest.json', '/favicon.svg', '/favicon-32.png', '/favicon-512.png', '/apple-touch-icon.png', '/icon-192.png', '/icon-512.png', '/icon-512-maskable.png'];
// Other apps in this repo (their own folder, own manifest/sw) — never cache these here.
const SKIP_PREFIXES = ['/api/', '/herbal/', '/video/', '/mareez-khata/'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('ilmejafar-shell-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request, u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== location.origin) return;
  if (SKIP_PREFIXES.some(p => u.pathname.startsWith(p))) return;
  // Pages: network first so updates show up; fall back to the cached shell offline.
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(r => {
      if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put('/', copy)); }
      return r;
    }).catch(() => caches.match('/')));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req)));
});
