import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
const training=readFileSync(new URL('../js/training.js',import.meta.url),'utf8');
const index=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const context={};
vm.runInNewContext(training,context);
const {moveDay}=context.GymTraining;
test('sube el día 2 al primer puesto conservando íntegros sus ejercicios e identificadores',()=>{
 const days=[{id:'d1',name:'Día 1',exercises:[{id:'e1'}]},{id:'d2',name:'Día 2',exercises:[{id:'e2'},{id:'e3'}]},{id:'d3',name:'Día 3',exercises:[{id:'e4'}]}];
 const next=moveDay(days,1,-1);
 assert.deepEqual(next.map(x=>x.id),['d2','d1','d3']);
 assert.deepEqual(next[0],days[1]);
 assert.deepEqual(days.map(x=>x.id),['d1','d2','d3']);
});
test('permite bajar y subir días sin cambiar el contenido de cada día',()=>{
 const days=[{id:'a',exercises:[1]},{id:'b',exercises:[2]},{id:'c',exercises:[3]}];
 assert.deepEqual(moveDay(days,0,1).map(x=>x.id),['b','a','c']);
 assert.deepEqual(moveDay(days,2,-1).map(x=>x.id),['a','c','b']);
});
test('impide salir de los límites y devuelve una copia del orden original',()=>{
 const days=[{id:'a'},{id:'b'}];
 assert.deepEqual(moveDay(days,0,-1).map(x=>x.id),['a','b']);
 assert.deepEqual(moveDay(days,1,1).map(x=>x.id),['a','b']);
 assert.notEqual(moveDay(days,0,-1),days);
});
test('el editor muestra controles para subir y bajar cada día y los conecta al motor',()=>{
 assert.ok(index.includes('data-move-day='));
 assert.ok(index.includes('GymTraining.moveDay(days,Number(btn.dataset.moveDay),Number(btn.dataset.direction))'));
});
