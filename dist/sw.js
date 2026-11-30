
const scope = self.registration.scope;
const prefix = 'kristianstad-freeworld:' + scope + ':';
const cacheName = prefix + '566fef843be679717b95';
const files = ["COPYRIGHT.md","DISCLAIMER.md","PRIVACY.md","THIRD_PARTY_NOTICES.md","assets/index-gZnKIbCa.css","assets/index-p-rC0KnG.js","index.html","licenses/three-LICENSE.txt"].map(file => new URL(file,scope).href);
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(files)));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for(const key of await caches.keys()) if(key.startsWith(prefix) && key !== cacheName) await caches.delete(key);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  if(event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  const shell = event.request.mode === 'navigate' && (url.pathname === new URL(scope).pathname || url.pathname === new URL('index.html',scope).pathname);
  const key = shell ? new URL('index.html',scope).href : url.href;
  if(!files.includes(key)) return;
  event.respondWith(caches.open(cacheName).then(async cache => await cache.match(key) || fetch(event.request)));
});
