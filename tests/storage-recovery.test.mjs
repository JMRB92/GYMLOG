import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const sw=readFileSync(new URL('../sw.js',import.meta.url),'utf8');
let script='';
let cursor=0;
while((cursor=html.indexOf('<script',cursor))!==-1){
 const open=html.indexOf('>',cursor)+1;
 const close=html.indexOf('</script>',open);
 if(close<0)break;
 const candidate=html.slice(open,close);
 if(candidate.includes('function openGymStore(')){script=candidate;break}
 cursor=close+9;
}
assert.ok(script,'No se encuentra el script principal de GYM LOG');
test('el arranque inspecciona current, las cinco copias y before-release-v3 en solo lectura',()=>{
 const source=script.slice(script.indexOf('function readGymStartup('),script.indexOf('function recoveryContainsAdditionalData('));
 for(const key of ['current','backup-0','backup-1','backup-2','backup-3','backup-4','before-release-v3'])assert.ok(source.includes("'"+key+"'"),'Falta inspeccionar '+key);
 assert.ok(source.includes("transaction('records','readonly')"));
 assert.ok(!source.includes("'readwrite'"));
});
test('una copia con sesiones, rutinas u otros registros adicionales bloquea el arranque normal',()=>{
 const start=script.indexOf('function recoveryContainsAdditionalData(');
 const end=script.indexOf('function readGymState(',start);
 assert.ok(start>=0&&end>start,'No se encuentra el comparador de copias');
 const compare=vm.runInNewContext('('+script.slice(start,end).trim()+')');
 assert.equal(compare(JSON.stringify({sessions:[{id:'old-session'}]}),{sessions:[]}),true);
 assert.equal(compare(JSON.stringify({routines:[{id:'old-routine'}]}),{routines:[]}),true);
 assert.equal(compare(JSON.stringify({sessions:[{id:'same'}]}),{sessions:[{id:'same'}]}),false);
 const current={sessions:[{id:'same',exercises:[{id:'ex',sets:[{id:'set-1',weight:10,reps:10}]}]}]};
 assert.equal(compare(JSON.stringify({sessions:[{id:'same',exercises:[{id:'ex',sets:[{id:'set-1',weight:10,reps:10},{id:'set-2',weight:12,reps:8}]}]}]}),current),true);
 assert.equal(compare(JSON.stringify({sessions:[{id:'same',exercises:[{id:'ex',sets:[{id:'set-1',weight:12,reps:10}]}]}]}),current),true);
 assert.equal(compare(JSON.stringify({sessions:[{id:'same',notes:'conflicting note'}]}),{sessions:[{id:'same',notes:'original note'}]}),true);
 assert.equal(compare(JSON.stringify({sessions:[{id:'same',exercises:[{id:'ex',sets:[{id:'set-1',weight:10,reps:10}]}]}]}),current),false);
 const ordered={sessions:[{id:'same',exercises:[{id:'ex-1'},{id:'ex-2'}]}]};
 assert.equal(compare(JSON.stringify({sessions:[{id:'same',exercises:[{id:'ex-2'},{id:'ex-1'}]}]}),ordered),true);
});
test('si faltan current pero quedan copias, no se crea una partida nueva',()=>{
 assert.ok(script.includes('if(!existing&&indexedBackups.length)'));
 assert.ok(script.includes('const brandNew=!existing&&legacyRaw===null&&indexedBackups.length===0'));
 assert.ok(script.includes('if(brandNew){persistedRaw=null;return true}'));
});
test('la recuperación ofrece exportar las copias exactas sin restaurarlas',()=>{
 assert.ok(script.includes('gymlog-recovery-bundle'));
 assert.ok(script.includes('gymlog-recovery-candidate'));
 assert.ok(script.includes('Descargar todas las copias detectadas'));
 assert.ok(script.includes('No se ejecuta ninguna restauración'));
});
test('las actualizaciones de arranque conservan copia antes de normalizar current',()=>{
 assert.ok(script.includes('const backup=existing?!!imported||normalized!==existing.raw'));
 assert.ok(script.includes('const snapshot=existing?(checked?undefined:existing.raw)'));
});
test('la caché PWA se actualiza sin borrar cachés de otras aplicaciones',()=>{
 assert.ok(html.includes('GYM LOG 3.016'));
 assert.ok(html.includes('Versión 3.016'));
 assert.ok(sw.includes("const CACHE='gymlog-production-v3.016-mis-datos-direct-export-r1-webp-qr'"));
 assert.ok(!sw.includes('caches.delete('),'La actualización no debe borrar cachés anteriores.');
 assert.ok(!/(?:indexedDB|localStorage|sessionStorage)\\s*\\.\\s*(?:open|getItem|setItem|clear|deleteDatabase|removeItem)/i.test(sw),'El Service Worker no debe tocar datos de usuario.');
});
test('las imágenes de catálogo se cachean bajo demanda y no se precargan todas al abrir',()=>{
 assert.ok(sw.includes("const DEFERRED_IMAGES=SHELL.filter(path=>path.endsWith('.webp')&&path!=='./gym-log-logo.webp'&&path!=='./assets-gymlog247-qr.webp')"));
 assert.ok(sw.includes("const CORE_SHELL=SHELL.filter(path=>!path.endsWith('.webp')||path==='./gym-log-logo.webp'||path==='./assets-gymlog247-qr.webp')"));
 assert.ok(sw.includes("cache.addAll(CORE_SHELL.map(path=>new Request(path,{cache:'reload'})))"));
 assert.ok(!sw.includes('TECHNOGYM_IMAGES'));
 assert.ok(sw.includes("url.href.startsWith(scopeUrl('./assets/'))&&url.pathname.endsWith('.webp')"));
});
test('GYM LOG no ejecuta borrados generales de almacenamiento',()=>{
 assert.ok(!script.includes('indexedDB.deleteDatabase('));
 assert.ok(!script.includes('localStorage.clear('));
 assert.ok(!script.includes('sessionStorage.clear('));
});

test('la aplicación comprueba actualizaciones al abrir, al recuperar internet y al volver al primer plano',()=>{
 assert.ok(script.includes("navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'})"));
 assert.ok(script.includes('await reg.update()'));
 assert.ok(script.includes("window.addEventListener('online'"));
 assert.ok(script.includes("window.addEventListener('focus'"));
 assert.ok(script.includes("document.addEventListener('visibilitychange'"));
});
test('el orden de días se modifica en memoria sin escribir ni borrar datos almacenados',()=>{
 assert.ok(script.includes('GymTraining.moveDay(days,Number(btn.dataset.moveDay),Number(btn.dataset.direction))'));
 assert.ok(script.includes('data-move-day='));
 assert.ok(!script.includes('localStorage.clear('));
 assert.ok(!script.includes('indexedDB.deleteDatabase('));
});

test('reordenar el día 2 al primer puesto conserva sus datos y no altera el original',()=>{
 const training=readFileSync(new URL('../js/training.js',import.meta.url),'utf8');
 const context={};
 vm.runInNewContext(training,context);
 const days=[{id:'d1',name:'Día 1',exercises:[{id:'e1'}]},{id:'d2',name:'Día 2',exercises:[{id:'e2',sets:4,reps:'8–12',notes:'conservar'}]}];
 const next=context.GymTraining.moveDay(days,1,-1);
 assert.deepEqual(next.map(day=>day.id),['d2','d1']);
 assert.deepEqual(next[0],days[1]);
 assert.deepEqual(days.map(day=>day.id),['d1','d2']);
});

test('si current parece menos completo que una copia, permite consulta protegida sin guardar ni sincronizar',()=>{
 assert.ok(script.includes("recoveryReadOnly=true"));
 assert.ok(script.includes("persistedRaw=existing.raw"));
 assert.ok(script.includes("return true;"),'El arranque debe continuar en modo de consulta');
 const saveStart=script.indexOf('async function save(');
 const saveEnd=script.indexOf('function showRecoveryReadOnlyBanner(',saveStart);
 const saveSource=script.slice(saveStart,saveEnd);
 assert.ok(saveSource.includes('if(recoveryReadOnly){showRecoveryReadOnlyBanner();if(saveProtectedRoutineOverlay())return true;if(canSaveVolatileWorkout())return true;return false;}'));
 assert.ok(script.includes('function saveProtectedRoutineOverlay'));
 assert.ok(script.includes("if(!recoveryReadOnly){await syncExternalCatalog(catalogBuild);await syncExternalTemplates(templates)}"));
 assert.ok(script.includes("Puedes consultar tu historial y utilizar las funciones permitidas."));
 assert.ok(script.includes("La importación y los cambios permanentes del historial y de las copias internas siguen bloqueados"));
 assert.ok(script.includes("window.__glRecoveryNoticeDismissed=true;notice.remove()"));
 assert.ok(script.includes("page!=='more'"));
 assert.ok(script.includes("gl-recovery-indicator"));
 assert.ok(!script.includes("document.querySelector('.app')?.prepend(banner)"));
});

test('el guardado fusiona ediciones concurrentes independientes y conserva la revisión remota',()=>{
 assert.ok(html.includes('<script src="js/concurrent-merge.js?v=1"></script>'));
 assert.ok(script.includes('GymLogConcurrentMerge?.mergeConcurrentGymData'));
 assert.ok(script.includes('raw=JSON.stringify(merged.data);expected=previous?.revision??0'));
 const start=script.indexOf('async function save('),end=script.indexOf('function showRecoveryReadOnlyBanner(',start);
 const saveSource=script.slice(start,end);
 assert.ok(saveSource.includes('persistedRaw=result.raw'));
 assert.ok(saveSource.includes('const liveRaw=JSON.stringify(db)'));
 assert.ok(saveSource.includes('mergeFn(baseRaw,liveRaw,result.raw)'));
 assert.ok(saveSource.includes('commitGymState(storeConnection,storeRevision,mergedRaw,{backup:false})'));
 assert.ok(!script.includes('Otra pestaña ha cambiado los datos. Descarga una copia y vuelve a abrir la aplicación.'));
});


test('v3.016: el entrenamiento puede iniciarse en modo protegido como sesión volátil',()=>{
 const start=script.indexOf('async function startSession('),end=script.indexOf('// R9: datos ficticios',start);
 const source=script.slice(start,end);
 assert.ok(source.includes('if(recoveryReadOnly)showRecoveryReadOnlyBanner()'));
 assert.ok(!source.includes('No se puede iniciar ni guardar un entrenamiento'));
 assert.ok(source.includes('volatileWorkoutSession=recoveryReadOnly'));
 assert.ok(source.includes("page='workout'"));
 assert.ok(source.indexOf('volatileWorkoutSession=recoveryReadOnly')<source.indexOf('await save()'));
 assert.ok(source.includes('volatileWorkoutSession=false'));
});
test('v3.016: los entrenamientos libres también se inician temporalmente sin persistencia',()=>{
 const start=script.indexOf('async function startFreeWorkout('),end=script.indexOf('async function startSession(',start);
 const source=script.slice(start,end);
 assert.ok(source.includes('volatileWorkoutSession=recoveryReadOnly'));
 assert.ok(source.includes("page='workout'"));
 assert.ok(source.includes('if(!await save())'));
});
test('v3.016: guardar una mutación de entrenamiento protegido solo confirma memoria y no entra en la cola de IndexedDB',()=>{
 const saveStart=script.indexOf('async function save('),saveEnd=script.indexOf('function showGymSaveProblem(',saveStart);
 const saveSource=script.slice(saveStart,saveEnd);
 assert.match(script,/function canSaveVolatileWorkout\(\)\{return recoveryReadOnly&&volatileWorkoutSession&&\(window\._startingSession\|\|page==='workout'\|\|page==='timer'\);\}/);
 assert.match(saveSource,/if\(recoveryReadOnly\)\{showRecoveryReadOnlyBanner\(\);if\(saveProtectedRoutineOverlay\(\)\)return true;if\(canSaveVolatileWorkout\(\)\)return true;return false;\}/);
 assert.ok(saveSource.indexOf('canSaveVolatileWorkout()')<saveSource.indexOf('gymSaveQueue.enqueue'));
 assert.ok(saveSource.includes('return false;'),'Las escrituras fuera del entrenamiento volátil deben seguir bloqueadas.');
 assert.ok(script.includes('if(!await save()){db.activeSession=previousSession'));
});
test('v3.016: finalizar o descartar una sesión volátil no la presenta como guardada',()=>{
 const finish=script.slice(script.indexOf("else if(a==='finish-session')"),script.indexOf("else if(a==='test-rest-sound')"));
 assert.ok(finish.includes('const wasVolatile=volatileWorkoutSession;volatileWorkoutSession=false;'));
 assert.ok(finish.includes('Entrenamiento finalizado · temporal'));
 assert.ok(finish.includes('se perderá al cerrar o recargar GYM LOG'));
 const discard=script.slice(script.indexOf('async function discardActiveWorkout(){'),script.indexOf('async function startFreeWorkout',script.indexOf('async function discardActiveWorkout(){')));
 assert.ok(discard.includes('db.activeSession=null'));
 assert.ok(discard.includes('volatileWorkoutSession=false'));
 assert.ok(discard.includes('if(!protectedDraft){try{await save()}catch(error)'));
 assert.ok(discard.includes('alert(protectedDraft?'));
 assert.ok(discard.includes('El historial y las copias internas permanecen intactos'));
 assert.ok(!discard.includes('save(true)'));
});
test('v3.016: descartar desde Inicio y desde el entrenamiento usa la misma acción sencilla',()=>{
 const start=script.indexOf("else if(a==='discard-session')");
 const end=script.indexOf("else if(a==='view-template')",start);
 const source=script.slice(start,end);
 assert.ok(source.includes('if(await discardActiveWorkout())render()'));
 assert.match(script,/data-action="discard-session">Descartar entrenamiento/);
});
test('v3.016: iniciar otro día de rutina en modo protegido no queda bloqueado por el modal publicitario',()=>{
 const start=script.indexOf('async function startSession(');
 const end=script.indexOf('// R9: datos ficticios',start);
 const source=script.slice(start,end);
 assert.ok(source.includes('if(!recoveryReadOnly&&!options.skipAd&&!window._startAdShownThisSession)'));
 assert.ok(source.includes('showStartAd(()=>{startSession(findRoutine(routine.id),day,{...options,skipAd:true})})'));
 assert.ok(source.includes('if(recoveryReadOnly)showRecoveryReadOnlyBanner()'));
 assert.ok(source.includes("page='workout'"));
});
test('v3.016: controllerchange puede recargar en modo protegido sin alterar el historial persistido',()=>{
 const start=script.indexOf("let controllerReloaded=false;navigator.serviceWorker.addEventListener('controllerchange'");
 const end=script.indexOf('let registrationPromise=null,lastUpdateCheck=0;',start);
 assert.ok(start>=0&&end>start,'No se encuentra el manejador de actualización PWA');
 const handler=script.slice(start,end);
 const persistedHistory=Object.freeze([
  Object.freeze({id:'historic-1',date:'2026-09-21',exercises:Object.freeze([{id:'bench',sets:Object.freeze([{weight:40,reps:10}])}])}),
  Object.freeze({id:'historic-2',date:'2026-12-19',exercises:Object.freeze([{id:'row',sets:Object.freeze([{weight:55,reps:8}])}])})
 ]);
 const before=JSON.stringify(persistedHistory);
 let listener=null,reloads=0,storageWrites=0;
 const context={
  navigator:{serviceWorker:{controller:{postMessage(){}},addEventListener(type,callback){assert.equal(type,'controllerchange');listener=callback}}},
  location:{reload(){reloads++}},
  warmImages(){},
  recoveryReadOnly:true,
  volatileWorkoutSession:true,
  persistedHistory,
  commitGymState(){storageWrites++}
 };
 vm.runInNewContext(handler,context);
 assert.equal(typeof listener,'function','Debe registrarse el evento controllerchange');
 listener();
 listener();
 assert.equal(reloads,1,'La actualización puede recargar una sola vez');
 assert.equal(storageWrites,0,'La recarga no debe guardar ni modificar registros históricos');
 assert.equal(JSON.stringify(persistedHistory),before,'El historial persistido debe permanecer idéntico');
 assert.ok(html.includes('GYM LOG 3.016'));
 assert.ok(sw.includes('gymlog-production-v3.016-mis-datos-direct-export-r1'));
 assert.ok(sw.includes('self.skipWaiting()'));
 assert.ok(sw.includes('self.clients.claim()'));
});
test('v3.016: aviso protegido discreto aparece solo en Más y se cierra con Aceptar',()=>{
 const start=script.indexOf('function showRecoveryReadOnlyBanner('),end=script.indexOf('function showStorageRecovery()',start);
 const source=script.slice(start,end);
 assert.ok(source.includes('Consulta protegida · Solo lectura'));
 assert.ok(source.includes("page!=='more'"));
 assert.ok(source.includes('gl-recovery-indicator'));
 assert.ok(source.includes("accept.textContent='Aceptar'"));
 assert.ok(source.includes('window.__glRecoveryNoticeDismissed=true;notice.remove()'));
 assert.ok(source.includes('recoveryReadOnlyReason'));
 assert.ok(source.includes('La importación y los cambios permanentes del historial y de las copias internas siguen bloqueados'));
 assert.ok(!source.includes("document.querySelector('.app')?.prepend(banner)"));
});
test('v3.016: navegación móvil muestra siete destinos sin scroll horizontal',()=>{
 const styles=readFileSync(new URL('../css/ui.css',import.meta.url),'utf8');
 const block=styles.slice(styles.indexOf('/* v3.015 — navegación inferior:'),styles.length);
 assert.match(block,/overflow-x:hidden/);
 assert.match(block,/grid-template-columns:repeat\(7,minmax\(0,1fr\)\)/);
 assert.match(block,/min-width:0/);
 assert.match(block,/#nav\.nav button/);
 assert.ok(!block.includes('overflow-x:auto'));
 const ui=readFileSync(new URL('../js/ui.js',import.meta.url),'utf8');
 assert.equal((ui.match(/\['(?:home|routines|stretching|library|progress|water|more)'/g)||[]).length,7);
});
test('v3.016: la protección de escritura y el inventario de copias siguen intactos',()=>{
 const saveStart=script.indexOf('async function save('),saveEnd=script.indexOf('function showGymSaveProblem(',saveStart);
 const saveSource=script.slice(saveStart,saveEnd);
 assert.match(saveSource,/if\(recoveryReadOnly\)\{showRecoveryReadOnlyBanner\(\);if\(saveProtectedRoutineOverlay\(\)\)return true;if\(canSaveVolatileWorkout\(\)\)return true;return false;\}/);
 for(const key of ['current','backup-0','backup-1','backup-2','backup-3','backup-4','before-release-v3'])assert.ok(script.includes("'"+key+"'"));
 assert.ok(!script.includes('indexedDB.deleteDatabase('));
 assert.ok(!script.includes('localStorage.clear('));
 assert.ok(!script.includes('sessionStorage.clear('));
});


test('v3.016: el guardado real en modo protegido no escribe historial antes ni después de controllerchange',async()=>{
 const saveStart=script.indexOf('async function save('),saveEnd=script.indexOf('function showGymSaveProblem(',saveStart);
 const saveSource=script.slice(saveStart,saveEnd);
 assert.ok(saveStart>=0&&saveEnd>saveStart,'No se encuentra la función save real');
 const guardStart=script.indexOf('function canSaveVolatileWorkout()');
 const guardEnd=script.indexOf('}',guardStart)+1;
 const guardSource=script.slice(guardStart,guardEnd);
 assert.ok(guardStart>=0&&guardEnd>guardStart,'No se encuentra el guard de sesión temporal');
 const storedHistory=Object.freeze([
  Object.freeze({id:'historic-1',date:'2026-09-21',sets:31}),
  Object.freeze({id:'historic-2',date:'2026-12-19',sets:24})
 ]);
 const before=JSON.stringify(storedHistory);
 let writes=0,reloads=0,listener=null;
 const context={
  performance:{now:()=>0},
  assertGymStorageScope(){},
  recoveryReadOnly:true,
  volatileWorkoutSession:true,
  page:'workout',
  window:{_startingSession:false},
  showRecoveryReadOnlyBanner(){},
  saveProtectedRoutineOverlay(){return false;},
  gymSaveQueue:{enqueue(){throw new Error('El guard protegido no debe entrar en la cola de escritura')}},
  commitGymState(){writes++;},
  storedHistory,
  navigator:{serviceWorker:{controller:{postMessage(){}},addEventListener(type,fn){assert.equal(type,'controllerchange');listener=fn}}},
  location:{reload(){reloads++}},
  warmImages(){},
  setTimeout(){},
  requestIdleCallback:null
 };
 const save=vm.runInNewContext('(()=>{'+guardSource+';const saveProtectedRoutineOverlay=()=>false;'+saveSource+';return save})()',context);
 assert.equal(await save(),true,'La sesión temporal activa puede seguir siendo volátil');
 const handlerStart=script.indexOf('let controllerReloaded=false;navigator.serviceWorker.addEventListener');
 const handlerEnd=script.indexOf('let registrationPromise=null,lastUpdateCheck=0;',handlerStart);
 assert.ok(handlerStart>=0&&handlerEnd>handlerStart,'No se encuentra controllerchange real');
 vm.runInNewContext(script.slice(handlerStart,handlerEnd),context);
 assert.equal(typeof listener,'function');
 listener();
 assert.equal(reloads,1,'La PWA puede recargar');
 context.volatileWorkoutSession=false;
 context.page='history';
 assert.equal(await save(),false,'Fuera de la sesión temporal, el guard protegido bloquea el guardado');
 assert.equal(writes,0,'No se debe invocar ninguna escritura persistente');
 assert.equal(JSON.stringify(storedHistory),before,'Los entrenamientos históricos deben permanecer idénticos');
});


test('modo protegido permite únicamente agua, favoritos y rutinas en claves locales aisladas',()=>{
 const start=script.indexOf('function protectedStorageWriteAllowed('),end=script.indexOf('function installRecoveryReadOnlyGuards(',start);
 assert.ok(start>=0&&end>start);
 const guard=script.slice(start,end);
 assert.match(guard,/method!=='setItem'/);
 assert.match(guard,/storage!==window\.localStorage/);
 assert.match(guard,/gymlog_nutrition_v3_alpha_meta/);
 assert.match(guard,/current\.target!==next\.target/);
 assert.match(guard,/gymlog_exercise_favorites_v1/);
 assert.match(guard,/gymlog_stretching_favorites_v1/);
 assert.match(guard,/gymlog_protected_routines_v1/);
 assert.match(guard,/r\.isTemplate!==true/);
});
