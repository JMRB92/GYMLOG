import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const sw=readFileSync(new URL('../sw.js',import.meta.url),'utf8');
const script=[...html.matchAll(/<script>([\\s\\S]*?)<\\/script>/g)].map(match=>match[1]).find(source=>source.includes('function openGymStore('));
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
});
test('si faltan current pero quedan copias, no se crea una partida nueva',()=>{
 assert.match(script,/if\(!existing&&indexedBackups\.length\)[\\s\\S]*?return false/);
 assert.match(script,/const brandNew=!existing&&legacyRaw===null&&indexedBackups\.length===0/);
 assert.match(script,/if\(brandNew\)\{persistedRaw=null;return true\}/);
});
test('la recuperación ofrece exportar las copias exactas sin restaurarlas',()=>{
 assert.match(script,/gymlog-recovery-bundle/);
 assert.match(script,/gymlog-recovery-candidate/);
 assert.match(script,/Descargar todas las copias detectadas/);
 assert.match(script,/No se ejecuta ninguna restauración/);
});
test('las actualizaciones de arranque conservan copia antes de normalizar current',()=>{
 assert.match(script,/const backup=existing\?!!imported\|\|normalized!==existing\.raw/);
 assert.match(script,/const snapshot=existing\?\(checked\?undefined:existing\.raw\)/);
});
test('la caché PWA se actualiza sin borrar cachés de otras aplicaciones',()=>{
 assert.match(html,/GYM LOG 3\.007/);
 assert.match(html,/Versión 3\.007/);
 assert.match(sw,/gymlog-production-v3\.007-forensic-backup-guard-r1/);
 assert.match(sw,/k\.startsWith\('gymlog-production-'\)/);
 assert.doesNotMatch(sw,/caches\.delete\([^)]*\)/);
});
test('GYM LOG no ejecuta borrados generales de almacenamiento',()=>{
 assert.doesNotMatch(script,/indexedDB\.deleteDatabase\s*\(/);
 assert.doesNotMatch(script,/localStorage\.clear\s*\(/);
 assert.doesNotMatch(script,/sessionStorage\.clear\s*\(/);
});
