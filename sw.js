const CACHE='gymlog-v2.0-alfa10';
const SHELL=['./','./index.html','./css/base.css','./css/ui.css','./js/ui.js','./js/catalog.js','./js/training.js','./js/muscle.js','./js/stats.js','./js/planning.js','./js/calculators.js','./js/personal.js','./data/exercises-master.json','./manifest.webmanifest','./favicon.svg','./favicon-32.png','./apple-touch-icon.png','./icon-192.png','./icon-512.png','./icon-512-maskable.png','./gym-log-logo.png','./doblejota-logo.png','./assets-gymlog247-qr.png','./data/ejercicios.xlsx','./data/exercises-fallback.json','./data/routines.json','./config/pro-config.json','./assets/exercises/curl-barra-z.svg','./assets/exercises/elevaciones-laterales-maquina.svg','./assets/exercises/jalon-bilateral.svg','./assets/exercises/press-declinado-maquina.svg','./assets/exercises/press-inclinado-maquina.svg','./assets/exercises/press-plano-maquina.svg','./assets/exercises/gl-elevacion-lateral.svg','./assets/exercises/gl-curl-barra.svg','./assets/exercises/gl-plancha-frontal.svg','./assets/exercises/gl-sentadilla-pared.svg','./assets/exercises/sin-imagen.svg','./assets/exercises/triceps-polea-cuerda.svg'];
self.addEventListener('install',event=>{event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('gymlog-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',event=>{
 const req=event.request;if(req.method!=='GET')return;const url=new URL(req.url);if(url.origin!==self.location.origin)return;
 if(['/data/ejercicios.xlsx','/data/exercises-fallback.json','/data/routines.json','/config/pro-config.json'].some(path=>url.pathname.endsWith(path))){
  event.respondWith(fetch(req,{cache:'no-store'}).then(res=>{if(res.ok){const copy=res.clone();caches.open(CACHE).then(c=>c.put(req,copy))}return res}).catch(()=>caches.match(req).then(r=>r||Response.error())));return;
 }
 event.respondWith(caches.match(req).then(cached=>cached||fetch(req).then(res=>{if(res.ok){const copy=res.clone();caches.open(CACHE).then(c=>c.put(req,copy))}return res})));
});
