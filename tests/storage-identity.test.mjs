import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const sw=readFileSync(new URL('../sw.js',import.meta.url),'utf8');
let script='';
let cursor=0;
while((cursor=html.indexOf('<script',cursor))!==-1){
  const open=html.indexOf('>',cursor)+1;
  const close=html.indexOf('</script>',open);
  if(close<0)break;
  const candidate=html.slice(open,close);
  if(candidate.includes('function openGymStore(')){script=candidate;break;}
  cursor=close+9;
}

test('GYM LOG binds its database to the expected app and environment',()=>{
  assert.ok(script);
  assert.match(script,/app:'GYMLOG'/);
  assert.match(script,/environment:'production'/);
  assert.match(script,/database:'gymlog-v2-production'/);
  assert.match(script,/__gymlog_storage_identity__/);
});

test('GYM LOG refuses to open storage outside its own GitHub Pages path',()=>{
  assert.ok(script.includes("location.pathname!=='/GYMLOG'")&&script.includes("startsWith('/GYMLOG/')"));
  assert.match(script,/name!==GYM_STORAGE_IDENTITY\.database/);
});

test('GYM LOG blocks unknown database keys and foreign identity before writes',()=>{
  assert.match(script,/marker\.app!==GYM_STORAGE_IDENTITY\.app/);
  assert.match(script,/keys\.result\.some\(key=>!allowed\.has\(key\)\)/);
  assert.match(script,/if\(!marker&&previous\)validateGymData\(previous\.raw\)/);
});

test('GYM LOG preserves transaction revision checks and existing backups',()=>{
  for(const key of ['current','backup-0','backup-1','backup-2','backup-3','backup-4','before-release-v3'])assert.ok(script.includes("'"+key+"'"));
  assert.match(script,/previous\?\.revision\?\?0\) !== expected|previous\?\.revision\?\?0\)!==expected/);
  assert.match(script,/store\.put\(previous,'backup-'/);
});

test('GYM LOG storage guard introduces no deletion or clearing',()=>{
  assert.ok(!sw.includes('caches.delete('),'No se deben borrar cachés completas.');
  assert.ok(sw.includes('if(keys.length>=700)return false'),'Al alcanzar 700 imágenes no se deben añadir más entradas.');
  assert.ok(!sw.includes('cache.delete('),'Las entradas multimedia existentes no se expulsan al alcanzar el límite.');
  assert.doesNotMatch(script,/indexedDB\.deleteDatabase|localStorage\.clear|sessionStorage\.clear|objectStore\([^)]*\)\.clear\(/);
});

test('GYM LOG visible version and cache are advanced for the guarded release',()=>{
  assert.ok(html.includes('<title>GYM LOG 3.016</title>'));
  assert.match(html,/Versión 3\.016/);
  assert.match(sw,/gymlog-production-v3\.016-mis-datos-direct-export-r\d+-webp-qr/);
  assert.ok(sw.includes('css/ui.css?v=visual-fixes-3.016'),'El shell offline debe incluir la hoja de estilos de la misma versión.');
});

test('recovery opens only an existing database without a version upgrade or schema mutation',()=>{
  const start=html.indexOf('async function openGymStore(');
  const end=html.indexOf('function readGymStartup(',start);
  const open=html.slice(start,end);
  assert.match(open,/factory\.databases\(\)/);
  assert.match(open,/const exists=inventory\.some\(item=>item\.name===name\)/);
  assert.match(open,/exists\?factory\.open\(name\):factory\.open\(name,1\)/);
  assert.match(open,/req\.onupgradeneeded=\(\)=>\{\s*if\(exists\)/);
  assert.match(open,/if\(!d\.objectStoreNames\.contains\('records'\)\)d\.createObjectStore\('records'\)/);
  assert.match(open,/objectStoreNames\.contains\('records'\)/);
  assert.doesNotMatch(open,/objectStoreNames\.length\s*!==\s*1/);
});
test('recovery bundle remains downloadable when no candidates could be read',()=>{
  assert.match(html,/diagnostic:\{problem:storageProblem/);
  assert.match(html,/recoverBundle'\)\.disabled=false/);
  assert.match(html,/Descargar informe del error/);
});
