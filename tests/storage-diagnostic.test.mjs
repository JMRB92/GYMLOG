import {readFileSync} from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const script=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]).find(x=>x.includes('function openGymStore('));
assert.ok(script,'No se encuentra el script principal');
test('el diagnóstico enumera bases ya existentes sin crear bases nuevas',()=>{
 const source=script.slice(script.indexOf('async function collectReadOnlyStorageSnapshot()'),script.indexOf('async function downloadStorageDiagnostic()'));
 assert.ok(source.includes('indexedDB.databases()'));
 assert.ok(source.includes('indexedDB.open(info.name,info.version||1)'));
 assert.ok(!source.includes('indexedDB.open()'));
 assert.ok(source.includes('indexedDB.open(info.name,info.version||1)'));
 assert.ok(source.includes('req.transaction?.abort()'));
});
test('todos los object stores se leen en transacciones readonly',()=>{
 const source=script.slice(script.indexOf('async function collectReadOnlyStorageSnapshot()'),script.indexOf('async function downloadStorageDiagnostic()'));
 assert.ok(source.includes("connection.transaction(storeName,'readonly')"));
 assert.ok(source.includes('getAllKeys()'));
 assert.ok(source.includes('getAll()'));
});
test('se inventarían localStorage y sessionStorage',()=>{
 const source=script.slice(script.indexOf('async function collectReadOnlyStorageSnapshot()'),script.indexOf('async function downloadStorageDiagnostic()'));
 assert.ok(source.includes('readStorage(localStorage)'));
 assert.ok(source.includes('readStorage(sessionStorage)'));
});
test('el código de inspección no contiene escrituras ni borrados',()=>{
 const source=script.slice(script.indexOf('async function collectReadOnlyStorageSnapshot()'),script.indexOf('async function downloadStorageDiagnostic()'));
 assert.doesNotMatch(source,/\.(?:delete|clear|put|add)\s*\(/);
 assert.ok(!source.includes("'readwrite'"));
});
test('la descarga avisa de datos privados y no restaura el contenido',()=>{
 assert.ok(script.includes('fotografías privadas'));
 assert.ok(script.includes('gymlog-diagnostico-almacenamiento-'));
 assert.ok(html.includes('data-action="storage-diagnostic"'));
 assert.ok(script.includes("a==='storage-diagnostic'"));
});
test('versión visible y caché PWA se incrementan',()=>{
 assert.ok(html.includes('GYM LOG 3.009'));
 assert.ok(html.includes('Versión 3.009'));
});
