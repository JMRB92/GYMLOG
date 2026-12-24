(()=>{'use strict';
const status=(m)=>{let n=document.getElementById('gymlog-forensic-status');if(!n){n=document.createElement('div');n.id='gymlog-forensic-status';n.style.cssText='position:fixed;z-index:2147483647;inset:auto 10px 10px 10px;background:#17212b;color:#fff;padding:14px;border:2px solid #6b9;border-radius:12px;font:14px/1.45 system-ui;max-height:45vh;overflow:auto';document.body.append(n)}n.textContent=m};
const enc=new TextEncoder(),hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
const b64=b=>{let s='';for(let i=0;i<b.length;i+=0x8000)s+=String.fromCharCode(...b.subarray(i,i+0x8000));return btoa(s)};
async function value(v,seen=new WeakMap(),p='$'){
 if(v===null||typeof v==='string'||typeof v==='boolean')return v;
 if(typeof v==='number')return Number.isFinite(v)?v:{$type:'Number',value:String(v)};
 if(typeof v==='undefined')return {$type:'Undefined'};
 if(typeof v==='bigint')return {$type:'BigInt',value:String(v)};
 if(v instanceof Date)return {$type:'Date',value:v.toISOString()};
 if(v instanceof Blob)return {$type:'Blob',mimeType:v.type,size:v.size,base64:b64(new Uint8Array(await v.arrayBuffer()))};
 if(v instanceof ArrayBuffer)return {$type:'ArrayBuffer',base64:b64(new Uint8Array(v))};
 if(ArrayBuffer.isView(v))return {$type:v.constructor.name,base64:b64(new Uint8Array(v.buffer,v.byteOffset,v.byteLength))};
 if(seen.has(v))return {$ref:seen.get(v)};seen.set(v,p);
 if(Array.isArray(v)){let a=[];for(let i=0;i<v.length;i++)a.push(await value(v[i],seen,p+'['+i+']'));return a}
 if(v instanceof Map){let a=[],i=0;for(const [k,x] of v)a.push([await value(k,seen,p+'.k'+i),await value(x,seen,p+'.v'+i++)]);return {$type:'Map',entries:a}}
 if(v instanceof Set){let a=[],i=0;for(const x of v)a.push(await value(x,seen,p+'.s'+i++));return {$type:'Set',values:a}}
 let o={};for(const k of Object.keys(v))o[k]=await value(v[k],seen,p+'.'+k);return o
}
const parse=(raw)=>{if(typeof raw!=='string')return null;try{let x=JSON.parse(raw),f=['library','sessions','routines','measurements','photos','plans'],c={};for(const k of f)c[k]=Array.isArray(x?.[k])?x[k].length:null;return c}catch{return null}};
function readDB(idb){return new Promise((resolve,reject)=>{idb.databases().then(list=>{let meta=list.find(x=>x.name==='gymlog-v2-production');if(!meta){resolve({status:'absent-not-opened',records:[],version:null});return}
 let req=idb.open(meta.name,meta.version),up=false;req.onupgradeneeded=e=>{up=true;try{e.target.transaction.abort()}catch{}};
 req.onerror=()=>reject(Error(up?'La base cambió; apertura abortada.':req.error?.message||'No se pudo abrir la base.'));
 req.onsuccess=()=>{let db=req.result;if(up){db.close();reject(Error('Actualización inesperada abortada.'));return}
 if(!db.objectStoreNames.contains('records')){db.close();resolve({status:'store-absent',records:[],version:db.version});return}
 let tx=db.transaction('records','readonly'),s=tx.objectStore('records'),kr=s.getAllKeys(),vr=s.getAll();tx.oncomplete=()=>{db.close();resolve({status:'read',version:meta.version,records:kr.result.map((k,i)=>({key:k,value:vr.result[i]}))})};tx.onabort=()=>{db.close();reject(tx.error||Error('Lectura abortada'))}
 };
 }).catch(reject)})}
async function run(){
 if(location.origin!=='https://jmrb92.github.io'||!location.pathname.startsWith('/GYMLOG/'))throw Error('Abre GYM LOG en Chrome con el perfil original.');
 if(!indexedDB||typeof indexedDB.databases!=='function')throw Error('Este Chrome no permite inventariar IndexedDB; no se ha abierto ninguna base.');
 if(!crypto?.subtle)throw Error('SHA-256 no disponible; no se ha leído la base.');
 status('Comprobando almacenamiento existente…');
 const beforeLS=localStorage.getItem('gymlog_db'),beforeSS=sessionStorage.getItem('gymlog_db'),beforeDB=(await indexedDB.databases()).map(x=>({name:x.name,version:x.version})).sort((a,b)=>String(a.name).localeCompare(String(b.name)));
 const db=await readDB(indexedDB),items=[];
 for(const r of db.records){const record=await value(r.value),key=await value(r.key),sha256=hex(await crypto.subtle.digest('SHA-256',enc.encode(JSON.stringify(record))));items.push({source:'indexedDB',key,record,revision:r.value?.revision??null,savedAt:r.value?.savedAt??null,sha256})}
 for(const [source,v] of [['localStorage',beforeLS],['sessionStorage',beforeSS]])if(v!==null)items.push({source,key:'gymlog_db',value:v,sha256:hex(await crypto.subtle.digest('SHA-256',enc.encode(v)))});
 const afterLS=localStorage.getItem('gymlog_db'),afterSS=sessionStorage.getItem('gymlog_db'),afterDB=(await indexedDB.databases()).map(x=>({name:x.name,version:x.version})).sort((a,b)=>String(a.name).localeCompare(String(b.name)));
 const unchanged=beforeLS===afterLS&&beforeSS===afterSS&&JSON.stringify(beforeDB)===JSON.stringify(afterDB);
 const summaries=items.map(x=>({source:x.source,key:x.key,revision:x.revision??null,savedAt:x.savedAt??null,counts:parse(x.record?.raw??x.value)}));
 const bundle={format:'GYMLOG-FORENSIC-ANDROID-READONLY-V1',exportedAt:new Date().toISOString(),origin:location.origin,path:location.pathname,indexedDB:{status:db.status,version:db.version,store:'records',recordCount:items.filter(x=>x.source==='indexedDB').length,keys:items.filter(x=>x.source==='indexedDB').map(x=>x.key)},integrity:{storageValuesUnchangedDuringCollection:unchanged,concurrentExternalWritesCannotBeRuledOut:true},guarantees:{indexedDBTransaction:'readonly',operations:['databases','open-existing-version','getAllKeys','getAll','localStorage.getItem','sessionStorage.getItem'],noCacheStorageAccess:true,noServiceWorkerAccess:true,noWritesRequested:true},candidates:items};
 const report={method:'descriptive only; no copy selected or restored',summaries};
 const stamp=new Date().toISOString().replace(/[:.]/g,'-');
 const save=(data,name)=>{let u=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),5000)};
 save(bundle,'gymlog-forensic-android-'+stamp+'.json');save(report,'gymlog-forensic-report-'+stamp+'.json');
 status('Exportación terminada. Descarga los dos JSON. Estado observado: '+db.status+'. Registros: '+items.filter(x=>x.source==='indexedDB').length+'. Valores locales sin cambios durante la lectura: '+unchanged+'. No se ha restaurado nada.');
}
run().catch(e=>status('Proceso detenido sin restaurar ni escribir datos: '+(e?.message||String(e))));
})();