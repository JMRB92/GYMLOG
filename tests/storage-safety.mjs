import {readFileSync} from 'node:fs';
async function runTests(html){
 const results=[];const check=(name,c)=>{if(!c)throw Error('FALLO: '+name);results.push(name)};
 const script=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]).find(x=>x.includes('function openGymStore('));if(!script)throw Error('Script principal ausente');new Function(script);check('Sintaxis completa',true);
 // Adaptador de IndexedDB simulado: las transacciones se serializan y los abortos no alteran el almacén.
 function fakeDB(initiallyExists=true){
  let records=new Map(),tail=Promise.resolve(),fail=false,exists=initiallyExists;
  const connection={objectStoreNames:{contains(name){return name==='records'},length:1},createObjectStore(){return {}},close(){},transaction(){
   let resolveTail;const predecessor=tail;tail=new Promise(r=>resolveTail=r);
   let state,pending=0,aborted=false,finished=false;
   const tx={error:null,abort(){aborted=true;},objectStore(){return {get(key){return request(()=>state.get(key))},getAllKeys(){return request(()=>[...state.keys()])},put(value,key){return request(()=>{if(fail){fail=false;tx.error=Error('cuota');tx.abort();return}state.set(key,JSON.parse(JSON.stringify(value)))})}}}};
   function request(fn){const req={};pending++;predecessor.then(()=>{if(!state)state=new Map(records);if(!aborted){req.result=fn();if(!aborted)req.onsuccess?.()}pending--;if(!pending&&!finished){finished=true;if(aborted)tx.onabort?.();else{records=state;tx.oncomplete?.()}resolveTail()}});return req}
   return tx;
  }};
  const factory={
   async databases(){return exists?[{name:'gymlog-v2-production'}]:[]},
   open(name,version){
    const req={result:connection,transaction:{abort(){req.aborted=true}}};
    if(!exists&&version===1){exists=true;Promise.resolve().then(()=>{req.onupgradeneeded?.();if(!req.aborted)req.onsuccess?.()})}
    else Promise.resolve().then(()=>req.onsuccess?.());
    return req;
   }
  };
  return {connection,fail(){fail=true},raw:key=>records.get(key),seed(key,value){records.set(key,JSON.parse(JSON.stringify(value)))},snapshot(){return JSON.stringify([...records.entries()].sort(([a],[b])=>a.localeCompare(b)))},hasDB:()=>exists,factory};
 }
 const first=script.indexOf('const GYM_STORAGE_IDENTITY_KEY='),last=script.indexOf('function showStorageRecovery()',first);
 const core=script.slice(first,last);
 const fixture={version:1,library:[{id:'ex1',name:'Press'}],routines:[{id:'r1',name:'Personal',days:[{id:'d1',exercises:[]}]}],sessions:[{id:'s1',status:'completed',exercises:[{exerciseId:'ex1',sets:[{weight:60,reps:12,completed:true}]}]}],activeSession:{id:'a1',status:'active'},settings:{unit:'kg'},trash:[]};
 function harness(sim,legacy,sessionLegacy=null){
  class Storage{
   constructor(value){this.values=new Map();if(value!==null)this.values.set('gymlog_db',value)}
   getItem(key){return this.values.has(key)?this.values.get(key):null}
   setItem(key,value){this.values.set(key,String(value))}
   removeItem(key){this.values.delete(key)}
   clear(){this.values.clear()}
   snapshot(){return JSON.stringify([...this.values.entries()].sort(([a],[b])=>a.localeCompare(b)))}
  }
  const localStorage=new Storage(legacy),sessionStorage=new Storage(sessionLegacy);
  const document={body:{inert:false},getElementById(){return null}};
  const app=new Function('indexedDB','localStorage','sessionStorage','Storage','document','alert','console',`let db,timer={running:false,end:0,remaining:120};const seed=()=>db={library:[],routines:[],sessions:[],settings:{}};const normalizeDatabase=()=>{};const getRemaining=()=>timer.running?Math.max(0,(timer.end-Date.now())/1000):timer.remaining;const readStored=key=>localStorage.getItem(key);const writeStored=(key,value)=>{localStorage.setItem(key,value);return localStorage.getItem(key)===value};const removeStored=key=>{localStorage.removeItem(key);return localStorage.getItem(key)===null};const protectedRoutineOverlayKey='gymlog_protected_routines_v1';const window={localStorage};${core};return {load,save,readGymState,commitGymState,redactInternalPhotos,validateGymData,timerFromRecord,moveToTrash,restoreFromTrash,applyProtectedRoutineOverlay,saveProtectedRoutineOverlay,get db(){return db},get revision(){return storeRevision},get problem(){return storageProblem},get failed(){return failedRaw},get timer(){return timer},get readOnly(){return recoveryReadOnly},get routineBaseline(){return recoveryProtectedRoutinesBaseline},saveProtectedRoutineOverlay}`)(sim.factory,localStorage,sessionStorage,Storage,document,()=>{},{error(){}});
  return {app,localStorage,sessionStorage};
 }
 const raw=JSON.stringify(fixture);
 let sim=fakeDB(),base={raw,revision:1,savedAt:'2026-12-25T00:00:00.000Z'};sim.seed('current',base);for(let i=0;i<5;i++)sim.seed('backup-'+i,{...base,revision:i+2});sim.seed('before-release-v3',{...base,revision:9});sim.seed('backupIndex',{slots:5});
 const legacyData={...fixture,sessions:[...fixture.sessions,{id:'legacy-session',status:'completed',exercises:[]}]};
 const legacyRaw=JSON.stringify(legacyData),beforeDb=sim.snapshot();
 let legacyHarness=harness(sim,legacyRaw),legacyBefore=legacyHarness.localStorage.snapshot();
 const legacyLoaded=await legacyHarness.app.load(),legacyReadOnly=legacyHarness.app.readOnly,legacyCurrentIntact=!JSON.parse(sim.raw('current').raw).sessions.some(x=>x.id==='legacy-session'),legacyDbIntact=sim.snapshot()===beforeDb;
 if(!(legacyLoaded&&legacyReadOnly&&legacyCurrentIntact&&legacyDbIntact))console.log('Diagnóstico legacy protegido',{legacyLoaded,legacyReadOnly,legacyCurrentIntact,legacyDbIntact,problem:legacyHarness.app.problem});
 check('Datos legacy detectados sin migrarse a IndexedDB',legacyLoaded&&legacyReadOnly&&legacyCurrentIntact&&legacyDbIntact);
 const sessionOnly=harness(sim,null,legacyRaw),sessionBefore=sessionOnly.sessionStorage.snapshot(),sessionDbBefore=sim.snapshot();
 check('Datos legacy en SessionStorage tampoco se migran',await sessionOnly.app.load()&&sessionOnly.app.readOnly&&sessionOnly.sessionStorage.getItem('gymlog_db')===legacyRaw&&sessionOnly.sessionStorage.snapshot()===sessionBefore&&sim.snapshot()===sessionDbBefore);

 check('LocalStorage legacy permanece byte por byte intacto',legacyHarness.localStorage.snapshot()===legacyBefore&&legacyHarness.localStorage.getItem('gymlog_db')===legacyRaw);
 check('El historial actual sigue visible sin mezclar el origen legacy',legacyHarness.app.db.sessions.length===1&&legacyHarness.app.db.sessions[0].id==='s1');
 check('La lectura de LocalStorage sigue permitida en modo protegido',legacyHarness.localStorage.getItem('gymlog_db')===legacyRaw);
 for(const action of [()=>legacyHarness.localStorage.setItem('x','y'),()=>legacyHarness.localStorage.removeItem('gymlog_db'),()=>legacyHarness.localStorage.clear(),()=>legacyHarness.sessionStorage.setItem('x','y'),()=>legacyHarness.sessionStorage.removeItem('x'),()=>legacyHarness.sessionStorage.clear(),()=>sim.connection.transaction('records','readwrite')]){
  let blocked=false;try{action()}catch{blocked=true}if(!blocked)throw Error('Se permitió una escritura en modo de recuperación');
 }
 check('LocalStorage y SessionStorage bloquean setItem, removeItem y clear',legacyHarness.localStorage.snapshot()===legacyBefore&&legacyHarness.sessionStorage.snapshot()==='[]');
 check('IndexedDB bloquea transacciones readwrite y permite readonly',(()=>{let blocked=false;try{sim.connection.transaction('records','readwrite')}catch{blocked=true}return blocked&&!!sim.connection.transaction('records','readonly')&&sim.snapshot()===beforeDb})());
 let redactBlocked=false;try{await legacyHarness.app.redactInternalPhotos(sim.connection,1)}catch{redactBlocked=true}
 check('redactInternalPhotos queda bloqueada antes de abrir una transacción',redactBlocked&&sim.snapshot()===beforeDb);
 const protectedSaveResult=await legacyHarness.app.save(),protectedDbIntact=sim.snapshot()===beforeDb;
 if(protectedSaveResult||!protectedDbIntact)console.log('Diagnóstico save protegido',{protectedSaveResult,protectedDbIntact,readOnly:legacyHarness.app.readOnly,routineBaseline:legacyHarness.app.routineBaseline,routines:legacyHarness.app.db.routines});
 check('save no altera current ni las copias durante recuperación',!protectedSaveResult&&protectedDbIntact);
 sim=fakeDB();sim.seed('current',base);sim.seed('release-v3-checked',true);let normal=harness(sim,null),a=normal.app,normalLoaded=await a.load();if(!normalLoaded)throw Error('Arranque normal falló: '+a.problem);check('Arranque normal conserva la base actual',!a.readOnly&&a.db.sessions.length===1);
 let b=harness(sim,null).app;const secondLoaded=await b.load();if(!(secondLoaded&&b.db.sessions.length===1&&b.revision===1&&sim.raw('current').revision===1))throw Error('Segunda apertura: loaded='+secondLoaded+', sessions='+b.db.sessions.length+', revision='+b.revision+', stored='+sim.raw('current')?.revision+', problem='+b.problem);check('Segunda apertura conserva datos sin reescribir',true);
 b.db.sessions.push({id:'s2'});check('Nueva pestaña guarda una revisión nueva',await b.save()&&sim.raw('current').revision===2&&JSON.parse(sim.raw('current').raw).sessions.length===2);
 a.db.sessions.push({id:'stale'});check('Pestaña obsoleta no sobrescribe nueva revisión',!await a.save()&&!JSON.parse(sim.raw('current').raw).sessions.some(x=>x.id==='stale'));
 b.db.sessions.push({id:'s3'});sim.fail();check('Cuota agotada aborta sin perder versión persistida',!await b.save()&&sim.raw('current').revision===2&&JSON.parse(sim.raw('current').raw).sessions.length===2&&JSON.parse(b.failed).sessions.length===3);
 check('Reintento tras fallo de escritura',await b.save()&&JSON.parse(sim.raw('current').raw).sessions.length===3);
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
 const reopened=harness(sim,null).app;check('Recarga real del modelo de sesión y temporizador',await reopened.load()&&reopened.timer.running&&reopened.timer.remaining>0&&reopened.db.sessions.length===3);
 sim=fakeDB();a=harness(sim,'{malformed');check('JSON legado dañado no se sobrescribe',!await a.app.load()&&!sim.raw('current'));
 sim=fakeDB();a=harness(sim,JSON.stringify({library:[],routines:[]}));check('Estructura incompleta bloqueada',!await a.app.load()&&!sim.raw('current'));
 sim=fakeDB(false);a=harness(sim,null).app;check('Instalación nueva crea solo su propia base vacía',await a.load()&&a.db.sessions.length===0&&sim.hasDB());
 sim=fakeDB(false);a=harness(sim,raw).app;check('Datos legacy sin base actual bloquean creación y migración',!await a.load()&&!sim.hasDB()&&a.problem.includes('no existe'));
 const move=script.slice(script.indexOf("else if(a==='move-session-ex')"),script.indexOf("else if(a==='remove-session-ex')"));
 const db={activeSession:{exercises:[{id:"a"},{id:"b"}]},routines:[{days:[{exercises:[{id:"a"},{id:"b"}]}]}]};
 await new Function("db","b","a","save","render","return (async()=>{if(false){}"+move+"})()")(db,{dataset:{ex:"a",dir:"1"}},"move-session-ex",async()=>true,()=>{});
 check('Reordenar sesión no modifica la rutina original',db.activeSession.exercises[0].id==="b"&&db.routines[0].days[0].exercises[0].id==="a");
 const guards=script.slice(script.indexOf('function hasCompletedSets('),script.indexOf("let page='home'"));
 const g=new Function(guards+';return {hasCompletedSets,canRemoveLastSet}')();
 check('Conserva protección de series completadas',!g.canRemoveLastSet({sets:[{}, {completed:true}]})&&g.hasCompletedSets({sets:[{completed:true}]})&&g.canRemoveLastSet({sets:[{completed:true},{completed:false}]}));

 // Rutinas nuevas en modo protegido: escritura exclusiva en clave aislada, sin tocar current/backups.
 sim=fakeDB();
 const current={...fixture,routines:[{...fixture.routines[0],isTemplate:false}]};
 const richer={...current,sessions:[...current.sessions,{id:'backup-only-session',status:'completed',exercises:[]}]};
 const currentRecord={raw:JSON.stringify(current),revision:1,savedAt:'2026-12-20T00:00:00.000Z'};
 sim.seed('current',currentRecord);sim.seed('backup-0',{raw:JSON.stringify(richer),revision:2,savedAt:'2026-12-21T00:00:00.000Z'});
 const protectedHarness=harness(sim,null),storageBefore=sim.snapshot();
 check('Rutinas protegidas: el modo protegido se activa ante una copia más completa',await protectedHarness.app.load()&&protectedHarness.app.readOnly);
 protectedHarness.app.db.routines.push({id:'protected-routine',name:'Rutina aislada',isTemplate:false,active:true,days:[{id:'protected-day',name:'Día 1',exercises:[]}]});
 const saved=await protectedHarness.app.save(),overlay=JSON.parse(protectedHarness.localStorage.getItem('gymlog_protected_routines_v1')||'[]');
 check('Rutinas protegidas: guarda la rutina en clave separada',saved&&overlay.some(r=>r.id==='protected-routine'));
 check('Rutinas protegidas: no escribe current ni backups internos',sim.snapshot()===storageBefore);
 protectedHarness.app.db.routines=[];
 protectedHarness.app.applyProtectedRoutineOverlay();
 check('Rutinas protegidas: la rutina aislada se puede volver a cargar',protectedHarness.app.db.routines.some(r=>r.id==='protected-routine'));
 return results;
}
const results=await runTests(readFileSync(new URL('../index.html',import.meta.url),'utf8'));
for(const r of results) console.log('OK '+r);
console.log(results.length+' pruebas superadas');
