// Service worker: guarda o app inteiro no aparelho para abrir sem internet.
// Ao mudar qualquer arquivo, aumente VERSION para os celulares baixarem a nova versão.
const VERSION = 'v4-2026-12-10';
const CACHE = 'eurotrip2027-' + VERSION;
const ASSETS = [
  './', 'index.html', 'css/app.css', 'js/data.js', 'js/db.js', 'js/app.js',
  'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
  'vendor/pdfjs/pdf.min.mjs', 'vendor/pdfjs/pdf.worker.min.mjs'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('eurotrip2027-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Offline primeiro: responde do cache; se não tiver, busca na rede.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(hit => hit ||
      fetch(e.request).catch(() => e.request.mode === 'navigate' ? caches.match('index.html') : Response.error()))
  );
});
