import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname,resolve,sep} from 'node:path';
import {chromium} from 'playwright';

const root=resolve(process.cwd());
let server,browser,baseUrl;
test.before(async()=>{
 server=createServer(async(req,res)=>{
  const pathname=new URL(req.url,'http://127.0.0.1').pathname;
  if(pathname==='/GYMLOG/__seed'){res.writeHead(200,{'content-type':'text/html'});res.end('<!doctype html><title>seed</title>');return}
  const relative=decodeURIComponent(pathname.replace(/^\/GYMLOG\/?/,''));
  const file=resolve(root,relative||'index.html');
  if(file!==root&&!file.startsWith(root+sep)){res.writeHead(403);res.end();return}
  try{
   const body=await readFile(file),ext=extname(file);
   const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'};
   res.writeHead(200,{'content-type':types[ext]||'application/octet-stream'});res.end(body);
  }catch{res.writeHead(404);res.end('Not found')}
 });
 await new Promise(resolveListen=>server.listen(0,'127.0.0.1',resolveListen));
 baseUrl='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({headless:true});
});
test.after(async()=>{await browser?.close();await new Promise(resolveClose=>server?.close(resolveClose))});

const fixture={
 version:1,
 library:[{id:'ex1',name:'Press'}],
 routines:[{id:'r1',name:'Personal',days:[{id:'d1',exercises:[]}]}],
 sessions:[{id:'s1',status:'completed',exercises:[{exerciseId:'ex1',sets:[{weight:60,reps:12,completed:true}]}]}],
 activeSession:null,settings:{unit:'kg'},trash:[]
};
const currentRaw=JSON.stringify(fixture);
const legacyRaw=JSON.stringify({...fixture,sessions:[...fixture.sessions,{id:'legacy-only',status:'completed',exercises:[]}]});

async function storageSnapshot(page){
 return page.evaluate(()=>({
  local:JSON.stringify(Array.from({length:localStorage.length},(_,i)=>{const k=localStorage.key(i);return [k,localStorage.getItem(k)]}).sort(([a],[b])=>a.localeCompare(b))),
  session:JSON.stringify(Array.from({length:sessionStorage.length},(_,i)=>{const k=sessionStorage.key(i);return [k,sessionStorage.getItem(k)]}).sort(([a],[b])=>a.localeCompare(b)))
 }));
}
async function databaseSnapshot(page){
 return page.evaluate(async()=>{
  const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('gymlog-v2-production');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
  const result=await new Promise((resolve,reject)=>{
   const tx=db.transaction('records','readonly'),store=tx.objectStore('records'),keys=store.getAllKeys(),values=store.getAll();
   tx.oncomplete=()=>resolve(JSON.stringify(keys.result.map((key,i)=>[key,values.result[i]]).sort(([a],[b])=>String(a).localeCompare(String(b)))));
   tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error('readonly aborted'));
  });
  db.close();return result;
 });
}
async function seed(page,source){
 await page.goto(baseUrl+'/GYMLOG/__seed');
 return page.evaluate(async({fixture,currentRaw,legacyRaw,source})=>{
  const db=await new Promise((resolve,reject)=>{
   const req=indexedDB.open('gymlog-v2-production',1);
   req.onupgradeneeded=()=>req.result.createObjectStore('records');
   req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
  });
  await new Promise((resolve,reject)=>{
   const tx=db.transaction('records','readwrite'),store=tx.objectStore('records');
   store.put({raw:currentRaw,revision:11,savedAt:'2026-12-25T00:00:00.000Z'},'current');
   for(let i=0;i<5;i++)store.put({raw:currentRaw,revision:10-i,savedAt:'2026-12-24T00:00:00.000Z'},'backup-'+i);
   store.put({raw:currentRaw,revision:5,savedAt:'2026-12-20T00:00:00.000Z'},'before-release-v3');
   store.put(5,'backupIndex');store.put(true,'release-v3-checked');
   tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error('seed aborted'));
  });
  db.close();
  localStorage.setItem('local-sentinel','keep-local');
  sessionStorage.setItem('session-sentinel','keep-session');
  if(source==='local')localStorage.setItem('gymlog_db',legacyRaw);
  else sessionStorage.setItem('gymlog_db',legacyRaw);
  return {
   local:JSON.stringify(Array.from({length:localStorage.length},(_,i)=>{const k=localStorage.key(i);return [k,localStorage.getItem(k)]}).sort(([a],[b])=>a.localeCompare(b))),
   session:JSON.stringify(Array.from({length:sessionStorage.length},(_,i)=>{const k=sessionStorage.key(i);return [k,sessionStorage.getItem(k)]}).sort(([a],[b])=>a.localeCompare(b)))
  };
 },{fixture,currentRaw,legacyRaw,source});
}

for(const source of ['local','session']){
 test('Chromium: '+(source==='local'?'LocalStorage':'SessionStorage')+' legacy queda intacto y bloquea todas las escrituras',async()=>{
  const context=await browser.newContext({serviceWorkers:'block'});
  const page=await context.newPage();
  const expectedStorage=await seed(page,source);
  const expectedDb=await databaseSnapshot(page);
  await page.goto(baseUrl+'/GYMLOG/');
  await page.waitForSelector('.nav button[data-page="more"] .gl-recovery-indicator',{timeout:20000});
  await page.locator('#privacyAccept').click();
  assert.equal(await page.locator('#recoveryReadOnlyNotice').count(),0,'El aviso no debe aparecer en Inicio');
  await page.locator('.nav button[data-page="more"]').click();
  await page.waitForSelector('#recoveryReadOnlyNotice',{timeout:5000});
  await page.locator('#recoveryReadOnlyNotice button').click();
  assert.equal(await page.locator('#recoveryReadOnlyNotice').count(),0,'Aceptar debe cerrar el aviso');
  const result=await page.evaluate(async()=>{
   const blocked=[];
   const attempt=(name,fn)=>{try{fn();blocked.push([name,false])}catch{blocked.push([name,true])}};
   attempt('local.setItem',()=>localStorage.setItem('write-test','x'));
   attempt('local.removeItem',()=>localStorage.removeItem('gymlog_db'));
   attempt('local.clear',()=>localStorage.clear());
   attempt('session.setItem',()=>sessionStorage.setItem('write-test','x'));
   attempt('session.removeItem',()=>sessionStorage.removeItem('gymlog_db'));
   attempt('session.clear',()=>sessionStorage.clear());
   let db=await new Promise((resolve,reject)=>{const r=indexedDB.open('gymlog-v2-production');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
   attempt('indexedDB.readwrite',()=>db.transaction('records','readwrite'));
   let readonlyValue=null;
   await new Promise((resolve,reject)=>{
    const tx=db.transaction('records','readonly'),req=tx.objectStore('records').get('current');
    req.onsuccess=()=>{readonlyValue=req.result?.raw||null};
    tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error('readonly aborted'));
   });
   let redactBlocked=false;
   try{await window.redactInternalPhotos(db,11)}catch{redactBlocked=true}
   db.close();
   return {blocked,readonlyValue,redactBlocked,notice:!!document.querySelector('#recoveryReadOnlyNotice'),indicator:!!document.querySelector('.nav button[data-page="more"] .gl-recovery-indicator')};
  });
  assert.equal(result.notice,false);
  assert.equal(result.indicator,true);
  assert.equal(result.readonlyValue,currentRaw);
  assert.equal(result.redactBlocked,true);
  assert.ok(result.blocked.every(([,blocked])=>blocked),JSON.stringify(result.blocked));
  assert.deepEqual(await storageSnapshot(page),expectedStorage);
  assert.equal(await databaseSnapshot(page),expectedDb);
  await context.close();
 });
}
