const CACHE='gymlog-production-v3.010-concurrent-merge-r1';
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
const SHELL=['./','./index.html','./css/base.css','./css/ui.css?v=version-header-3.010','./js/ui.js','./js/catalog.js?v=workout-deltas','./js/pro-routine-media.js?v=4','./js/doblej-routine-media.js?v=3','./assets/doblej-routine-media/patada-gluteo-tumbada-inicio.webp','./assets/doblej-routine-media/patada-gluteo-tumbada-final.webp','./assets/doblej-routine-media/remo-abierto-polea-inicio.webp','./assets/doblej-routine-media/remo-abierto-polea-final.webp','./assets/doblej-routine-media/prensa-pendular-inicio.webp','./assets/doblej-routine-media/prensa-pendular-final.webp','./assets/doblej-routine-media/extension-triceps-z-inicio.webp','./assets/doblej-routine-media/extension-triceps-z-final.webp','./assets/doblej-routine-media/curl-polea-z-inicio.webp','./assets/doblej-routine-media/curl-polea-z-final.webp','./assets/doblej-routine-media/remo-abierto-maquina-inicio.webp','./assets/doblej-routine-media/remo-abierto-maquina-final.webp','./assets/doblej-routine-media/curl-maquina-discos-inicio.webp','./assets/doblej-routine-media/curl-maquina-discos-final.webp','./assets/doblej-routine-media/remo-t-agarre-superior-inicio.webp','./assets/doblej-routine-media/remo-t-agarre-superior-final.webp','./assets/doblej-routine-media/curl-unilateral-inicio.webp','./assets/doblej-routine-media/curl-unilateral-final.webp','./assets/pro-routine-media/alternar-brazos.webp','./assets/pro-routine-media/remo-unilateral-inicio.webp','./assets/pro-routine-media/remo-unilateral-final.webp','./assets/pro-routine-media/curl-alterno-inicio.webp','./assets/pro-routine-media/curl-alterno-final.webp','./assets/pro-routine-media/femoral-discos-inicio.webp','./assets/pro-routine-media/femoral-discos-final.webp','./assets/pro-routine-media/lumbares-lastre-inicio.webp','./assets/pro-routine-media/lumbares-lastre-final.webp','./js/technogym-final.js?v=review','./js/training.js?v=routine-editor-5','./js/muscle.js','./js/stats.js','./js/planning.js','./js/calculators.js','./js/personal.js','./js/exchange.js','./js/progress-report.js?v=pdf-periods-fix-20261216','./js/coach.js','./js/privacy.js','./js/food.js?v=rc2','./js/concurrent-merge.js?v=1','./manifest.webmanifest?v=official-logo','./favicon.svg','./favicon-32.png?v=official-logo','./apple-touch-icon.png?v=official-logo','./icon-192.png?v=official-logo','./icon-512.png?v=official-logo','./icon-512-maskable.png?v=official-logo','./gym-log-logo.png','./doblejota-logo.png','./assets-gymlog247-qr.png','./assets/share-gymlog-qr.png','./data/routines.json?v=pro-dias-numerados','./data/tamadu/muscle_maps.json','./config/pro-config.json','./assets/exercises/sin-imagen.svg'];
const TECHNOGYM_IMAGES=[
  "./assets/technogym/0172335624b18055dbc6.webp",
  "./assets/technogym/01ddda611d9d655e6945.webp",
  "./assets/technogym/01f69c726cd244bffd54.webp",
  "./assets/technogym/02509fe3d18559829c60.webp",
  "./assets/technogym/029ed676fb60798019f4.webp",
  "./assets/technogym/02a455d16d7c0ba10c9f.webp",
  "./assets/technogym/062e070c0dc1756aff05.webp",
  "./assets/technogym/0723c69ad94dc40063e2.webp",
  "./assets/technogym/0a13b59cf00dc2ed0c1f.webp",
  "./assets/technogym/0e51b798126fa37dd8d7.webp",
  "./assets/technogym/0fc5f41d72118cfd6e7c.webp",
  "./assets/technogym/1024a623c4079e0f1418.webp",
  "./assets/technogym/1372056e3b752b441578.webp",
  "./assets/technogym/144249fe65319fff6bf4.webp",
  "./assets/technogym/16db7d47407c0df14a91.webp",
  "./assets/technogym/1a1f0b6847b916ce0dbc.webp",
  "./assets/technogym/1a97ff34a5d6c1b8db52.webp",
  "./assets/technogym/1bbcf37d803a3c33953b.webp",
  "./assets/technogym/1d434d24ec549e28b86e.webp",
  "./assets/technogym/1f6d3bc06753235f3123.webp",
  "./assets/technogym/207f11a1c99295f6bd98.webp",
  "./assets/technogym/20bfc73826c1ba18d329.webp",
  "./assets/technogym/215c0a43911b8498f572.webp",
  "./assets/technogym/2173de0bd1af2dfb59ff.webp",
  "./assets/technogym/227cab2a680981985d4f.webp",
  "./assets/technogym/23461c2eae1b5b707d65.webp",
  "./assets/technogym/237bafbb838826950a5b.webp",
  "./assets/technogym/2419a63db4aaaf6195b5.webp",
  "./assets/technogym/26231f84a33523ab947d.webp",
  "./assets/technogym/27050b4efbf0543776bd.webp",
  "./assets/technogym/278842209ecb867b16f4.webp",
  "./assets/technogym/2a779ea65a22645f0c8a.webp",
  "./assets/technogym/2fe2875ca674239512c4.webp",
  "./assets/technogym/301ff729e033d6a52220.webp",
  "./assets/technogym/3026c00f880e20aad129.webp",
  "./assets/technogym/30afeafb1a384d23743e.webp",
  "./assets/technogym/3470ebae7dee29106447.webp",
  "./assets/technogym/34e1216d72c5b12c42bb.webp",
  "./assets/technogym/35dcb3ff7591a163dbb5.webp",
  "./assets/technogym/35e03856648020e0e949.webp",
  "./assets/technogym/3615d1058e4086bca89f.webp",
  "./assets/technogym/364bb4bed364ac78c465.webp",
  "./assets/technogym/36e65f9ed08da376edb5.webp",
  "./assets/technogym/38a6bbdc20a1dbb997dd.webp",
  "./assets/technogym/3989265588b3938d7a88.webp",
  "./assets/technogym/3a9f1006be8b059ae0d9.webp",
  "./assets/technogym/3f32d3e6772c5da0018c.webp",
  "./assets/technogym/3f9d86411796a021ae3e.webp",
  "./assets/technogym/3fcc67032eef3fbe3c65.webp",
  "./assets/technogym/40ff8f416e4fe642b269.webp",
  "./assets/technogym/41cbb6a16bd6db51634e.webp",
  "./assets/technogym/4338bae4e293c54bc68b.webp",
  "./assets/technogym/45508868444d532f981e.webp",
  "./assets/technogym/463a45a1c026cf759669.webp",
  "./assets/technogym/4832b982637f9f5e5cda.webp",
  "./assets/technogym/4887d5d73804e6684136.webp",
  "./assets/technogym/49b564dc952bed77d892.webp",
  "./assets/technogym/49c9d1ece82f83a2e751.webp",
  "./assets/technogym/4b3eb7ed09baaf84933f.webp",
  "./assets/technogym/4b90e57d3f3969572e94.webp",
  "./assets/technogym/4ba9b66fe9ce2af06407.webp",
  "./assets/technogym/4bb48b4b4fcf59e18745.webp",
  "./assets/technogym/4c4a82124e9ad283dcde.webp",
  "./assets/technogym/4cd14823abf748d36ddb.webp",
  "./assets/technogym/4e11d9e9ebaa58dbaa71.webp",
  "./assets/technogym/4e8a92c2458e6d8a77a8.webp",
  "./assets/technogym/4fdb46269d305c156598.webp",
  "./assets/technogym/50b21232ac4413b4eb92.webp",
  "./assets/technogym/514df05add203ec22042.webp",
  "./assets/technogym/529c6d32de8779babd02.webp",
  "./assets/technogym/52f2c67a2a1791daa20e.webp",
  "./assets/technogym/5363c9df5a7a26ebea76.webp",
  "./assets/technogym/56441e113807ef5849dc.webp",
  "./assets/technogym/579c4fd68908d815bbb0.webp",
  "./assets/technogym/589dc73a0b03d0f8edce.webp",
  "./assets/technogym/5a3e53f9ff8b858e1cb7.webp",
  "./assets/technogym/5a5f4e0753f3234d587d.webp",
  "./assets/technogym/5b887be295973d4613ee.webp",
  "./assets/technogym/5d677394cfae1647f865.webp",
  "./assets/technogym/6077bf985f87c68c9b76.webp",
  "./assets/technogym/622213029ba56c127fa3.webp",
  "./assets/technogym/62fb2dcc445331dcf9ac.webp",
  "./assets/technogym/638aca89a34f18875810.webp",
  "./assets/technogym/63e3d7030813b41140b2.webp",
  "./assets/technogym/6499c21770bcac439c9a.webp",
  "./assets/technogym/6567b3deb1ff0dffb861.webp",
  "./assets/technogym/65ed952ae38825069306.webp",
  "./assets/technogym/66042f4bb07a794882d3.webp",
  "./assets/technogym/68de755f1dc7ac6a79e5.webp",
  "./assets/technogym/69ae990f8cbb1a42a350.webp",
  "./assets/technogym/6a91755f012da58cf02c.webp",
  "./assets/technogym/6e121692587baa3965c7.webp",
  "./assets/technogym/6e3be4fb98e28af4aed3.webp",
  "./assets/technogym/6e942d9aa9a637dcfaa3.webp",
  "./assets/technogym/70073bd04d4cb59aa746.webp",
  "./assets/technogym/7044c18e847e12bae45c.webp",
  "./assets/technogym/70d59b4e0dd787280100.webp",
  "./assets/technogym/73d5aa4f58daa06b5999.webp",
  "./assets/technogym/773827970adb15daa18d.webp",
  "./assets/technogym/777f946210ede61301e3.webp",
  "./assets/technogym/77e8d56c38a21c9c6cce.webp",
  "./assets/technogym/7b4ae6914d35ed458843.webp",
  "./assets/technogym/7d81e2b9c9fde2563a4c.webp",
  "./assets/technogym/7df0e70a437365096c69.webp",
  "./assets/technogym/7e1ecbde41d6fcc8a567.webp",
  "./assets/technogym/8200f3a5ab89e65cedd8.webp",
  "./assets/technogym/8568a8f938c5e20a6510.webp",
  "./assets/technogym/87fe62ced2fd1889df9b.webp",
  "./assets/technogym/899dfa240ece860d1fbd.webp",
  "./assets/technogym/8c51804666ce2387eb03.webp",
  "./assets/technogym/8f0510738b5012c196d8.webp",
  "./assets/technogym/8f818b7c78a89983d64d.webp",
  "./assets/technogym/922635c80346f1cab00d.webp",
  "./assets/technogym/93434132ad2527bd7afb.webp",
  "./assets/technogym/939ba952986fe5267864.webp",
  "./assets/technogym/96933b19979411b1050a.webp",
  "./assets/technogym/974122e3e0ac125157ff.webp",
  "./assets/technogym/9799da55385f2b1a1adc.webp",
  "./assets/technogym/979cfa0fabc383b22097.webp",
  "./assets/technogym/99b94ef7e2508c0e61b1.webp",
  "./assets/technogym/9b0c99b6906e8970001c.webp",
  "./assets/technogym/9b2f35f72a37e8b4d9c7.webp",
  "./assets/technogym/9eea49fbd50b6b046592.webp",
  "./assets/technogym/9fa223de804eca8cf924.webp",
  "./assets/technogym/a049473d43c2ca1e3864.webp",
  "./assets/technogym/a2f62135381c7862b137.webp",
  "./assets/technogym/ab2bb0d97e0a6923d510.webp",
  "./assets/technogym/ac707edb4d5887e6249f.webp",
  "./assets/technogym/ae5816b0271b958db767.webp",
  "./assets/technogym/af13be57a57160424db1.webp",
  "./assets/technogym/af3a2848f085858cf747.webp",
  "./assets/technogym/affaa505e6809c7cc35b.webp",
  "./assets/technogym/b2d9196f8737ddc37734.webp",
  "./assets/technogym/b31ea6026e73c739cee5.webp",
  "./assets/technogym/b65402a4385191b4c013.webp",
  "./assets/technogym/b67d0172ce1af0083952.webp",
  "./assets/technogym/b73fd7d7ffc0374b7b14.webp",
  "./assets/technogym/b795c27d04b991b13769.webp",
  "./assets/technogym/b848bf0bb994e6f2c68f.webp",
  "./assets/technogym/b8bd9177cd0e2ccdeaea.webp",
  "./assets/technogym/b8d6e86be55dfcd853bd.webp",
  "./assets/technogym/be0183145235e736c595.webp",
  "./assets/technogym/be29d06be2fbc160d63f.webp",
  "./assets/technogym/befb317a11434f0db569.webp",
  "./assets/technogym/c28c4e6d908bf24f35f7.webp",
  "./assets/technogym/c2d6f35e4c14120d6d4b.webp",
  "./assets/technogym/c31a719a6972c9480fde.webp",
  "./assets/technogym/c48c916ef1fde0732e88.webp",
  "./assets/technogym/c50f08d5051507c26561.webp",
  "./assets/technogym/c54ef4c9e55db7548dc0.webp",
  "./assets/technogym/c86beeba6957b3ff7234.webp",
  "./assets/technogym/c9716bbdd6904ae8cc89.webp",
  "./assets/technogym/c9e37cbff6108d3702a6.webp",
  "./assets/technogym/cd54c77674df66f2d73f.webp",
  "./assets/technogym/ce07c503c7ebafc94463.webp",
  "./assets/technogym/ce9ed7aa13120a76fe02.webp",
  "./assets/technogym/cfd23e514f2487353ed3.webp",
  "./assets/technogym/cfd4ae431d03d25afb87.webp",
  "./assets/technogym/d02dc2f2fd768254e7be.webp",
  "./assets/technogym/d0790a5227a48983f6b2.webp",
  "./assets/technogym/d202e64b761ca6f64641.webp",
  "./assets/technogym/d23aa275fa6d558ba9f4.webp",
  "./assets/technogym/d71fc66383e6bfdf0037.webp",
  "./assets/technogym/da22f0b587a6e668cd7d.webp",
  "./assets/technogym/dbb1d1aafc9c52ee39ad.webp",
  "./assets/technogym/e00cef933fd139f7cda0.webp",
  "./assets/technogym/e38e65fd28abe8864fac.webp",
  "./assets/technogym/e3d62661991049708677.webp",
  "./assets/technogym/e3eb2f3860beb9b8adb6.webp",
  "./assets/technogym/e406311db1411bad89e1.webp",
  "./assets/technogym/e53007a8f94541c22ad8.webp",
  "./assets/technogym/e625cbd99a3d6d93740e.webp",
  "./assets/technogym/e795a5abf87f0340b7f7.webp",
  "./assets/technogym/e7c0e2a88fcd11a2de01.webp",
  "./assets/technogym/e801fde9a2c9fd7acdf0.webp",
  "./assets/technogym/eaf1f806bd2cbb03e947.webp",
  "./assets/technogym/ebb95f528bf6c335581d.webp",
  "./assets/technogym/ec235ec5ddf97d0c4360.webp",
  "./assets/technogym/ec9f4931dfeedb283c18.webp",
  "./assets/technogym/f0cdd1eda318935ce5c7.webp",
  "./assets/technogym/f363b41019d87b47fb3b.webp",
  "./assets/technogym/f8f74754b7b8c198a0db.webp",
  "./assets/technogym/f95e8ac10138dc3df863.webp",
  "./assets/technogym/f9805ea1e6cb15c21db0.webp",
  "./assets/technogym/fabe201f9b340042c9f0.webp",
  "./assets/technogym/fb0d9f1481b74df67b58.webp",
  "./assets/technogym/fef66fcdaf25243b58cf.webp"
];
const CORE=SHELL.filter(path=>!path.endsWith('.webp'));
const DEFERRED_IMAGES=[...SHELL.filter(path=>path.endsWith('.webp')),...TECHNOGYM_IMAGES];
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
 event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(CORE.map(path=>new Request(path,{cache:'reload'})))).then(()=>self.skipWaiting()))});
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
