const CACHE='gymlog-production-v3-alpha2';
const MEDIA='gymlog-tamadu-media-r18';
const SHELL=['./','./index.html','./css/base.css','./css/ui.css','./js/ui.js','./js/catalog.js?v=tamadu-r18','./js/training.js','./js/muscle.js','./js/stats.js','./js/planning.js','./js/calculators.js','./js/personal.js','./js/exchange.js','./js/coach.js','./js/privacy.js','./manifest.webmanifest','./favicon.svg','./favicon-32.png','./apple-touch-icon.png','./icon-192.png','./icon-512.png','./icon-512-maskable.png','./gym-log-logo.png','./doblejota-logo.png','./assets-gymlog247-qr.png','./data/routines.json','./data/tamadu/muscle_maps.json','./config/pro-config.json','./assets/exercises/sin-imagen.svg'];
self.addEventListener('install',event=>{event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>(k.startsWith('gymlog-production-')||/^gymlog-v1\./.test(k))&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',event=>{
 const req=event.request;if(req.method!=='GET')return;const url=new URL(req.url);if(req.destination==='image'&&url.origin==='https://tamadu.app'&&/^\/exercise\/\d+\/[a-z0-9_]+\.webp$/i.test(url.pathname)){
 event.respondWith((async()=>{const cache=await caches.open(MEDIA);const hit=await cache.match(req);if(hit)return hit;const res=await fetch(req);if(res.ok||res.type==='opaque'){try{await cache.put(req,res.clone());const keys=await cache.keys();if(keys.length>700)await Promise.all(keys.slice(0,keys.length-700).map(k=>cache.delete(k)))}catch(e){}}return res})().catch(()=>Response.error()));return;
 }if(url.origin!==self.location.origin||!url.href.startsWith(self.registration.scope))return;
 if(req.mode==='navigate'){event.respondWith(fetch(req,{cache:'no-store'}).then(res=>{if(!res.ok)throw Error('HTTP '+res.status);const copy=res.clone();return caches.open(CACHE).then(c=>c.put(new URL('./index.html',self.registration.scope).href,copy)).then(()=>res)}).catch(()=>caches.open(CACHE).then(c=>c.match(new URL('./index.html',self.registration.scope).href))));return;}
 event.respondWith(caches.open(CACHE).then(c=>c.match(req)).then(cached=>cached||fetch(req).then(res=>{if(res.ok){const copy=res.clone();caches.open(CACHE).then(c=>c.put(req,copy))}return res})));
});
