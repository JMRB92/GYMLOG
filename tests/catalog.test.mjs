import {readFileSync} from 'node:fs';import {test} from 'node:test';import assert from 'node:assert/strict';await import('../js/catalog.js');
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'), C=globalThis.GymCatalog, html=read('index.html'), rows=JSON.parse(html.match(/id="embeddedCatalog">([\s\S]*?)<\/script>/)[1]), source=JSON.parse(read('data/tamadu/exercises.json')).exercises, images=JSON.parse(read('data/tamadu/ex_images.json'));
test('Catálogo completo de Tamadu, incluidas imágenes individuales y secuencias',()=>{C.validate(rows);assert.deepEqual(rows.map(x=>x.tamaduId),source.map(x=>x.id));for(const r of rows){const i=images[r.tamaduId]||{},p=i.start||i.single||i.steps?.[0];assert.equal(C.visual(r).image,p?'https://tamadu.app/'+p:'');assert.equal(r.name,source.find(x=>x.id===r.tamaduId).n.es);}});
test('No recuperar catálogos antiguos',()=>{assert.ok(!html.includes("fetch('data/exercises-master.json')"));assert.ok(!html.includes("fetch('data/exercises-fallback.json')"));assert.ok(!read('sw.js').includes('exercises-fallback.json'));});

test('Búsqueda por palabras independientes, músculos y acentos',()=>{const r={name:'Press de banca',equipment:'Barra',primary:['Pectoral mayor']};assert.ok(C.search(r,'barra pectoral préss'));assert.ok(!C.search(r,'mancuerna'));});
test('Mejoras solo entre series comparables completadas',()=>{const a={weight:60,reps:10,completed:true},b={weight:62.5,reps:11,completed:true};assert.deepEqual(C.seriesImprovement(b,a,'kg','kg'),['+2.5 kg','+1 reps']);assert.deepEqual(C.seriesImprovement(b,a,'kg','lb'),[]);assert.deepEqual(C.seriesImprovement({...b,reps:8},a,'kg','kg'),[]);assert.deepEqual(C.seriesImprovement({...b,completed:false},a,'kg','kg'),[]);});


test('Las fichas no exponen notas internas sobre borradores de ilustración IA',()=>{
 const catalogSource=read('js/catalog.js'),proMediaSource=read('js/pro-routine-media.js');
 for(const source of [catalogSource,proMediaSource]){
  assert.doesNotMatch(source,/Ilustraciones de GYM LOG generadas con IA/i);
  assert.doesNotMatch(source,/borradores pendientes de revisión/i);
  assert.doesNotMatch(source,/Ilustración anatómica genérica de GYM LOG generada con IA/i);
 }
 const visual=C.visual({id:'tamadu-1022',image:'',imageFinal:''});
 assert.equal(visual.image,'assets/review-exercises/tamadu-1022-inicio.webp');
 assert.equal(visual.end,'assets/review-exercises/tamadu-1022-final.webp');
 assert.equal(visual.source,'');
});
