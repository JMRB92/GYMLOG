import {readFileSync} from 'node:fs';
async function runTests(html){
 const results=[];const check=(name,c)=>{if(!c)throw Error('FALLO: '+name);results.push(name)};
 const script=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]).find(x=>x.includes('function openGymStore('));if(!script)throw Error('Script principal ausente');new Function(script);check('Sintaxis completa',true);
 // Adaptador de IndexedDB simulado: las transacciones se serializan y los abortos no alteran el almacén.
 function fakeDB(){
  let records=new Map(),tail=Promise.resolve(),fail=false;
  const connection={close(){},transaction(){
   let resolveTail;const predecessor=tail;tail=new Promise(r=>resolveTail=r);
   let state,pending=0,aborted=false,finished=false;
   const tx={error:null,abort(){aborted=true;},objectStore(){return {get(key){return request(()=>state.get(key))},put(value,key){return request(()=>{if(fail){fail=false;tx.error=Error('cuota');tx.abort();return}state.set(key,JSON.parse(JSON.stringify(value)))})}}}};
   function request(fn){const req={};pending++;predecessor.then(()=>{if(!state)state=new Map(records);if(!aborted){req.result=fn();if(!aborted)req.onsuccess?.()}pending--;if(!pending&&!finished){finished=true;if(aborted)tx.onabort?.();else{records=state;tx.oncomplete?.()}resolveTail()}});return req}
   return tx;
  }};
  return {connection,fail(){fail=true},raw:key=>records.get(key),factory:{open(){const req={result:connection};Promise.resolve().then(()=>req.onsuccess?.());return req}}};
 }
 const first=script.indexOf('function openGymStore('),last=script.indexOf('function showStorageRecovery()',first);
 const core=script.slice(first,last);
 const fixture={version:1,library:[{id:'ex1',name:'Press'}],routines:[{id:'r1',name:'Personal',days:[{id:'d1',exercises:[]}]}],sessions:[{id:'s1',status:'completed',exercises:[{exerciseId:'ex1',sets:[{weight:60,reps:12,completed:true}]}]}],activeSession:{id:'a1',status:'active'},settings:{unit:'kg'}};
 function harness(sim,legacy){
  const localStorage={getItem(){return legacy},setItem(){throw Error('No debe tocar LocalStorage')}};
  const document={body:{inert:false},getElementById(){return null}};
  return new Function('indexedDB','localStorage','document','alert','console',`let db,timer={running:false,end:0,remaining:120};const seed=()=>db={library:[],routines:[],sessions:[],settings:{}};const normalizeDatabase=()=>{};const getRemaining=()=>timer.running?Math.max(0,(timer.end-Date.now())/1000):timer.remaining;const sessionStorage={getItem:()=>null};${core};return {load,save,readGymState,commitGymState,validateGymData,timerFromRecord,moveToTrash,restoreFromTrash,get db(){return db},get revision(){return storeRevision},get problem(){return storageProblem},get failed(){return failedRaw},get timer(){return timer}}`)(sim.factory,localStorage,document,()=>{},{error(){}});
 }
 let sim=fakeDB(),raw=JSON.stringify(fixture),a=harness(sim,raw);
 check('Migración del historial, peso, rutina y sesión pendiente',await a.load()&&a.db.sessions[0].exercises[0].sets[0].weight===60&&a.db.routines[0].id==='r1'&&a.db.activeSession.id==='a1'&&sim.raw('current').revision===1);
 let b=harness(sim,raw);check('Segunda apertura conserva datos sin duplicar sin escritura innecesaria',await b.load()&&b.db.sessions.length===1&&b.revision===1);
 a.db.sessions.push({id:'stale'});check('Pestaña obsoleta no sobrescribe nueva revisión',!await a.save()&&!JSON.parse(sim.raw('current').raw).sessions.some(x=>x.id==='stale'));
 b.db.sessions.push({id:'s2'});sim.fail();check('Cuota agotada aborta sin perder versión persistida',!await b.save()&&sim.raw('current').revision===2&&JSON.parse(sim.raw('current').raw).sessions.length===1&&JSON.parse(b.failed).sessions.length===2);
 check('Reintento tras fallo de escritura',await b.save()&&JSON.parse(sim.raw('current').raw).sessions.length===2);
 const previous=sim.raw('current');check('Copia previa a operación delicada',await b.save(true)&&sim.raw('backup-1').revision===previous.revision);
 for(let i=0;i<8;i++){if(!await b.save(true))throw Error('backup')}
 check('Cinco copias internas rotatorias',Array.from({length:5},(_,i)=>sim.raw('backup-'+i)).every(Boolean)&&new Set(Array.from({length:5},(_,i)=>sim.raw('backup-'+i).revision)).size===5);
 const d=JSON.parse(raw);
 check('Enviar entrenamiento a papelera preserva series',b.moveToTrash(d,'session','s1')&&d.sessions.length===0&&d.trash[0].item.exercises[0].sets[0].weight===60);
 check('Restauración de sesión sin duplicación',b.restoreFromTrash(d,'session','s1')&&d.sessions.length===1&&d.trash.length===0&&!b.restoreFromTrash(d,'session','s1'));
 check('Papelera de rutinas personales',b.moveToTrash(d,'routine','r1')&&b.restoreFromTrash(d,'routine','r1')&&d.routines.length===1);
 d.routines[0].isTemplate=true;check('Plantilla oficial protegida',!b.moveToTrash(d,'routine','r1'));
 check('Temporizador activo tras recarga',b.timerFromRecord({running:true,end:11000,remaining:10},6000).remaining===5);
 check('Temporizador expirado sin negativos',b.timerFromRecord({running:true,end:1000,remaining:10},6000).remaining===0);
 check('Temporizador pausado conserva tiempo',b.timerFromRecord({running:false,end:1000,remaining:42},6000).remaining===42);
 check('Temporizador inválido recupera valor seguro',b.timerFromRecord({running:true,end:'mal',remaining:-1},6000).remaining===120);
 b.timer.running=true;b.timer.end=Date.now()+90000;check('Temporizador guardado junto con el estado',await b.save()&&JSON.parse(sim.raw('current').raw).restTimer.running);
 const reopened=harness(sim,raw);check('Recarga real del modelo de sesión y temporizador',await reopened.load()&&reopened.timer.running&&reopened.timer.remaining>0&&reopened.db.sessions.length===2);
 sim=fakeDB();a=harness(sim,'{malformed');check('JSON legado dañado no se sobrescribe',!await a.load()&&!sim.raw('current'));
 sim=fakeDB();a=harness(sim,JSON.stringify({library:[],routines:[]}));check('Estructura incompleta bloqueada',!await a.load()&&!sim.raw('current'));
 sim=fakeDB();a=harness(sim,null);check('Instalación nueva',await a.load()&&a.db.sessions.length===0);
 const move=script.slice(script.indexOf("else if(a==='move-session-ex')"),script.indexOf("else if(a==='remove-session-ex')"));
 const db={activeSession:{exercises:[{id:"a"},{id:"b"}]},routines:[{days:[{exercises:[{id:"a"},{id:"b"}]}]}]};
 await new Function("db","b","a","save","render","return (async()=>{if(false){}"+move+"})()")(db,{dataset:{ex:"a",dir:"1"}},"move-session-ex",async()=>true,()=>{});
 check('Reordenar sesión no modifica la rutina original',db.activeSession.exercises[0].id==="b"&&db.routines[0].days[0].exercises[0].id==="a");
 const guards=script.slice(script.indexOf('function hasCompletedSets('),script.indexOf("let page='home'"));
 const g=new Function(guards+';return {hasCompletedSets,canRemoveLastSet}')();
 check('Conserva protección de series completadas',!g.canRemoveLastSet({sets:[{}, {completed:true}]})&&g.hasCompletedSets({sets:[{completed:true}]})&&g.canRemoveLastSet({sets:[{completed:true},{completed:false}]}));
 const diagnosticStart=script.indexOf('async function collectReadOnlyStorageSnapshot()');
 const diagnosticEnd=script.indexOf('async function downloadStorageDiagnostic()',diagnosticStart);
 const diagnostic=script.slice(diagnosticStart,diagnosticEnd);
 check('Diagnóstico enumera solo bases IndexedDB ya existentes',diagnostic.includes('indexedDB.databases()')&&diagnostic.includes("indexedDB.open(info.name)")&&!diagnostic.includes('indexedDB.open()'));
 check('Diagnóstico lee todos los stores en modo readonly',diagnostic.includes("connection.transaction(storeName,'readonly')")&&diagnostic.includes('getAllKeys()')&&diagnostic.includes('getAll()'));
 check('Diagnóstico inventaría localStorage y sessionStorage',diagnostic.includes('readStorage(localStorage)')&&diagnostic.includes('readStorage(sessionStorage)'));
 check('Diagnóstico no contiene operaciones destructivas',!/(\.delete\s*\(|\.clear\s*\(|\.put\s*\(|\.add\s*\()/.test(diagnostic)&&!diagnostic.includes("'readwrite'"));
 check('Exportación advierte sobre datos y fotografías privadas',script.includes('fotografías privadas')&&script.includes('gymlog-diagnostico-almacenamiento-'));
 check('Acceso al diagnóstico desde Mis datos',html.includes('data-action="storage-diagnostic"')&&script.includes("a==='storage-diagnostic'"));
 return results;
}
const results=await runTests(readFileSync(new URL('../index.html',import.meta.url),'utf8'));
for(const r of results) console.log('OK '+r);
console.log(results.length+' pruebas superadas');
