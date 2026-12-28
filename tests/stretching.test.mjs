import {readFile} from 'node:fs/promises';
import test from 'node:test';
import assert from 'node:assert/strict';
import '../js/stretching.js';

const Stretching=globalThis.GymStretching;

test('el catálogo contiene 40 estiramientos únicos y completos',()=>{
 assert.equal(Stretching.catalog.length,40);
 assert.equal(new Set(Stretching.catalog.map(x=>x.id)).size,40);
 assert.equal(new Set(Stretching.catalog.map(x=>x.image)).size,40);
 for(const item of Stretching.catalog){
  assert.ok(item.name);
  assert.ok(item.muscle);
  assert.ok(item.instructions);
  assert.match(item.image,/^\d{2}_[a-z0-9_]+\.webp$/);
  assert.ok(['sides','both','alternating'].includes(item.mode));
 }
});

test('el Service Worker incluye exactamente las 40 imágenes del catálogo',async()=>{
 const sw=await readFile(new URL('../sw.js',import.meta.url),'utf8');
 const paths=[...sw.matchAll(/'\.\/assets\/stretching\/([^']+\.webp)'/g)].map(match=>match[1]).sort();
 assert.deepEqual(paths,Stretching.catalog.map(item=>item.image).sort());
});

test('los tiempos unilaterales y alternos se dividen correctamente por lado',()=>{
 const unilateral=Stretching.catalog.find(x=>x.id==='cuello-lateral');
 assert.deepEqual(Stretching.phasesFor(unilateral),[
  {label:'Izquierdo',seconds:30},{label:'Derecho',seconds:30}
 ]);
 const alternating=Stretching.catalog.find(x=>x.id==='rotacion-90-90');
 assert.deepEqual(Stretching.phasesFor(alternating),[
  {label:'Lado izquierdo',seconds:30},{label:'Lado derecho',seconds:30}
 ]);
 const bilateral=Stretching.catalog.find(x=>x.id==='mariposa');
 assert.deepEqual(Stretching.phasesFor(bilateral),[{label:'Ambos lados',seconds:45}]);
});

test('las cuatro rutinas guiadas conservan secuencia y duración calculada',()=>{
 assert.equal(Stretching.routines.length,4);
 assert.deepEqual(Stretching.routines.map(r=>r.id),['cooldown-leg','cooldown-torso','cooldown-full','cooldown-pelvis']);
 assert.deepEqual(Stretching.routines.map(r=>Stretching.routineDuration(r)),[330,360,405,285]);
 assert.deepEqual(Stretching.routines[0].items,['flexor-cadera','cuadriceps-pie','isquios-sentado','figura-4','mariposa','gemelo-pared']);
 assert.deepEqual(Stretching.routines[1].items,['pecho-puerta','dorsal-pared','triceps-tras-nuca','deltoides-posterior','gato-vaca','cuello-lateral']);
 assert.deepEqual(Stretching.routines[2].items,['cuello-lateral','pecho-esquina','postura-nino','flexor-cadera','isquios-pie','gemelo-pared','respiracion-diafragmatica']);
 assert.deepEqual(Stretching.routines[3].items,['rodillas-pecho','postura-nino','mariposa','puente-gluteos','postura-cachorro','torsion-tumbado']);
});

test('la vuelta a la calma sugerida depende del día y la musculatura entrenada',()=>{
 assert.equal(Stretching.suggestRoutine({dayNameSnapshot:'Pierna'},[]),'cooldown-leg');
 assert.equal(Stretching.suggestRoutine({dayNameSnapshot:'Torso'},[]),'cooldown-torso');
 assert.equal(Stretching.suggestRoutine({routineNameSnapshot:'Torso-pierna 4 días',dayNameSnapshot:'Día B',exercises:[{group:'Espalda',sets:[{completed:true},{completed:true}]}]},[]),'cooldown-torso');
 assert.equal(Stretching.suggestRoutine({routineNameSnapshot:'Rutina general',dayNameSnapshot:'Día libre',exercises:[]},[]),'cooldown-full');
});

test('los fijados mantienen el orden de fijación y preceden al catálogo',()=>{
 const ids=['trapecio','cuello-lateral','mariposa'];
 const sorted=Stretching.sortPinned(Stretching.catalog,ids);
 assert.deepEqual(sorted.slice(0,3).map(x=>x.id),ids);
 assert.deepEqual(sorted.slice(3).map(x=>x.id),Stretching.catalog.filter(x=>!ids.includes(x.id)).map(x=>x.id));
});

test('se reutilizan fichas de movilidad existentes sin duplicarlas en el catálogo de fuerza',()=>{
 assert.equal(Stretching.catalog.find(x=>x.id==='movilidad-tobillo').existingExerciseId,'tamadu-1865');
 assert.equal(Stretching.catalog.find(x=>x.id==='rotacion-90-90').relatedExerciseId,'tamadu-1884');
 assert.ok(Stretching.existing.some(x=>x.id==='tamadu-1865'));
 assert.ok(Stretching.existing.some(x=>x.id==='tamadu-1966'));
 assert.ok(Stretching.existing.some(x=>x.id==='tamadu-1028'));
 assert.ok(Stretching.existing.some(x=>x.id==='tamadu-1884'));
 assert.match(Stretching.existing.find(x=>x.id==='tamadu-1884').detail,/no es una ficha exacta/i);
});

test('la vista avisa de seguridad y no introduce el catálogo en sesiones de fuerza',()=>{
 const html=Stretching.view({settings:{stretchingFavorites:['mariposa','trapecio']}});
 const detail=Stretching.detailView('cuello-lateral',{settings:{}});
 assert.match(detail,/Tensión suave, sin dolor\. Si duele, para\./);
 assert.ok(html.indexOf('Mariposa')<html.indexOf('Cuello lateral'));
 assert.match(html,/assets\/stretching\/01_cuello_lateral\.webp/);
 assert.doesNotMatch(html,/db\.sessions|GymStats|volume|records/i);
});

test('el botón de vuelta a la calma se ofrece después del guardado y no antes',async()=>{
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
 const finish=html.indexOf("else if(a==='finish-session')");
 const saveGuard=html.indexOf("if(!await save())",finish);
 const cooldownButton=html.indexOf("summary.append(cooldown)",finish);
 assert.ok(finish>=0&&saveGuard>finish&&cooldownButton>saveGuard);
 assert.match(html,/Añadir vuelta a la calma \(5 min\)/);
 assert.match(html,/GymStretching\.openRoutine\(cooldownId\)/);
});

test('el formato del temporizador es estable',()=>{
 assert.equal(Stretching.formatTime(0),'00:00');
 assert.equal(Stretching.formatTime(30),'00:30');
 assert.equal(Stretching.formatTime(61),'01:01');
});
