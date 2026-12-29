// Lar appen åpnes uten dekning. Henter alltid nyeste versjon først når det er nett.
const N='waxnow-1',F=['./','index.html','app.js','style.css','config.js','manifest.webmanifest','ikon-192.png','personvern.html'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(N).then(c=>c.addAll(F)));self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('waxnow-')&&x!==N).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
 e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open(N).then(x=>x.put(e.request,c))}return r}).catch(()=>caches.match(e.request).then(r=>r||caches.match('./'))))});
