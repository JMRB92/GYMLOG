import test from 'node:test';
import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';
import {collectForensicSnapshot,REQUESTED_KEYS} from '../tools/forensic-export.js';

function fakeStorage(initial={}){
 const values=new Map(Object.entries(initial));const calls=[];
 return {calls,getItem(key){calls.push(['getItem',key]);return values.has(key)?values.get(key):null},snapshot(){return [...values.entries()]},setItem(){throw Error('forbidden write')},removeItem(){throw Error('forbidden remove')},clear(){throw Error('forbidden clear')}};
}
function fakeIndexedDB({present=true,records=[]}={}){
 const calls={databases:0,open:[],transactions:[],storeReads:[],writes:0,closed:0};
 const db={
  version:1,
  objectStoreNames:{contains(name){return name==='records'}},
  close(){calls.closed++},
  transaction(name,mode){
   calls.transactions.push({name,mode});
   assert.equal(mode,'readonly','only readonly transactions are allowed');
   const tx={oncomplete:null,onabort:null,onerror:null,objectStore(storeName){
    assert.equal(storeName,'records');
    return {
     getAllKeys(){calls.storeReads.push('getAllKeys');return request(records.map(x=>x[0]))},
     getAll(){calls.storeReads.push('getAll');return request(records.map(x=>x[1]))},
     put(){calls.writes++;throw Error('forbidden put')},
     add(){calls.writes++;throw Error('forbidden add')},
     delete(){calls.writes++;throw Error('forbidden delete')},
     clear(){calls.writes++;throw Error('forbidden clear')}
    };
   }};
   queueMicrotask(()=>queueMicrotask(()=>tx.oncomplete?.()));
   return tx;
  }
 };
 function request(value){const req={result:value,error:null};queueMicrotask(()=>req.onsuccess?.({target:req}));return req}
 return {calls,databases:async()=>{calls.databases++;return present?[{name:'gymlog-v2-production',version:1}]:[]},open(name,version){calls.open.push({name,version});const req={result:db,error:null};queueMicrotask(()=>req.onsuccess?.({target:req}));return req}};
}
const record=(revision,sessions)=>({raw:JSON.stringify({library:[],sessions,routines:[],measurements:[],photos:[],plans:[]}),revision,savedAt:'2026-12-24T12:00:00.000Z'});
test('lee exclusivamente la base existente y solo mediante una transacción readonly',async()=>{
 const records=[['current',record(3,[{id:'s1'}])],['backup-1',record(2,[{id:'s1'},{id:'s0'}])],['backupIndex',2],['release-v3-checked',true]];
 const idb=fakeIndexedDB({records}),local=fakeStorage({gymlog_db:'{"sessions":[{"id":"legacy"}]}' }),session=fakeStorage();
 const result=await collectForensicSnapshot({indexedDB:idb,localStorage:local,sessionStorage:session,crypto:webcrypto});
 assert.deepEqual(idb.calls.open,[{name:'gymlog-v2-production',version:1}]);
 assert.deepEqual(idb.calls.transactions,[{name:'records',mode:'readonly'}]);
 assert.deepEqual(idb.calls.storeReads,['getAllKeys','getAll']);
 assert.equal(idb.calls.writes,0);assert.equal(idb.calls.closed,1);
 assert.equal(result.bundle.candidates.length,5);
 assert.equal(result.bundle.indexedDB.recordCount,4);
 assert.equal(result.bundle.indexedDB.requestedKeyStatus.find(x=>x.key==='current').present,true);
 assert.equal(result.bundle.indexedDB.requestedKeyStatus.find(x=>x.key==='backup-0').present,false);
 assert.equal(result.bundle.candidates.find(x=>x.key==='current').revision,3);
 assert.match(result.bundle.candidates.find(x=>x.key==='current').sha256,/^[a-f0-9]{64}$/);
 assert.equal(result.bundle.candidates.find(x=>x.source==='localStorage').value,'{"sessions":[{"id":"legacy"}]}');
 assert.equal(result.integrity.storageValuesUnchangedDuringCollection,true);
 assert.equal(result.integrity.databaseCatalogUnchangedDuringCollection,true);
 assert.deepEqual(REQUESTED_KEYS,['current','backup-0','backup-1','backup-2','backup-3','backup-4','before-release-v3','backupIndex','release-v3-checked']);
});
test('si la base no existe, no intenta abrirla ni crearla',async()=>{
 const idb=fakeIndexedDB({present:false}),local=fakeStorage(),session=fakeStorage();
 const result=await collectForensicSnapshot({indexedDB:idb,localStorage:local,sessionStorage:session,crypto:webcrypto});
 assert.equal(result.bundle.indexedDB.status,'absent-not-opened');
 assert.equal(idb.calls.open.length,0);
 assert.equal(idb.calls.transactions.length,0);
 assert.equal(idb.calls.writes,0);
});
test('si indexedDB.databases no existe, se detiene antes de abrir cualquier base',async()=>{
 const idb={open(){throw Error('must not open')}};
 await assert.rejects(()=>collectForensicSnapshot({indexedDB:idb,localStorage:fakeStorage(),sessionStorage:fakeStorage(),crypto:webcrypto}),/databases/);
});
test('exporta valores antiguos íntegros y registra diferencias sin elegir candidato',async()=>{
 const idb=fakeIndexedDB({records:[['current',record(4,[{id:'a'}])],['backup-0',record(3,[{id:'a'},{id:'b'}])]]});
 const result=await collectForensicSnapshot({indexedDB:idb,localStorage:fakeStorage(),sessionStorage:fakeStorage(),crypto:webcrypto});
 assert.equal(result.comparison.summaries.length,2);
 assert.equal(result.comparison.pairwiseCountDeltas[0].countDeltaBMinusA.sessions,1);
 assert.match(result.comparison.method,/no candidate is ranked, selected, restored or modified/);
});
test('no ejecuta operaciones de escritura de almacenamiento ni Service Worker/Cache Storage',async()=>{
 const source=await (await import('node:fs/promises')).readFile(new URL('../tools/forensic-export.js',import.meta.url),'utf8');
 assert.match(source,/transaction\(STORE_NAME,'readonly'\)/);
 assert.match(source,/getAllKeys\(\)/);
 assert.match(source,/getAll\(\)/);
 assert.doesNotMatch(source,/\.put\(|\.add\(|\.delete\(|\.clear\(|deleteDatabase|localStorage\.setItem|sessionStorage\.setItem|caches\.|serviceWorker\.register/);
});

test('la página auxiliar no carga el arranque normal ni contiene escrituras o registro de Service Worker',async()=>{
 const html=await (await import('node:fs/promises')).readFile(new URL('../tools/forensic-export.html',import.meta.url),'utf8');
 assert.ok(html.includes("location.origin!=='https://jmrb92.github.io'"));
 assert.ok(html.includes("location.pathname.startsWith('/GYMLOG/tools/')"));
 assert.ok(html.includes('bypass del Service Worker'));
 assert.doesNotMatch(html,/<script[^>]+src=['"][^'"]*index\.html/);
 assert.doesNotMatch(html,/serviceWorker\.register|caches\.(open|delete)|localStorage\.(setItem|removeItem|clear)|sessionStorage\.(setItem|removeItem|clear)/);
});

test('bookmarklet Android: lectura readonly, sin cachés ni escrituras',async()=>{
 const source=await (await import('node:fs/promises')).readFile(new URL('../tools/forensic-bookmarklet.js',import.meta.url),'utf8');
 assert.match(source,/indexedDB\.databases\(\)/);
 assert.match(source,/transaction\('records','readonly'\)/);
 assert.match(source,/getAllKeys\(\)/);
 assert.match(source,/getAll\(\)/);
 assert.match(source,/localStorage\.getItem\('gymlog_db'\)/);
 assert.match(source,/sessionStorage\.getItem\('gymlog_db'\)/);
 assert.doesNotMatch(source,/\.put\(|\.add\(|\.delete\(|\.clear\(|deleteDatabase|localStorage\.(setItem|removeItem|clear)|sessionStorage\.(setItem|removeItem|clear)|caches\.|serviceWorker\./);
});
