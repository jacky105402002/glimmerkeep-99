
const cache="glimmerkeep-pilot-9bc1e346877f";
self.addEventListener('install',e=>e.waitUntil(caches.open(cache).then(c=>c.add('./index.html')).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('glimmerkeep-pilot-')&&k!==cache).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.mode==='navigate' && new URL(e.request.url).origin===self.location.origin)e.respondWith(fetch(e.request).catch(()=>caches.open(cache).then(c=>c.match('./index.html'))));});
