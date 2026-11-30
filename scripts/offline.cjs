const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const root = path.join(__dirname, '..', 'dist');
const files = fs.readdirSync(root, { recursive: true })
  .filter(name => name !== 'sw.js' && fs.statSync(path.join(root,name)).isFile())
  .map(name => name.split(path.sep).join('/')).sort();
const hash = createHash('sha256');
for(const file of files) hash.update(file).update(fs.readFileSync(path.join(root,file)));
const version = hash.digest('hex').slice(0,20);
const worker = `
const scope = self.registration.scope;
const prefix = 'kristianstad-freeworld:' + scope + ':';
const cacheName = prefix + '${version}';
const files = ${JSON.stringify(files)}.map(file => new URL(file,scope).href);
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
`;
fs.writeFileSync(path.join(root,'sw.js'), worker);
