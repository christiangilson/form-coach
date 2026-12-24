// Form Coach service worker: makes the app installable and usable offline after the first load.
const CACHE = 'form-coach-v38';
const LIBS = 'form-coach-libs-1'; // tracking models and libraries: kept when the app updates
const SHELL = ['./', './index.html', './manifest.webmanifest', './workbench.html', './workbench.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];
const CDN = /^https:\/\/(cdn\.jsdelivr\.net|storage\.googleapis\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)\//;

self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== LIBS).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    // app files: network first so updates arrive. Offline, or if gym Wi-Fi takes over 3 seconds: the copy on the device
    const fresh = fetch(req).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(k => k.put(req, c)); } return r; });
    e.waitUntil(fresh.catch(() => {}));
    e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => hit
      ? Promise.race([fresh.then(r => r.ok ? r : hit), new Promise(ok => setTimeout(ok, 3000, hit))]).catch(() => hit)
      : fresh.catch(() => req.mode === 'navigate' ? caches.match('./index.html') : Response.error())));
  } else if (CDN.test(req.url)) {
    // tracking library, model and fonts: versioned, so cache first
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
      if (r.ok || r.type === 'opaque') { const c = r.clone(); caches.open(LIBS).then(k => k.put(req, c)); }
      return r;
    })));
  }
});
