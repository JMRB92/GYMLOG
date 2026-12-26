import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const source=readFileSync(new URL("../js/concurrent-merge.js",import.meta.url),"utf8");
const sandbox={};
vm.runInNewContext(source,sandbox);
const merge=sandbox.GymLogConcurrentMerge.mergeConcurrentGymData;
const raw=value=>JSON.stringify(value);
const plain=value=>JSON.parse(JSON.stringify(value));
test("ediciones en rutinas diferentes se fusionan sin perder cambios",()=>{
 const base={routines:[{id:"r1",name:"A"},{id:"r2",name:"B"}]};
 const local={routines:[{id:"r1",name:"A local"},{id:"r2",name:"B"}]};
 const remote={routines:[{id:"r1",name:"A"},{id:"r2",name:"B remoto"}]};
 const result=merge(raw(base),raw(local),raw(remote));
 assert.equal(result.ok,true);
 assert.deepEqual(plain(result.data.routines),[{id:"r1",name:"A local"},{id:"r2",name:"B remoto"}]);
});
test("cambios en ejercicios diferentes de la misma rutina se fusionan",()=>{
 const base={routines:[{id:"r1",days:[{id:"d1",exercises:[{id:"e1",notes:""},{id:"e2",notes:""}]}]}]};
 const local=structuredClone(base),remote=structuredClone(base);
 local.routines[0].days[0].exercises[0].notes="nota local";
 remote.routines[0].days[0].exercises[1].notes="nota remota";
 const result=merge(raw(base),raw(local),raw(remote));
 assert.equal(result.ok,true);
 assert.deepEqual(plain(result.data.routines[0].days[0].exercises.map(x=>x.notes)),["nota local","nota remota"]);
});
test("cambios en series distintas del mismo ejercicio se fusionan",()=>{
 const base={sessions:[{id:"s1",exercises:[{id:"e1",sets:[{id:"set1",weight:10,reps:10},{id:"set2",weight:12,reps:8}]}]}]};
 const local=structuredClone(base),remote=structuredClone(base);
 local.sessions[0].exercises[0].sets[0].weight=11;
 remote.sessions[0].exercises[0].sets[1].reps=9;
 const result=merge(raw(base),raw(local),raw(remote));
 assert.equal(result.ok,true);
 assert.deepEqual(plain(result.data.sessions[0].exercises[0].sets),[{id:"set1",weight:11,reps:10},{id:"set2",weight:12,reps:9}]);
});
test("el mismo campo modificado de forma diferente produce conflicto",()=>{
 const base={routines:[{id:"r1",name:"Base"}]};
 const local={routines:[{id:"r1",name:"Local"}]};
 const remote={routines:[{id:"r1",name:"Remoto"}]};
 const result=merge(raw(base),raw(local),raw(remote));
 assert.equal(result.ok,false);
 assert.ok(result.conflicts.some(x=>x.path.includes("name")));
});
test("mismo conjunto modificado con distinto peso no se sobrescribe",()=>{
 const base={sessions:[{id:"s1",exercises:[{id:"e1",sets:[{id:"set1",weight:10,reps:10}]}]}]};
 const local=structuredClone(base),remote=structuredClone(base);
 local.sessions[0].exercises[0].sets[0].weight=12;
 remote.sessions[0].exercises[0].sets[0].weight=14;
 const result=merge(raw(base),raw(local),raw(remote));
 assert.equal(result.ok,false);
 assert.ok(result.conflicts.some(x=>x.path.includes("weight")));
});
test("eliminación en una pestaña se conserva si la otra no modificó el registro",()=>{
 const base={routines:[{id:"r1",name:"A"},{id:"r2",name:"B"}]};
 const local={routines:[{id:"r2",name:"B"}]};
 const remote={routines:[{id:"r1",name:"A"},{id:"r2",name:"B remoto"}]};
 const result=merge(raw(base),raw(local),raw(remote));
 assert.equal(result.ok,true);
 assert.deepEqual(plain(result.data.routines),[{id:"r2",name:"B remoto"}]);
});
test("eliminación frente a modificación concurrente queda en conflicto",()=>{
 const base={routines:[{id:"r1",name:"A"}]};
 const local={routines:[]};
 const remote={routines:[{id:"r1",name:"A editada"}]};
 const result=merge(raw(base),raw(local),raw(remote));
 assert.equal(result.ok,false);
 assert.ok(result.conflicts.some(x=>x.path.includes("r1")));
});
test("reordenamientos diferentes en ambas pestañas quedan en conflicto",()=>{
 const base={routines:[{id:"r1",name:"A"},{id:"r2",name:"B"},{id:"r3",name:"C"}]};
 const local={routines:[{id:"r2",name:"B"},{id:"r1",name:"A"},{id:"r3",name:"C"}]};
 const remote={routines:[{id:"r1",name:"A"},{id:"r3",name:"C"},{id:"r2",name:"B"}]};
 const result=merge(raw(base),raw(local),raw(remote));
 assert.equal(result.ok,false);
 assert.ok(result.conflicts.some(x=>x.path.endsWith("[order]")));
});
test("dos eliminaciones independientes se fusionan usando sus tombstones",()=>{
 const base={sessions:[{id:"s1"},{id:"s2"}],trash:[]};
 const local={sessions:[{id:"s2"}],trash:[{kind:"session",item:{id:"s1"},deletedAt:"2026-01-01"}]};
 const remote={sessions:[{id:"s1"}],trash:[{kind:"session",item:{id:"s2"},deletedAt:"2026-01-02"}]};
 const result=merge(raw(base),raw(local),raw(remote));
 assert.equal(result.ok,true);
 assert.deepEqual(plain(result.data.sessions),[]);
 assert.equal(result.data.trash.length,2);
});
test("sin base verificable no se intenta fusionar",()=>{
 const result=merge(null,raw({routines:[]}),raw({routines:[]}));
 assert.equal(result.ok,false);
});
