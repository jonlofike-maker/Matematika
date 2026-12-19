// Release version must match APP_VERSION in index.html.
const VERSION = '2.0.17.2';
const RELEASE_HEADING = 'Что исправлено';
const RELEASE_NOTES = ['Оценка приложения — пять звёзд без цифр и кружков.','Упрощены формы обратной связи.','Окно обновления выделено, добавлена кнопка «Понятно».'];
const PREFIX = 'math-' + self.registration.scope + '-';
const CACHE = PREFIX + VERSION;
const ROOT = new URL(self.registration.scope);
const INDEX = new URL('index.html', ROOT).href;
const CORE = ['index.html','config.js'];
const OPTIONAL = ['manifest.webmanifest','icon-192.png','icon-512.png','icon-maskable-512.png','apple-touch-icon.png'];
const ASSETS = OPTIONAL.concat(OPTIONAL.map(p=>p+'?v=19'),['manifest.webmanifest?v=22']);
const SHELL = CORE.concat(ASSETS).map(p=>new URL(p,ROOT).href);
self.addEventListener('install', e => {
  e.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    // Only essential files may block installation; icon failures must not.
    await cache.addAll(CORE.map(p=>new Request(new URL(p,ROOT),{cache:'reload'})));
    await Promise.allSettled(ASSETS.map(p=>cache.add(new Request(new URL(p,ROOT),{cache:'reload'}))));
  })());
});
self.addEventListener('message',e=>{
  if(e.data==='GET_RELEASE_INFO'&&e.ports&&e.ports[0]){e.ports[0].postMessage({version:VERSION,notes:[RELEASE_HEADING+': '+RELEASE_NOTES[0],...RELEASE_NOTES.slice(1)],heading:RELEASE_HEADING,items:RELEASE_NOTES});return;}
  if(e.data==='SKIP_WAITING')e.waitUntil(self.skipWaiting());
});
self.addEventListener('activate',e=>{
  e.waitUntil((async()=>{
    try{
      const keys=await caches.keys();
      await Promise.allSettled(keys.filter(k=>k!==CACHE&&k.startsWith(PREFIX)).map(k=>caches.delete(k)));
    }finally{await self.clients.claim();}
  })());
});
async function cached(url){
  try{return await (await caches.open(CACHE)).match(url);}catch(e){return undefined;}
}
async function launch(req){
  // Keep HTML and service worker on the same release. If storage fails,
  // load from the network rather than returning a rejected response.
  const page=await cached(INDEX);
  if(page&&page.ok)return page;
  try{const response=await fetch(req);if(response.ok)return response;}catch(e){}
  return new Response('<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Математика</title><body style="font:18px system-ui;background:#EAF1F8;color:#1B2B4B;padding:24px"><h1>Нет соединения</h1><p>Подключись к интернету и попробуй открыть приложение снова.</p><button onclick="location.reload()">Повторить</button></body></html>',{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});
}
self.addEventListener('fetch',e=>{
  const req=e.request,url=new URL(req.url);
  if(req.method!=='GET'||url.origin!==ROOT.origin||!url.pathname.startsWith(ROOT.pathname))return;
  if(req.mode==='navigate'&&(url.pathname===ROOT.pathname||url.pathname===new URL(INDEX).pathname)){
    e.respondWith(launch(req));return;
  }
  if(SHELL.includes(url.href)){
    e.respondWith((async()=>{const hit=await cached(url.href);return hit&&hit.ok?hit:fetch(req);})());
  }
});

