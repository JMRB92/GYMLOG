import {readFile} from 'node:fs/promises';
import test from 'node:test';
import assert from 'node:assert/strict';

const routines=JSON.parse(await readFile(new URL('../data/routines.json',import.meta.url),'utf8'));

test('Torso-pierna oficial tiene 24 ejercicios y distribución de brazos y gemelos',()=>{
 const routine=routines.find(item=>item.name==='Torso-pierna 4 días');
 assert.ok(routine);
 assert.equal(routine.days.reduce((sum,day)=>sum+day.exercises.length,0),24);
 const [torsoA,legsA,torsoB,legsB]=routine.days;
 assert.ok(torsoA.exercises.some(e=>e.name==='Curl martillo'));
 assert.ok(torsoA.exercises.some(e=>/tríceps/i.test(e.name)));
 assert.ok(torsoB.exercises.some(e=>/Fondos en paralelas/i.test(e.name)));
 assert.ok(torsoB.exercises.some(e=>/Dominadas/i.test(e.name)));
 for(const day of [legsA,legsB]){
  assert.match(day.exercises[0].name,/Sentadilla/);
  assert.ok(day.exercises.some(e=>/Elevación de talones/i.test(e.name)));
 }
 assert.ok(!torsoA.exercises.some(e=>e.name==='Jalón al pecho'));
 assert.ok(!torsoB.exercises.some(e=>e.name==='Press de banca inclinado'));
 for(const day of routine.days)for(const e of day.exercises){
  assert.ok(Number(e.targetRir)>=1&&Number(e.targetRir)<=3, e.name);
  assert.ok(Number(e.rest)>=60,e.name);
 }
});

test('Pierna protagonista 5 días cubre los cinco enfoques solicitados con prescripciones variadas',()=>{
 const routine=routines.find(item=>item.name==='Pierna protagonista 5 días');
 assert.ok(routine);
 assert.equal(routine.days.length,5);
 assert.match(routine.days[0].name,/Glúteo e isquios/);
 assert.match(routine.days[1].name,/Espalda y bíceps/);
 assert.equal(routine.days[1].exercises.filter(e=>/bíceps|martillo/i.test(e.name)).length,2);
 assert.ok(!routine.days[1].exercises.some(e=>/elevación lateral/i.test(e.name)));
 assert.match(routine.days[2].name,/Cuádriceps y gemelos/);
 assert.match(routine.days[2].exercises[0].name,/Sentadilla/);
 assert.ok(routine.days[2].exercises.some(e=>/talones/i.test(e.name)));
 assert.match(routine.days[3].name,/Hombro, pecho y tríceps/);
 assert.ok(routine.days[3].exercises.some(e=>e.name==='Press de banca'));
 assert.ok(routine.days[3].exercises.some(e=>/Aperturas en máquina/i.test(e.name)));
 assert.match(routine.days[4].name,/Pierna completa ligera/);
 assert.ok(routine.days[4].exercises.some(e=>/talones/i.test(e.name)));
 assert.ok(routine.days.flatMap(d=>d.exercises).some(e=>e.reps==='6–8'));
 assert.ok(routine.days.flatMap(d=>d.exercises).some(e=>e.reps==='15–20'));
});
test('las rutinas oficiales no exponen notas de producción ni el precio no configurado de PRO',async()=>{
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
 assert.doesNotMatch(html,/r\.sourceNotes\?\s*\`<p class="small muted"><b>Notas:/);
 assert.doesNotMatch(html,/Precio:<\/strong>\s*no configurado/i);
 assert.match(html,/1 rutina oficial PRO disponible actualmente/);
 assert.match(html,/"gl-official-10":"Pierna protagonista 5 días"/);
 assert.match(html,/function routineLogo\(r\)\{\s*return dobleJRank\(r\)>0\?/);
 assert.doesNotMatch(html,/GYM LOG PRO.*width="30" height="30"/);
 assert.match(html,/Filtros activos:/);
 assert.match(html,/Limpiar filtros/);
 assert.match(html,/items\.length\?pager\(\):''/);
});


test('la rutina PRO bloqueada abre una vista previa con aviso y candados, sin exponer prescripciones',async()=>{
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
 assert.match(html,/function viewTemplate\(r,locked=false\)/);
 const start=html.indexOf('function viewTemplate(r,locked=false)');
 const end=html.indexOf('\\n// Lector XLSX ligero',start);
 const view=html.slice(start,end);
 assert.match(view,/Vista previa de GYM LOG PRO/);
 assert.match(view,/gl-pro-locked-exercise/);
 assert.match(view,/Contenido PRO/);
 assert.match(view,/data-go="pro"/);
 assert.match(html,/viewTemplate\(r,!!\(r\?\.proOnly&&readStored\('gymlog_pro_active'\)!=='1'\)\)/);
 assert.match(html,/La descarga PDF de progreso está disponible gratis y no requiere PRO/);
 assert.match(html,/Código de activación PRO/);
 assert.match(html,/class="gl-pro-activate"/);
});
