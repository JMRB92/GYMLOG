import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const files=["GYM_LOG_v1.13_prueba.html","GYM_LOG_v1.14_prueba.html","GYM_LOG_v1.15_prueba.html"];
for(const file of files){
 test(file+" queda retirado sin acceso a almacenamiento",()=>{
  const html=readFileSync(new URL("../"+file,import.meta.url),"utf8");
  assert.match(html,/Versión histórica retirada/);
  assert.match(html,/Abrir GYM LOG actual/);
  assert.doesNotMatch(html,/<script\b/i);
  assert.doesNotMatch(html,/(?:localStorage|sessionStorage|indexedDB|caches\.|serviceWorker)/i);
 });
}
