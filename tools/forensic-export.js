const DATABASE_NAME='gymlog-v2-production';
const STORE_NAME='records';
export const REQUESTED_KEYS=['current','backup-0','backup-1','backup-2','backup-3','backup-4','before-release-v3','backupIndex','release-v3-checked'];

function safeStorageValue(storage,key){
 try{return {available:true,value:storage?.getItem(key)??null}}catch(error){return {available:false,error:String(error),value:null}}
}
function readStorageSnapshot(localStorage,sessionStorage){
 return {
  localStorage:safeStorageValue(localStorage,'gymlog_db'),
  sessionStorage:safeStorageValue(sessionStorage,'gymlog_db')
 };
}
function stableStringify(value){return JSON.stringify(value)}
function bytesToBase64(bytes){
 let binary='';
 const chunk=0x8000;
 for(let i=0;i<bytes.length;i+=chunk)binary+=String.fromCharCode(...bytes.subarray(i,i+chunk));
 return btoa(binary);
}
export async function encodeForensicValue(value,seen=new WeakMap(),path='$'){
 if(value===null||typeof value==='string'||typeof value==='boolean')return value;
 if(typeof value==='number')return Number.isFinite(value)?value:{$type:'Number',value:String(value)};
 if(typeof value==='undefined')return {$type:'Undefined'};
 if(typeof value==='bigint')return {$type:'BigInt',value:value.toString()};
 if(typeof value==='function'||typeof value==='symbol')return {$type:typeof value,value:String(value)};
 if(value instanceof Date)return {$type:'Date',value:value.toISOString()};
 if(typeof Blob!=='undefined'&&value instanceof Blob){
  const bytes=new Uint8Array(await value.arrayBuffer());
  return {$type:'Blob',mimeType:value.type,size:value.size,base64:bytesToBase64(bytes)};
 }
 if(value instanceof ArrayBuffer)return {$type:'ArrayBuffer',base64:bytesToBase64(new Uint8Array(value))};
 if(ArrayBuffer.isView(value)){
  return {$type:value.constructor.name,base64:bytesToBase64(new Uint8Array(value.buffer,value.byteOffset,value.byteLength))};
 }
 if(seen.has(value))return {$ref:seen.get(value)};
 seen.set(value,path);
 if(Array.isArray(value)){
  const out=[];for(let i=0;i<value.length;i++)out.push(await encodeForensicValue(value[i],seen,path+'['+i+']'));return out;
 }
 if(value instanceof Map){
  const entries=[];let i=0;for(const [k,v] of value)entries.push([await encodeForensicValue(k,seen,path+'.mapKey'+i),await encodeForensicValue(v,seen,path+'.mapValue'+i++)]);
  return {$type:'Map',entries};
 }
 if(value instanceof Set){const values=[];let i=0;for(const v of value)values.push(await encodeForensicValue(v,seen,path+'.set'+i++));return {$type:'Set',values};}
 const out={};
 for(const key of Object.keys(value))out[key]=await encodeForensicValue(value[key],seen,path+'.'+key);
 return out;
}
async function sha256(value,cryptoApi){
 const bytes=new TextEncoder().encode(typeof value==='string'?value:stableStringify(value));
 const digest=await cryptoApi.subtle.digest('SHA-256',bytes);
 return [...new Uint8Array(digest)].map(x=>x.toString(16).padStart(2,'0')).join('');
}
function readExistingDatabase(indexedDB){
 return new Promise((resolve,reject)=>{
  indexedDB.databases().then(list=>{
   const info=list.find(item=>item.name===DATABASE_NAME);
   if(!info){resolve({status:'absent-not-opened',database:null});return}
   const request=indexedDB.open(DATABASE_NAME,info.version);
   let upgradeError=null;
   request.onupgradeneeded=event=>{
    upgradeError=Error('La base cambió entre el inventario y la apertura; se abortó la actualización por seguridad.');
    try{event.target.transaction.abort()}catch{}
   };
   request.onerror=()=>reject(upgradeError||request.error||Error('No se pudo abrir la base existente en modo seguro.'));
   request.onsuccess=()=>{
    if(upgradeError){request.result.close();reject(upgradeError);return}
    const db=request.result;
    if(!db.objectStoreNames.contains(STORE_NAME)){db.close();resolve({status:'store-absent',database:{name:DATABASE_NAME,version:db.version},records:[],keys:[]});return}
    let tx;
    try{tx=db.transaction(STORE_NAME,'readonly')}catch(error){db.close();reject(error);return}
    const store=tx.objectStore(STORE_NAME),keysRequest=store.getAllKeys(),valuesRequest=store.getAll();
    let keys,values,requestError=null;
    keysRequest.onerror=()=>{requestError=keysRequest.error};
    valuesRequest.onerror=()=>{requestError=valuesRequest.error};
    keysRequest.onsuccess=()=>{keys=keysRequest.result};
    valuesRequest.onsuccess=()=>{values=valuesRequest.result};
    tx.oncomplete=()=>{
     db.close();
     if(requestError){reject(requestError);return}
     const pairs=keys.map((key,index)=>({key,value:values[index]}));
     resolve({status:'read',database:{name:DATABASE_NAME,version:db.version},records:pairs,keys});
    };
    tx.onabort=()=>{db.close();reject(tx.error||requestError||Error('La transacción de lectura se abortó.'))};
    tx.onerror=()=>{};
   };
  }).catch(reject);
 });
}
function extractComparable(raw){
 if(typeof raw!=='string')return null;
 try{
  const parsed=JSON.parse(raw);
  if(!parsed||typeof parsed!=='object')return null;
  const fields=['library','sessions','routines','measurements','photos','plans'];
  const counts={};for(const field of fields)counts[field]=Array.isArray(parsed[field])?parsed[field].length:null;
  const ids={};for(const field of fields)ids[field]=Array.isArray(parsed[field])?parsed[field].map(x=>x?.id).filter(x=>typeof x==='string'):null;
  return {counts,ids,activeSession:!!parsed.activeSession,lastRoutine:parsed.lastRoutine??null,lastDay:parsed.lastDay??null};
 }catch{return null}
}
function buildComparison(candidates){
 const summaries=candidates.map(candidate=>{
  const raw=candidate.record?.raw??candidate.value;
  const comparable=extractComparable(raw);
  return {source:candidate.source,key:candidate.key??null,revision:candidate.record?.revision??null,savedAt:candidate.record?.savedAt??null,parseable:!!comparable,counts:comparable?.counts??null,hasActiveSession:comparable?.activeSession??null};
 });
 const pairs=[];
 for(let i=0;i<summaries.length;i++)for(let j=i+1;j<summaries.length;j++){
  const a=summaries[i],b=summaries[j];
  if(a.counts&&b.counts){
   const differences={};for(const field of Object.keys(a.counts))differences[field]=a.counts[field]===null||b.counts[field]===null?null:b.counts[field]-a.counts[field];
   pairs.push({a:a.source+':'+(a.key??''),b:b.source+':'+(b.key??''),countDeltaBMinusA:differences});
  }
 }
 return {method:'descriptive-only; no candidate is ranked, selected, restored or modified',summaries,pairwiseCountDeltas:pairs};
}
export async function collectForensicSnapshot({indexedDB,localStorage,sessionStorage,crypto:cryptoApi=globalThis.crypto,now=()=>new Date().toISOString()}){
 if(!indexedDB||typeof indexedDB.databases!=='function')throw Error('Este navegador no permite inventariar IndexedDB con databases(); no se abrirá la base para evitar crearla.');
 if(!cryptoApi?.subtle)throw Error('SHA-256 no está disponible en este contexto seguro; no se generará una exportación sin hashes.');
 const beforeStorage=readStorageSnapshot(localStorage,sessionStorage);
 const beforeDatabases=(await indexedDB.databases()).map(x=>({name:x.name,version:x.version})).sort((a,b)=>String(a.name).localeCompare(String(b.name)));
 const dbResult=await readExistingDatabase(indexedDB);
 const candidates=[];
 for(const item of dbResult.records||[]){
  const key=await encodeForensicValue(item.key);
  const record=await encodeForensicValue(item.value);
  const recordHash=await sha256(record,cryptoApi);
  const value=item.value;
  candidates.push({source:'indexedDB',key,record,revision:value&&typeof value==='object'?(value.revision??null):null,savedAt:value&&typeof value==='object'?(value.savedAt??null):null,sha256:recordHash});
 }
 const requestedKeyStatus=REQUESTED_KEYS.map(key=>({key,present:(dbResult.records||[]).some(item=>item.key===key)}));
 for(const [source,snapshot] of [['localStorage',beforeStorage.localStorage],['sessionStorage',beforeStorage.sessionStorage]]){
  if(snapshot.available&&snapshot.value!==null)candidates.push({source,key:'gymlog_db',value:snapshot.value,sha256:await sha256(snapshot.value,cryptoApi)});
 }
 const afterStorage=readStorageSnapshot(localStorage,sessionStorage);
 const afterDatabases=(await indexedDB.databases()).map(x=>({name:x.name,version:x.version})).sort((a,b)=>String(a.name).localeCompare(String(b.name)));
 const storageUnchanged=stableStringify(beforeStorage)===stableStringify(afterStorage);
 const databaseCatalogUnchanged=stableStringify(beforeDatabases)===stableStringify(afterDatabases);
 const comparison=buildComparison(candidates);
 const bundle={
  format:'GYMLOG-FORENSIC-READONLY-V1',
  exportedAt:now(),
  origin:globalThis.location?.origin??null,
  applicationPath:globalThis.location?.pathname??null,
  guarantees:{noWritesRequested:true,indexedDBTransactionMode:'readonly',indexedDBOperations:['databases','open-existing-version','getAllKeys','getAll'],localStorageOperations:['getItem'],sessionStorageOperations:['getItem'],serviceWorkerRegistration:false,cacheStorageAccess:false,normalGymLogStartup:false,restoreOrMigration:false},
  integrity:{storageValuesUnchangedDuringCollection:storageUnchanged,databaseCatalogUnchangedDuringCollection:databaseCatalogUnchanged,concurrentExternalWritesCannotBeRuledOut:true},
  indexedDB:{status:dbResult.status,database:dbResult.database,store:STORE_NAME,requestedKeyStatus,allKeys:await Promise.all((dbResult.keys||[]).map(k=>encodeForensicValue(k))),recordCount:candidates.filter(x=>x.source==='indexedDB').length},
  candidates
 };
 return {bundle,comparison,integrity:bundle.integrity};
}
