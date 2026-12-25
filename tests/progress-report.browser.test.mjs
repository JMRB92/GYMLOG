import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {createServer} from 'node:http';
import {chromium} from 'playwright';

async function seedGymStorage(page,fixture={version:1,library:[],routines:[],sessions:[],activeSession:null,settings:{unit:'kg'}}){
 await page.evaluate(fixture=>new Promise((resolve,reject)=>{
  const req=indexedDB.open('gymlog-v2-production',1);
  req.onupgradeneeded=()=>req.result.createObjectStore('records');
  req.onerror=()=>reject(req.error);
  req.onsuccess=()=>{
   const db=req.result;
   if(!db.objectStoreNames.contains('records')){db.close();reject(Error('records store missing'));return}
   const tx=db.transaction('records','readwrite');
   tx.objectStore('records').put({revision:0,raw:JSON.stringify(fixture),savedAt:new Date().toISOString()},'current');
   tx.oncomplete=()=>{db.close();resolve()};
   tx.onabort=()=>{db.close();reject(tx.error)};
  };
 }),fixture);
}

test('Chromium descarga el PDF real generado por el módulo de progreso',async()=>{
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
 const start=html.indexOf('function download('),end=html.indexOf(String.fromCharCode(10),start);
 assert.ok(start>=0&&end>start,'helper de descarga encontrado en index.html');
 const downloadSource=html.slice(start,end);
 const stats=await readFile(new URL('../js/stats.js',import.meta.url));
 const report=await readFile(new URL('../js/progress-report.js',import.meta.url));
 const server=createServer((req,res)=>{
  const path=new URL(req.url,'http://127.0.0.1').pathname;
  const asset=path==='/js/stats.js'?stats:path==='/js/progress-report.js'?report:null;
  if(!asset){res.writeHead(404);res.end();return}
  res.writeHead(200,{'content-type':'text/javascript; charset=utf-8'});res.end(asset);
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const address=server.address(),origin='http://127.0.0.1:'+address.port;
 let browser;
 try{
  browser=await chromium.launch({headless:true,args:['--no-sandbox']});
  const page=await browser.newPage({acceptDownloads:true});
  await page.goto(origin);
  await page.addScriptTag({url:origin+'/js/stats.js'});
  await page.addScriptTag({url:origin+'/js/progress-report.js'});
  await page.addScriptTag({content:downloadSource});
  await page.evaluate(()=>{
   document.body.innerHTML='<main><button id="download-progress">Descargar progreso completo</button></main>';
   document.querySelector('#download-progress').addEventListener('click',()=>{
    const session={id:'browser-test',status:'completed',startedAt:'2026-12-10T17:00:00.000Z',completedAt:'2026-12-10T18:00:00.000Z',routineNameSnapshot:'Torso',dayNameSnapshot:'Día A',weightUnit:'kg',exercises:[{id:'e1',name:'Press de pecho',sets:[{id:'s1',completed:true,weight:40,reps:12,type:'normal'}]}]};
    const range=GymProgressReport.fullHistoryRange([session],new Date('2026-12-10T20:00:00.000Z'));
    const pdf=GymProgressReport.pdf(GymProgressReport.build([session],range.from,range.to,new Date('2026-12-10T20:00:00.000Z')));
    download(pdf,'gymlog-progreso-completo-browser-test.pdf','application/pdf');
   });
  });
  const [file]=await Promise.all([page.waitForEvent('download'),page.click('#download-progress')]);
  assert.equal(file.suggestedFilename(),'gymlog-progreso-completo-browser-test.pdf');
  const path=await file.path();assert.ok(path,'Chromium ha materializado la descarga');
  const bytes=await readFile(path);
  assert.ok(bytes.length>500,'PDF no vacío');
  assert.equal(bytes.subarray(0,8).toString('ascii'),'%PDF-1.4');
  assert.ok(bytes.toString('latin1').includes('%%EOF'),'PDF cerrado correctamente');
 }finally{
  if(browser)await browser.close();
  await new Promise(resolve=>server.close(resolve));
 }
});


test('Chromium navega a Progreso y selecciona los cuatro periodos mediante los handlers reales',async()=>{
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
 const pageHandler="$$('[data-page]').forEach(b=>b.onclick=()=>go(b.dataset.page));";
 const periodHandler="$$('[data-export-period]').forEach(b=>b.onclick=()=>{window.glProgressExportPeriod=b.dataset.exportPeriod;render()});";
 assert.ok(html.includes(pageHandler),'se conserva el handler real de navegación');
 assert.ok(html.includes(periodHandler),'se conserva el handler real de periodos');
 assert.ok(html.includes("$$('[data-prog-days]').forEach"),'el selector de periodos de progreso usa una colección');
 assert.ok(html.includes("$$('[data-export-period]').forEach"),'el selector de exportación usa una colección');
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
  const page=await browser.newPage();
  await page.setContent('<nav><button data-page="progress">Progreso</button></nav><main id="main"></main>');
  await page.evaluate(({pageHandler,periodHandler})=>{
   window.page='home';window.glProgressExportPeriod='week';
   window.go=next=>{window.page=next;render()};
   window.render=()=>{
    if(window.page!=='progress')return;
    document.querySelector('#main').innerHTML='<section>'+[['week','1 semana'],['month','1 mes'],['quarter','3 meses'],['custom','Personalizado']].map(([value,label])=>'<button data-export-period="'+value+'" aria-pressed="'+(window.glProgressExportPeriod===value)+'">'+label+'</button>').join('')+'</section>';
    bindPeriods();
   };
   window.bindPeriods=()=>{(new Function('$$','window','render',periodHandler))((s)=>[...document.querySelectorAll(s)],window,render)};
   (new Function('$$','go',pageHandler))((s)=>[...document.querySelectorAll(s)],go);
  },{pageHandler,periodHandler});
  await page.click('[data-page="progress"]');
  assert.equal(await page.evaluate(()=>window.page),'progress');
  for(const [value] of [['week'],['month'],['quarter'],['custom']]){
   await page.click('[data-export-period="'+value+'"]');
   assert.equal(await page.evaluate(()=>window.glProgressExportPeriod),value);
   assert.equal(await page.getAttribute('[data-export-period="'+value+'"]','aria-pressed'),'true');
  }
 }finally{await browser.close()}
});


test('Arranque completo de GYM LOG en Chromium: detecta pantalla en blanco y errores de inicio',async()=>{
 const root=new URL('..',import.meta.url);
 const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.webmanifest':'application/manifest+json; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'};
 const {readFile:read,stat}=await import('node:fs/promises');
 const {extname,resolve,sep}=await import('node:path');
 const basePath=resolve(new URL(root).pathname);
 const server=createServer(async(req,res)=>{
  try{
   const url=new URL(req.url,'http://127.0.0.1');
   if(!url.pathname.startsWith('/GYMLOG/')){res.writeHead(404);res.end('Not found');return}
   let rel=decodeURIComponent(url.pathname.slice('/GYMLOG/'.length));
   if(!rel||rel.endsWith('/'))rel+='index.html';
   const file=resolve(basePath,rel);
   if(file!==basePath&&!file.startsWith(basePath+sep)){res.writeHead(403);res.end();return}
   const info=await stat(file);if(!info.isFile())throw Error('Not a file');
   const body=await read(file);
   res.writeHead(200,{'content-type':mime[extname(file)]||'application/octet-stream','cache-control':'no-store'});res.end(body);
  }catch{res.writeHead(404);res.end('Not found')}
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+server.address().port+'/GYMLOG/';
 let browser;
 try{
  browser=await chromium.launch({headless:true,args:['--no-sandbox']});
  const context=await browser.newContext({serviceWorkers:'block'});
  const page=await context.newPage();
  const pageErrors=[],consoleErrors=[],failedRequests=[],badResponses=[];
  const appHtml=await readFile(new URL('../index.html',import.meta.url),'utf8');
  const inlineStart=appHtml.lastIndexOf('<script>')+'<script>'.length,inlineEnd=appHtml.lastIndexOf('</script>');
  const inlinePath='/tmp/gymlog-inline-startup-check.js';
  await writeFile(inlinePath,appHtml.slice(inlineStart,inlineEnd));
  const syntaxCheck=spawnSync(process.execPath,['--check',inlinePath],{encoding:'utf8'});
  if(syntaxCheck.status!==0)throw Error('Sintaxis del script inline inválida:\n'+syntaxCheck.stderr);
  page.on('pageerror',e=>pageErrors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')consoleErrors.push(m.text())});
  page.on('requestfailed',r=>{if(r.url().startsWith(origin))failedRequests.push({url:r.url(),error:r.failure()?.errorText})});
  page.on('response',r=>{if(r.url().startsWith(origin)&&r.status()>=400)badResponses.push({url:r.url(),status:r.status()})});
  await page.goto(origin+'/manifest.webmanifest',{waitUntil:'domcontentloaded',timeout:30000});
  await seedGymStorage(page);
  await page.goto(origin,{waitUntil:'domcontentloaded',timeout:30000});
  let startupWaitError=null;
  try{await page.waitForFunction(()=>document.querySelector('#nav')?.children.length>0||document.querySelector('#recoveryReason')?.textContent?.length>0,null,{timeout:60000})}catch(error){startupWaitError=error.message}
  await page.waitForTimeout(1000);
  const state=await page.evaluate(()=>({
   title:document.title,
   path:location.pathname,
   navItems:document.querySelectorAll('#nav > *').length,
   mainText:(document.querySelector('#main')?.innerText||'').slice(0,500),
   mainHtmlLength:document.querySelector('#main')?.innerHTML?.length||0,
   recovery:document.querySelector('#recoveryReason')?.textContent||null,
   version:document.querySelector('.version-tag')?.textContent||null,
   bodyText:(document.body.innerText||'').slice(0,800)
  }));
  assert.ok(state.navItems>0||state.recovery,'el arranque debe terminar en aplicación o recuperación: '+JSON.stringify({state,startupWaitError,pageErrors,consoleErrors,failedRequests,badResponses}));
  assert.ok(state.navItems>0,'la navegación principal debe inicializarse: '+JSON.stringify({state,startupWaitError,pageErrors,consoleErrors}));
  assert.ok(state.mainHtmlLength>0,'la vista principal no debe quedar en blanco: '+JSON.stringify(state));
  assert.equal(state.version,'v3.009','la interfaz debe mostrar la versión preparada para publicar');
  assert.equal(state.recovery,null,'no debe entrar en recuperación de datos: '+JSON.stringify(state));
  assert.deepEqual(badResponses,[],'no debe haber recursos locales HTTP fallidos');
  assert.deepEqual(failedRequests,[],'no debe haber peticiones locales fallidas');
  assert.deepEqual(pageErrors,[],'no debe haber excepciones JavaScript: '+JSON.stringify(pageErrors));
  assert.deepEqual(consoleErrors,[],'no debe haber errores de consola: '+JSON.stringify(consoleErrors));
 }finally{
  if(browser)await browser.close();
  await new Promise(resolve=>server.close(resolve));
 }
},{timeout:90000});


test('Service worker 3.009 conserva el shell y permite arrancar sin conexión',async()=>{
 const root=new URL('..',import.meta.url);
 const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.webmanifest':'application/manifest+json; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'};
 const {readFile:read,stat}=await import('node:fs/promises');
 const {extname,resolve,sep}=await import('node:path');
 const basePath=resolve(new URL(root).pathname);
 const server=createServer(async(req,res)=>{
  try{
   const url=new URL(req.url,'http://127.0.0.1');
   if(!url.pathname.startsWith('/GYMLOG/')){res.writeHead(404);res.end('Not found');return}
   let rel=decodeURIComponent(url.pathname.slice('/GYMLOG/'.length));
   if(!rel||rel.endsWith('/'))rel+='index.html';
   const file=resolve(basePath,rel);
   if(file!==basePath&&!file.startsWith(basePath+sep)){res.writeHead(403);res.end();return}
   const info=await stat(file);if(!info.isFile())throw Error('Not a file');
   const body=await read(file);
   res.writeHead(200,{'content-type':mime[extname(file)]||'application/octet-stream','cache-control':'no-store'});res.end(body);
  }catch{res.writeHead(404);res.end('Not found')}
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+server.address().port+'/GYMLOG/';
 let browser,context;
 try{
  browser=await chromium.launch({headless:true,args:['--no-sandbox']});
  context=await browser.newContext();
  const page=await context.newPage();
  const pageErrors=[];page.on('pageerror',e=>pageErrors.push(e.message));
  await page.goto(origin+'/manifest.webmanifest',{waitUntil:'domcontentloaded',timeout:30000});
  await seedGymStorage(page);
  await page.goto(origin,{waitUntil:'domcontentloaded',timeout:30000});
  await page.evaluate(()=>navigator.serviceWorker.ready);
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:30000});
  const cacheKeys=await page.evaluate(()=>caches.keys());
  assert.ok(cacheKeys.includes('gymlog-production-v3.009-storage-identity-r1'),'el service worker instala la caché 3.009');
  await context.setOffline(true);
  await page.reload({waitUntil:'domcontentloaded',timeout:30000});
  await page.waitForFunction(()=>document.querySelector('#nav')?.children.length>0,null,{timeout:60000});
  const state=await page.evaluate(()=>({nav:document.querySelectorAll('#nav > *').length,main:document.querySelector('#main')?.innerHTML?.length||0,version:document.querySelector('.version-tag')?.textContent||null}));
  assert.ok(state.nav>0&&state.main>0,'GYM LOG debe arrancar desde el shell cacheado: '+JSON.stringify(state));
  assert.equal(state.version,'v3.009');
  assert.deepEqual(pageErrors,[],'no debe haber excepciones al arrancar offline');
 }finally{
  if(context)await context.close();
  if(browser)await browser.close();
  await new Promise(resolve=>server.close(resolve));
 }
},{timeout:90000});

// GYM LOG 3.009: las aserciones de versión y caché se alinean con el service worker actualizado.
