import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const html=read('index.html');
const sw=read('sw.js');
const manifest=JSON.parse(read('manifest.webmanifest'));
const title=html.match(/<title>GYM LOG ([0-9.]+)<\\/title>/)?.[1];
const header=html.match(/class="version-tag" aria-label="Versión ([0-9.]+)">v([0-9.]+)<\\/div>/);
const cache=sw.match(/const CACHE='([^']+)'/)?.[1];

test('HTML, cabecera, manifiesto y caché PWA comparten versión 3.012',()=>{
 assert.equal(title,'3.012');
 assert.deepEqual(header?.slice(1),['3.012','3.012']);
 assert.equal(manifest.name,'GYM LOG 3.012');
 assert.equal(manifest.version,'3.012');
 assert.match(cache,/^gymlog-production-v3\\.012-[a-z0-9-]+-r1-webp-qr$/);
});
test('el Service Worker precarga las URLs versionadas exactas del HTML',()=>{
 assert.ok(html.includes('manifest.webmanifest?v=3.012'));
 assert.ok(html.includes('js/stretching.js?v=3.012'));
 assert.ok(sw.includes('./manifest.webmanifest?v=3.012'));
 assert.ok(sw.includes('./js/stretching.js?v=3.012'));
 assert.ok(sw.includes('./css/ui.css?v=visual-fixes-3.012'));
});
test('la actualización no borra cachés ni accede a almacenamiento de usuario',()=>{
 assert.ok(!sw.includes('caches.delete('));
 assert.ok(!sw.includes('cache.delete('));
 assert.doesNotMatch(sw,/\\b(?:indexedDB|localStorage|sessionStorage)\\s*\\./i);
});
