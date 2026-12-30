import {test} from 'node:test';import {readFile} from 'node:fs/promises';import assert from 'node:assert/strict';await import('../js/exchange.js');const E=globalThis.GymExchange;
test('CSV comillas, saltos y separador',()=>{assert.equal(E.csvParse('a,b\r\n"hola, mundo","a""b"\r\n')[0].b,'a"b');assert.throws(()=>E.csvParse('a,b\n"x,y'));assert.equal(E.csvParse('a;b\n1;2')[0].b,'2')});
test('Hevy importa unidades y deduplica identificadores',async()=>{const csv='title,start_time,end_time,exercise_title,set_index,set_type,weight_kg,reps,distance_km,duration_seconds,rpe\nA,"5 Jan 2026, 17:00","5 Jan 2026, 18:00",Press,0,normal,60,10,,,8';const x=await E.importCsv(csv,'','',[]);assert.equal(x.sessions[0].weightUnit,'kg');assert.equal(x.sessions[0].exercises[0].sets[0].weight,60);assert.equal(E.mergeById(x.sessions,(await E.importCsv(csv,'','',[])).sessions).length,1)});
test('Strong exige unidad y conserva calentamiento',async()=>{const csv='Date,Workout Name,Exercise Name,Set Order,Weight,Reps,Distance,Seconds\n2026-01-05 17:00:00,A,Press,W,30,10,,';await assert.rejects(E.importCsv(csv,'','km'));const x=await E.importCsv(csv,'lb','km');assert.equal(x.sessions[0].exercises[0].sets[0].type,'warmup');assert.equal(x.sessions[0].weightUnit,'lb')});
test('Exportación CSV sin fórmulas, XLSX ZIP y PDF real',()=>{const rows=[['=1+1','España',2]];assert.match(E.csv(rows),/'=1\+1/);assert.deepEqual([...E.xlsx(rows).slice(0,4)],[80,75,3,4]);assert.equal(new TextDecoder().decode(E.pdf(['Prueba']).slice(0,8)),'%PDF-1.4')});
test('Una importación modificada se señala como conflicto, no se descarta como repetida',()=>{const a={id:'a',weightUnit:'kg',exercises:[{name:'Press',sets:[{weight:60,reps:10}]}]},b={...a,exercises:[{name:'Press',sets:[{weight:65,reps:10}]}]};assert.equal(E.reviewImport([a],[a]).same.length,1);assert.equal(E.reviewImport([a],[b]).conflicts.length,1);assert.equal(E.reviewImport([],[a],['a']).fresh.length,0);assert.equal(E.reviewImport([],[a]).fresh.length,1)});
await import('../js/stats.js');await import('../js/personal.js');test('Exportación selectiva de rutinas, estadísticas y medidas, sin fotos',()=>{const db={photos:[{data:'PRIVATE'}],measurements:[{date:'2026-11-29',values:{weight:80,fat:20}}],routines:[{name:'Plan',days:[{name:'Día',exercises:[{name:'Press',sets:3}]}]}],sessions:[{status:'completed',completedAt:'2026-11-29T12:00:00Z',exercises:[]}]};for(const scope of ['routines','statistics','measurements']){const rows=E.scopedRows(scope,db,globalThis.GymStats,globalThis.GymPersonal);assert.equal(rows.length,2);assert.ok(!JSON.stringify(rows).includes('PRIVATE'))}assert.equal(E.scopedRows('measurements',db,globalThis.GymStats,globalThis.GymPersonal)[1].at(-1),64)});
test('Exportación Coach por deportista sin mezclar informes',()=>{const session={status:'completed',completedAt:'2026-11-29T12:00:00Z',routineNameSnapshot:'Solo A',exercises:[]},db={sessions:[],coachReports:[{athleteId:'A',session},{athleteId:'B',session:{...session,routineNameSnapshot:'PRIVADO B'}}],exportAthleteId:'A'};const rows=E.scopedRows('coach',db,globalThis.GymStats,globalThis.GymPersonal);assert.equal(rows.length,2);assert.equal(rows[1][1],'Solo A');assert.ok(!JSON.stringify(rows).includes('PRIVADO B'));assert.equal(E.scopedRows('records',db,globalThis.GymStats,globalThis.GymPersonal).length,1)});
test('Alfa 14: cambios de bloques, inicio o agrupación externa generan conflictos',()=>{const a={id:'a',startedAt:'2026-01-01',exercises:[{name:'Press',sets:[{weight:60,reps:10,externalSuperset:'a',blocks:[{reps:2}]}]}]};for(const change of [b=>b.startedAt='2026-01-02',b=>b.exercises[0].sets[0].externalSuperset='b',b=>b.exercises[0].sets[0].blocks[0].reps=3]){const b=structuredClone(a);change(b);assert.equal(E.reviewImport([a],[b]).conflicts.length,1)}});

test('Alfa 28: resolución manual conserva originales y evita colisiones',()=>{const E=globalThis.GymExchange,original={id:'a',exercises:[]},changed={id:'a',exercises:[{id:'e'}]},review={fresh:[{id:'b'}],conflicts:[changed]};const result=E.resolveImport(review,['a'],[original],['a-conflict-1']);assert.equal(result[1].id,'a-conflict-2');assert.equal(result[1].importConflictOf,'a');assert.deepEqual(original.exercises,[]);assert.equal(E.resolveImport(review,[],[original]).length,1)});

test('Alfa 28: una copia de conflicto idéntica no vuelve a importarse',()=>{const E=globalThis.GymExchange,a={id:'a',weightUnit:'kg',exercises:[{name:'Press',sets:[{weight:50}]}]},b={...a,exercises:[{name:'Press',sets:[{weight:60}]}]},copy={...b,id:'a-conflict-1',importConflictOf:'a'};const r=E.reviewImport([a,copy],[b]);assert.equal(r.conflicts.length,0);assert.equal(r.same.length,1)});

test('Exportación completa conserva historial, sesiones, series y datos auxiliares sin mutar el origen',()=>{const source={version:1,library:[{id:'ex1',name:'Press'}],routines:[{id:'r1',name:'Rutina editada',days:[{id:'d1',name:'Día 1',exercises:[{id:'e1',exerciseId:'ex1',sets:4,reps:'8-10'}]}]}],sessions:[{id:'s1',status:'completed',startedAt:'2026-12-01T10:00:00Z',completedAt:'2026-12-01T11:00:00Z',exercises:[{id:'se1',name:'Press',sets:[{id:'set1',weight:60,reps:9,completed:true}]}]}],measurements:[{date:'2026-12-01',values:{weight:80}}],settings:{unit:'kg'},trash:[{kind:'session',item:{id:'old'}}]};const before=JSON.stringify(source),out=E.fullBackup(source,{profile:{weight:80}},'2026-12-02T00:00:00.000Z');assert.equal(out.format,'gymlog-backup');assert.equal(out.routines[0].name,'Rutina editada');assert.equal(out.sessions[0].exercises[0].sets[0].reps,9);assert.equal(out.sessions[0].completedAt,'2026-12-01T11:00:00Z');assert.equal(out.trash[0].item.id,'old');assert.equal(out.nutrition.profile.weight,80);assert.equal(JSON.stringify(source),before)});
test('Exportación individual conserva rutina completa y solo catálogo de ejercicios vinculados',()=>{const routine={id:'r1',name:'Rutina personalizada',days:[{id:'d1',name:'Día A',exercises:[{id:'e1',exerciseId:'custom1',name:'Press modificado',sets:4,reps:'8-12',rest:90}]}]};const library=[{id:'custom1',name:'Press modificado',isCustom:true},{id:'unused',name:'No exportar'}];const out=E.routinePackage(routine,library,'2026-12-02T00:00:00.000Z');assert.equal(out.format,'gymlog-routine');assert.equal(out.version,2);assert.equal(out.routine.days[0].exercises[0].reps,'8-12');assert.deepEqual(out.library,[library[0]]);assert.notEqual(out.routine,routine);assert.throws(()=>E.routinePackage(null,library))});

test('Importación completa aditiva conserva los registros existentes y añade IDs nuevos',()=>{
 const current={library:[{id:'ex1',name:'Original'}],routines:[{id:'r1',name:'Rutina original'}],sessions:[{id:'s1',notes:'No tocar'}],measurements:[{id:'m1',date:'2026-01-01',values:{weight:80}}],photos:[{id:'p1',date:'2026-01-01',data:'original'}],settings:{unit:'kg'},trash:[{kind:'session',item:{id:'deleted'}}],activeSession:{id:'active'}};
 const incoming={format:'gymlog-backup',library:[{id:'ex1',name:'CAMBIADO'},{id:'ex2',name:'Nuevo'}],routines:[{id:'r1',name:'CAMBIADA'},{id:'r2',name:'Nueva'}],sessions:[{id:'s1',notes:'CAMBIADO'},{id:'s2',notes:'Nueva'}],measurements:[{id:'m1',date:'2026-01-01',values:{weight:99}},{id:'m2',date:'2026-02-01',values:{weight:79}}],photos:[{id:'p1',date:'2026-01-01',data:'alterada'},{id:'p2',date:'2026-02-01',data:'nueva'}]};
 const before=JSON.stringify(current),out=E.safeMergeFullBackup(current,incoming);
 assert.equal(JSON.stringify(current),before);
 assert.equal(out.sessions.find(x=>x.id==='s1').notes,'No tocar');
 assert.equal(out.routines.find(x=>x.id==='r1').name,'Rutina original');
 assert.equal(out.library.find(x=>x.id==='ex1').name,'Original');
 assert.equal(out.sessions.length,2);assert.equal(out.routines.length,2);assert.equal(out.library.length,2);
 assert.equal(out.measurements.find(x=>x.id==='m1').values.weight,80);
 assert.equal(out.photos.find(x=>x.id==='p1').data,'original');
 assert.equal(out.settings.unit,'kg');assert.equal(out.trash[0].item.id,'deleted');assert.equal(out.activeSession.id,'active');
});
test('Importación completa rechaza formato, colecciones e IDs inválidos',()=>{
 assert.throws(()=>E.safeMergeFullBackup({library:[],routines:[],sessions:[]},{format:'gymlog-routine'}));
 assert.throws(()=>E.safeMergeFullBackup({library:[],routines:[],sessions:[]},{format:'gymlog-backup',library:[{id:'x'},{id:'x'}],routines:[],sessions:[]}));
 assert.throws(()=>E.safeMergeFullBackup({library:[],routines:[],sessions:[]},{format:'gymlog-backup',library:'mal',routines:[],sessions:[]}));
});
test('Más → Mis datos ofrece exportar e importar copia completa',async()=>{
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
 const start=html.indexOf('function exchangeView(){'),end=html.indexOf('function bodyChart()',start);
 assert.ok(start>=0&&end>start);const view=html.slice(start,end);
 assert.ok(view.includes('data-action="export-all-data"'));
 assert.ok(view.includes('data-action="import-full-backup"'));
 assert.ok(view.includes('id="fullBackupImportFile"'));
 assert.ok(view.includes('data-action="export-one-routine"'));
 assert.ok(html.includes('async function importFullBackupSafely('));
 const importStart=html.indexOf('async function importFullBackupSafely('),importEnd=html.indexOf('\\nfunction ',importStart);
 const importer=html.slice(importStart,importEnd>importStart?importEnd:html.length);
 assert.ok(importer.includes("store.put(record,'current')"));
 assert.ok(!importer.includes("backup-"));
 assert.ok(!importer.includes('save('));
});


test('Mis datos mantiene las tres tarjetas visibles y carga exchange.js versionado',async()=>{
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
 const start=html.indexOf('function compactPresentation(main,'),end=html.indexOf('\nfunction ',start);
 assert.ok(start>=0&&end>start);
 const compact=html.slice(start,end);
 assert.ok(!compact.includes("['goals','coach','exchange','settings']"));
 assert.ok(html.includes('<script src="js/exchange.js?v=3.016"></script>'));
 assert.ok(html.includes('aria-label="Versión 3.016"'));
});

test('fullBackup genera una copia completa serializable con formato, datos y nutrición',()=>{
 const source={library:[{id:'ex-1',name:'Press banca'}],routines:[{id:'rt-1',name:'Rutina sintética'}],sessions:[{id:'ss-1',date:'2026-01-02',exercises:[{exerciseId:'ex-1',sets:[{weight:50,reps:8}]}]}],measurements:[{id:'m-1',weight:80}],photos:[{id:'ph-1',date:'2026-01-02',dataUrl:'data:image/png;base64,c3ludGhldGlj'}],settings:{theme:'dark'},trash:[{id:'trash-1'}]};
 const nutrition={entries:[{id:'nut-1',date:'2026-01-02',kcal:2100}],goals:{kcal:2200}};
 const exportedAt='2026-12-30T12:00:00.000Z';
 const backup=E.fullBackup(source,nutrition,exportedAt);
 assert.equal(backup.format,'gymlog-backup');
 assert.equal(backup.exportedAt,exportedAt);
 assert.deepEqual(backup.library,source.library);
 assert.deepEqual(backup.routines,source.routines);
 assert.deepEqual(backup.sessions,source.sessions);
 assert.deepEqual(backup.measurements,source.measurements);
 assert.deepEqual(backup.photos,source.photos);
 assert.deepEqual(backup.settings,source.settings);
 assert.deepEqual(backup.trash,source.trash);
 assert.deepEqual(backup.nutrition,nutrition);
 const serialized=JSON.stringify(backup);
 const downloadedFilePayload=JSON.parse(serialized);
 assert.deepEqual(downloadedFilePayload,backup);
 assert.equal(downloadedFilePayload.nutrition.entries[0].kcal,2100);
 assert.notEqual(backup,source,'la exportación no debe reutilizar el objeto vivo');
 assert.throws(()=>E.fullBackup(null,nutrition,exportedAt));
});
