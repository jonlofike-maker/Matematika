// Release version must match APP_VERSION in index.html.
const VERSION = 'v16';
const PREFIX = 'math-' + self.registration.scope + '-';
const CACHE = PREFIX + VERSION;
const SHELL = ['./', 'index.html', 'config.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(p => new Request(new URL(p,self.registration.scope), {cache:'reload'})))));
});
self.addEventListener('message', e => {
  if(e.data === 'SKIP_WAITING') e.waitUntil(self.skipWaiting());
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE && k.startsWith(PREFIX)).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req=e.request, url=new URL(req.url);
  if(req.method !== 'GET' || !url.href.startsWith(self.registration.scope)) return;
  const index=new URL('index.html',self.registration.scope).href;
  if(req.mode === 'navigate' && (url.pathname===new URL(self.registration.scope).pathname || url.pathname===new URL(index).pathname)) {
    e.respondWith(caches.open(CACHE).then(async c => (await c.match(index)) || fetch(req))); return;
  }
  if(SHELL.some(p=>new URL(p,self.registration.scope).href===url.href)) {
    e.respondWith(caches.open(CACHE).then(async c => (await c.match(req)) || fetch(req)));
  }
});
