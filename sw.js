// Сначала сеть, без интернета берём из кэша
const CACHE='bar-v2';
const FILES=['./','index.html','storage.js','config.js','manifest.webmanifest','icon-180.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES))));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||![self.location.origin,'https://www.gstatic.com'].some(o=>e.request.url.startsWith(o+'/')))return;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open(CACHE).then(x=>x.put(e.request,c))}return r}).catch(()=>caches.match(e.request)));
});
