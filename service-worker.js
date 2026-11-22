// App shell cache for the main Ilm-e-Jafr site, so the app (and its
// offline-capable pages — Adad, Nujoom, Houses, Asar, etc.) still opens
// without internet, with its fonts and map library. AI-backed features
// (/api/*) always go to the network;
// they show "No internet" in the page itself when offline, handled in
// index.html, not here.
const CACHE = 'ilmejafar-shell-v2';
const SHELL = ['/', '/manifest.json', '/favicon.svg', '/favicon-32.png', '/favicon-512.png', '/apple-touch-icon.png', '/icon-192.png', '/icon-512.png', '/icon-512-maskable.png'];
// Third-party files the page needs to look and work right offline (fonts,
// the Leaflet map library). Cached on first use; pre-fetched on install
// without blocking it if they can't be reached.
const EXTERNAL_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com', 'unpkg.com'];
const EXTERNAL_PRECACHE = [
  'https://fonts.googleapis.com/css2?family=Noto+Nastaliq+Urdu:wght@400;600;700&family=Amiri:wght@400;700&display=swap',
  'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css',
  'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'
];
// Other apps in this repo (their own folder, own manifest/sw) — never cache these here.
const SKIP_PREFIXES = ['/api/', '/herbal/', '/video/', '/mareez-khata/'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => {
    EXTERNAL_PRECACHE.forEach(u => fetch(u, {mode: 'no-cors'}).then(r => c.put(u, r)).catch(() => {}));
    return c.addAll(SHELL);
  }).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('ilmejafar-shell-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

function cacheFirst(req) {
  return caches.match(req).then(hit => hit || fetch(req).then(r => {
    if (r.ok || r.type === 'opaque') { const copy = r.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return r;
  }));
}

self.addEventListener('fetch', e => {
  const req = e.request, u = new URL(req.url);
  if (req.method !== 'GET') return;
  if (u.origin !== location.origin) {
    if (EXTERNAL_HOSTS.includes(u.hostname)) e.respondWith(cacheFirst(req));
    return;
  }
  if (SKIP_PREFIXES.some(p => u.pathname.startsWith(p))) return;
  // Pages: network first so updates show up; fall back to the cached shell offline.
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(r => {
      if (r.ok && !r.redirected && (u.pathname === '/' || u.pathname === '/index.html')) {
        const copy = r.clone(); caches.open(CACHE).then(c => c.put('/', copy));
      }
      return r;
    }).catch(() => caches.match('/')));
    return;
  }
  e.respondWith(cacheFirst(req));
});
