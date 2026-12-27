const CACHE='gymlog-production-v3.010-concurrent-merge-resource-r2';
const MEDIA='gymlog-tamadu-media-r18';
const ILLUSTRATIONS='gymlog-illustrations-v1';
let mediaCacheWrite=Promise.resolve();
function cacheMediaBounded(cache,request,response){
 const write=mediaCacheWrite.then(async()=>{
  if(await cache.match(request)){await cache.put(request,response);return true;}
  const keys=await cache.keys();
  if(keys.length>=700)return false;
  await cache.put(request,response);return true;
 });
 mediaCacheWrite=write.catch(()=>{});
 return write;
}
const SHELL=['./','./index.html','./js/stretching.js?v=1','./css/base.css','./css/ui.css?v=version-header-3.010','./js/ui.js','./js/catalog.js?v=workout-deltas','./js/pro-routine-media.js?v=4','./js/doblej-routine-media.js?v=3','./assets/doblej-routine-media/patada-gluteo-tumbada-inicio.webp','./assets/doblej-routine-media/patada-gluteo-tumbada-final.webp','./assets/doblej-routine-media/remo-abierto-polea-inicio.webp','./assets/doblej-routine-media/remo-abierto-polea-final.webp','./assets/doblej-routine-media/prensa-pendular-inicio.webp','./assets/doblej-routine-media/prensa-pendular-final.webp','./assets/doblej-routine-media/extension-triceps-z-inicio.webp','./assets/doblej-routine-media/extension-triceps-z-final.webp','./assets/doblej-routine-media/curl-polea-z-inicio.webp','./assets/doblej-routine-media/curl-polea-z-final.webp','./assets/doblej-routine-media/remo-abierto-maquina-inicio.webp','./assets/doblej-routine-media/remo-abierto-maquina-final.webp','./assets/doblej-routine-media/curl-maquina-discos-inicio.webp','./assets/doblej-routine-media/curl-maquina-discos-final.webp','./assets/doblej-routine-media/remo-t-agarre-superior-inicio.webp','./assets/doblej-routine-media/remo-t-agarre-superior-final.webp','./assets/doblej-routine-media/curl-unilateral-inicio.webp','./assets/doblej-routine-media/curl-unilateral-final.webp','./assets/pro-routine-media/alternar-brazos.webp','./assets/pro-routine-media/remo-unilateral-inicio.webp','./assets/pro-routine-media/remo-unilateral-final.webp','./assets/pro-routine-media/curl-alterno-inicio.webp','./assets/pro-routine-media/curl-alterno-final.webp','./assets/pro-routine-media/femoral-discos-inicio.webp','./assets/pro-routine-media/femoral-discos-final.webp','./assets/pro-routine-media/lumbares-lastre-inicio.webp','./assets/pro-routine-media/lumbares-lastre-final.webp','./js/technogym-final.js?v=review','./js/training.js?v=routine-editor-5','./js/muscle.js','./js/stats.js','./js/planning.js','./js/calculators.js','./js/personal.js','./js/exchange.js','./js/progress-report.js?v=pdf-periods-fix-20261216','./js/coach.js','./js/privacy.js','./js/food.js?v=rc2','./js/concurrent-merge.js?v=1','./manifest.webmanifest?v=official-logo','./favicon.svg','./favicon-32.png?v=official-logo','./apple-touch-icon.png?v=official-logo','./icon-192.png?v=official-logo','./icon-512.png?v=official-logo','./icon-512-maskable.png?v=official-logo','./gym-log-logo.png','./doblejota-logo.png','./assets-gymlog247-qr.png','./assets/share-gymlog-qr.png','./data/routines.json?v=pro-dias-numerados','./data/tamadu/muscle_maps.json','./config/pro-config.json','./assets/exercises/sin-imagen.svg'];
// Las imágenes de catálogo se almacenan bajo demanda; solo se precargan las demostraciones de rutinas.
const DEFERRED_IMAGES=SHELL.filter(path=>path.endsWith('.webp'));
const scopeUrl=path=>new URL(path,self.registration.scope).href;
let previousShells,mediaWarm;
function oldShellCaches(){
 return previousShells??=(async()=>{
  const keys=(await caches.keys()).filter(k=>k.startsWith('gymlog-production-')&&k!==CACHE);
  return Promise.all(keys.reverse().map(key=>caches.open(key)));
 })();
}
async function illustrationResponse(request,cache){
 const hit=await cache.match(request);if(hit)return hit;
 for(const previous of await oldShellCaches()){
  const cached=await previous.match(request);if(cached){try{await cache.put(request,cached.clone())}catch{}return cached}
 }
 const response=await fetch(request);
 if(response.ok)try{await cache.put(request,response.clone())}catch{}
 return response;
}
async function warmIllustrations(){
 const cache=await caches.open(ILLUSTRATIONS),marker=scopeUrl('./.illustrations-ready');
 if(await cache.match(marker))return;
 let next=0,all=true;
 async function worker(){
  for(let i;(i=next++)<DEFERRED_IMAGES.length;){
   const req=new Request(scopeUrl(DEFERRED_IMAGES[i]));
   try{if(!(await illustrationResponse(req,cache)).ok)all=false}catch{all=false}
  }
 }
 await Promise.all([worker(),worker(),worker()]);
 if(all)await cache.put(marker,new Response('ok'));
}
self.addEventListener('message',event=>{
 if(event.data?.type!=='gymlog-warm-illustrations')return;
 mediaWarm??=warmIllustrations().finally(()=>{mediaWarm=null});
 event.waitUntil(mediaWarm.catch(()=>{}));
});
self.addEventListener('install',event=>{const scope=new URL(self.registration.scope);
 const host=scope.origin==='https://jmrb92.github.io'||['localhost','127.0.0.1','[::1]'].includes(scope.hostname);
 if(!host||scope.pathname!=='/GYMLOG/'){event.waitUntil(Promise.reject(Error('Ámbito de producción no autorizado')));return}
 event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(SHELL.map(path=>new Request(path,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',event=>{
 // La actualización solo gestiona la caché de la aplicación. Conserva todas las cachés previas;
 // nunca accede a IndexedDB, localStorage ni sessionStorage.
 event.waitUntil(self.clients.claim());
});
self.addEventListener('fetch',event=>{
 const req=event.request;if(req.method!=='GET')return;const url=new URL(req.url);if(req.destination==='image'&&url.origin==='https://tamadu.app'&&/^\/exercise\/\d+\/[a-z0-9_]+\.webp$/i.test(url.pathname)){
 event.respondWith((async()=>{const cache=await caches.open(MEDIA);const hit=await cache.match(req);let res;try{res=await fetch(req);if(!res.ok&&res.type!=='opaque'&&hit)return hit;}catch(error){if(hit)return hit;throw error;}if(res.ok||res.type==='opaque'){try{await cacheMediaBounded(cache,req,res.clone())}catch(e){}}return res})().catch(()=>Response.error()));return;
 }if(url.origin!==self.location.origin||!url.href.startsWith(self.registration.scope))return;
 if(url.href.startsWith(scopeUrl('./assets/'))&&url.pathname.endsWith('.webp')){
  event.respondWith(caches.open(ILLUSTRATIONS).then(cache=>illustrationResponse(req,cache)).catch(()=>Response.error()));return;
 }
 if(req.mode==='navigate'){event.respondWith(fetch(req,{cache:'no-store'}).then(res=>{if(!res.ok)throw Error('HTTP '+res.status);const copy=res.clone();return caches.open(CACHE).then(c=>c.put(new URL('./index.html',self.registration.scope).href,copy)).then(()=>res)}).catch(()=>caches.open(CACHE).then(c=>c.match(new URL('./index.html',self.registration.scope).href))));return;}
 event.respondWith(caches.open(CACHE).then(c=>c.match(req)).then(cached=>cached||fetch(req).then(res=>{if(res.ok){const copy=res.clone();caches.open(CACHE).then(c=>c.put(req,copy))}return res})));
});
