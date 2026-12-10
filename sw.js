const VERSION = 'v1.1.4';
const APP_CACHE = `msa-calc-${VERSION}`;
const FONT_CACHE = 'msa-calc-fonts';

const ASSETS = [
  './',
  './index.html',
  './en/',
  './en/index.html',
  './js/i18n-en.js',
  './js/i18n.js',
  './js/app.js',
  './js/stats.js',
  './js/msa.js',
  './js/table.js',
  './js/importer.js',
  './js/xlsx.js',
  './js/charts.js',
  './manifest.webmanifest',
  './en/manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(APP_CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('msa-calc-') && k !== APP_CACHE && k !== FONT_CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(
      caches.open(FONT_CACHE).then(async c => {
        const hit = await c.match(req);
        if (hit) return hit;
        try {
          const res = await fetch(req);
          if (res.ok || res.type === 'opaque') c.put(req, res.clone());
          return res;
        } catch (e) {
          return new Response('', { status: 503 });
        }
      })
    );
    return;
  }

  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    const page = /\/en\/(index\.html)?$/.test(url.pathname) ? './en/index.html' : './index.html';
    event.respondWith(
      fetch(req).then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(APP_CACHE).then(c => c.put(page, copy)); }
        return res;
      }).catch(async () => (await caches.match(page)) || caches.match('./index.html'))
    );
    return;
  }

  event.respondWith(
    caches.open(APP_CACHE).then(async c => {
      try {
        const res = await fetch(req, { cache: 'no-cache' });
        if (res.ok) c.put(req, res.clone());
        return res;
      } catch (e) {
        return (await c.match(req, { ignoreSearch: true })) || new Response('', { status: 504 });
      }
    })
  );
});
