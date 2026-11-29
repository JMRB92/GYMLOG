import {readFileSync} from 'node:fs';import {test} from 'node:test';import assert from 'node:assert/strict';await import('../js/catalog.js');
const C=globalThis.GymCatalog,read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8')),m=read('data/exercises-master.json'),old=read('data/exercises-fallback.json'),r=read('data/routines.json'),lib=m.map(C.toApp);
test('Catálogo válido y 235 identificadores antiguos conservados',()=>{C.validate(m);assert.equal(m.length,353);assert.equal(m.filter(x=>!x.legacyOnly).length,350);assert.ok(old.every(x=>m.some(y=>y.id===x.id)))});
test('95 posiciones oficiales siguen resolviendo su referencia',()=>{const slots=r.slice(0,3).flatMap(x=>x.days.flatMap(d=>d.exercises));assert.equal(slots.length,95);for(const s of slots)assert.equal(C.match(s,lib)?.id,s.referenceExerciseId)});
test('Alias antiguo y búsqueda inglesa',()=>{assert.equal(C.match({name:'Press de banca con barra'},lib).id,'excel-1');assert.ok(C.search(lib[0],'barbell bench press'))});
test('No fusiona variantes o coincidencias ambiguas',()=>{assert.equal(C.match({name:'ambiguo'},[{isExcel:true,id:'a',name:'ambiguo'},{isExcel:true,id:'b',name:'ambiguo'}]),null);assert.notEqual(C.match({referenceExerciseId:'excel-1'},lib).id,C.match({referenceExerciseId:'excel-6'},lib).id)});
test('Solo once ilustraciones propias declaradas y sin URLs externas',()=>{assert.equal(m.filter(x=>C.media(x)).length,11);assert.equal(C.media({id:'excel-1',image:'https://example.com/image.png'}),'');assert.ok(lib.every(x=>!x.referenceVideoUrl&&!x.pageUrl));});
test('Rechaza identificadores duplicados y catálogo vacío',()=>{assert.throws(()=>C.validate([m[0],m[0]]));assert.throws(()=>C.validate([]))});
test('265 fichas técnicas iniciales originales',()=>assert.equal(m.filter(x=>x.instructions&&x.english&&x.pattern).length,265));

test('Los tres archivos mantienen su ID y no aparecen en la selección',()=>{for(const [a,b] of [['excel-59','excel-194'],['excel-129','excel-225'],['excel-160','excel-172']]){assert.equal(C.canonicalId(a,lib),b);assert.equal(C.match({referenceExerciseId:a},lib).id,a);assert.ok(lib.find(x=>x.id===a).legacyOnly)}});
test('Las 95 posiciones oficiales tienen ficha técnica inicial',()=>{for(const s of r.flatMap(x=>x.days.flatMap(d=>d.exercises)))assert.ok(C.match(s,lib)?.instructions)});
test('Alias archivado encuentra ficha vigente sin cambiar la identidad del historial',()=>assert.equal(C.match({name:'Curl de cable en polea baja a una mano'},lib).id,'excel-194'));

test('Las nuevas variantes poseen ID estable y descripción original',()=>{assert.equal(m.filter(x=>x.id.startsWith('gl-')).length,118);assert.ok(m.filter(x=>x.id.startsWith('gl-')).every(x=>x.instructions&&x.english))});
