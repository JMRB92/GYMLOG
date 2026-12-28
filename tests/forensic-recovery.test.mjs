import test from "node:test";
import assert from "node:assert/strict";
import {analyzeSnapshots,parseSnapshotFile} from "../js/forensic-recovery.mjs";
const snap=(name,data)=>({name,data,meta:{kind:"json",sha256:"test-"+name}});
test("same ID with more nested exercises and sets merges without losing subrecords",()=>{
 const a=snap("A",{sessions:[{id:"s1",notes:"",exercises:[{id:"e1",name:"Press",sets:[{id:"set1",weight:10,reps:10}]}]}]});
 const b=snap("B",{sessions:[{id:"s1",notes:"nota",exercises:[{id:"e1",name:"Press",sets:[{id:"set1",weight:10,reps:10},{id:"set2",weight:12,reps:8}]}]}]});
 const r=analyzeSnapshots([a,b]);
 assert.equal(r.counts.sessions.active,1);
 assert.equal(r.entities.sessions.active[0].exercises[0].sets.length,2);
 assert.equal(r.entities.sessions.active[0].notes,"nota");
 assert.equal(r.conflicts.length,0);
});
test("same set ID with different weight remains a conflict with both source versions",()=>{
 const a=snap("A",{sessions:[{id:"s1",exercises:[{id:"e1",sets:[{id:"set1",weight:10,reps:10}]}]}]});
 const b=snap("B",{sessions:[{id:"s1",exercises:[{id:"e1",sets:[{id:"set1",weight:12,reps:10}]}]}]});
 const r=analyzeSnapshots([a,b]);
 assert.equal(r.entities.sessions.active.length,0);
 assert.equal(r.entities.sessions.quarantined[0].versions.length,2);
 assert.ok(r.conflicts.some(x=>x.path.includes("weight")));
 assert.deepEqual(r.entities.sessions.quarantined[0].versions.map(x=>x.item.exercises[0].sets[0].weight),[10,12]);
});
test("same session ID but conflicting notes is not silently resolved",()=>{
 const r=analyzeSnapshots([snap("A",{sessions:[{id:"s1",notes:"A"}]}),snap("B",{sessions:[{id:"s1",notes:"B"}]})]);
 assert.equal(r.entities.sessions.active.length,0);
 assert.ok(r.conflicts.some(x=>x.path==="$.notes"));
});
test("a tombstone prevents an older backup from reintroducing a deleted session",()=>{
 const r=analyzeSnapshots([snap("old",{sessions:[{id:"s1",status:"completed"}]}),snap("new",{sessions:[],trash:[{type:"session",deletedAt:"2026-12-25T10:00:00Z",item:{id:"s1",status:"completed"}}]})]);
 assert.equal(r.entities.sessions.active.length,0);
 assert.equal(r.entities.sessions.quarantined[0].status,"deleted-or-conflicted");
 assert.equal(r.entities.sessions.quarantined[0].tombstones.length,1);
});
test("identical duplicate records are reported and emitted once",()=>{
 const item={id:"s1",status:"completed"};
 const r=analyzeSnapshots([snap("A",{sessions:[item,item]}),snap("B",{sessions:[item]})]);
 assert.equal(r.entities.sessions.active.length,1);
 assert.ok(r.duplicates.length>=1);
});
test("records without IDs are retained independently instead of discarded",()=>{
 const r=analyzeSnapshots([snap("A",{sessions:[{date:"2026-01-01"}]}),snap("B",{sessions:[{date:"2026-01-02"}]})]);
 assert.equal(r.entities.sessions.records.length,2);
});
test("CSV source creates deterministic session, exercise and set IDs",async()=>{
 const csv='title,start_time,end_time,exercise_title,set_index,set_type,weight_kg,reps\n"Rutina, Día 1",2026-01-01 10:00:00,2026-01-01 11:00:00,Press,1,normal,20,10\n"Rutina, Día 1",2026-01-01 10:00:00,2026-01-01 11:00:00,Press,2,normal,,8\n';
 const [a]=await parseSnapshotFile("history.csv",csv);
 const [b]=await parseSnapshotFile("history.csv",csv);
 assert.equal(a.data.sessions.length,1);
 assert.equal(a.data.sessions[0].exercises[0].sets.length,2);
 assert.equal(a.data.sessions[0].exercises[0].sets[0].weight,20);
 assert.equal(a.data.sessions[0].exercises[0].sets[1].weight,"");
 assert.equal(a.data.sessions[0].id,b.data.sessions[0].id);
});
test("diagnostic export exposes each GYM LOG IndexedDB snapshot separately",async()=>{
 const diagnostic={format:"gymlog-storage-diagnostic",indexedDB:{databases:[{name:"gymlog-v2-production",stores:[{name:"records",keys:["current","backup-1"],values:[{revision:7,raw:JSON.stringify({sessions:[{id:"s7"}]}),savedAt:"2026-01-01"},{revision:2,raw:JSON.stringify({sessions:[]}),savedAt:"2025-01-01"}]}]}]},localStorage:{gymlog_db:JSON.stringify({sessions:[{id:"legacy"}]})}};
 const sources=await parseSnapshotFile("diagnostic.json",JSON.stringify(diagnostic));
 assert.deepEqual(sources.map(x=>x.name),["diagnostic.json#IndexedDB/current","diagnostic.json#IndexedDB/backup-1","diagnostic.json#localStorage/gymlog_db"]);
});

test("candidate preserves source-level fields and provenance for every merged record",()=>{
 const r=analyzeSnapshots([snap("A",{sessions:[{id:"s1",notes:"kept"}],settings:{unit:"kg"}})]);
 assert.equal(r.candidate.rootVersions[0].fields.settings.unit,"kg");
 const p=r.candidate.data.sessions_provenance.find(x=>x.id==="s1");
 assert.ok(p.provenance["$.notes"].includes("A"));
});

test("reordered exercises or sets with shared IDs are flagged instead of silently reordered",()=>{
 const a=snap("A",{sessions:[{id:"s1",exercises:[{id:"e1",sets:[{id:"set1",reps:10},{id:"set2",reps:8}]},{id:"e2",sets:[]}]}]});
 const b=snap("B",{sessions:[{id:"s1",exercises:[{id:"e2",sets:[]},{id:"e1",sets:[{id:"set2",reps:8},{id:"set1",reps:10}]}]}]});
 const r=analyzeSnapshots([a,b]);
 assert.equal(r.entities.sessions.active.length,0);
 assert.ok(r.conflicts.some(x=>x.path.endsWith("[order]")));
});

test("an explicitly empty sets array is not treated as missing data",()=>{
 const a=snap("new",{sessions:[{id:"s1",exercises:[{id:"e1",sets:[]}]}]});
 const b=snap("old",{sessions:[{id:"s1",exercises:[{id:"e1",sets:[{id:"set1",weight:20,reps:8}]}]}]});
 const r=analyzeSnapshots([a,b]);
 assert.equal(r.entities.sessions.active.length,0);
 assert.deepEqual(r.entities.sessions.quarantined[0].mergedPreview.exercises[0].sets,[]);
 assert.ok(r.conflicts.some(x=>x.path.endsWith(".sets")&&x.reason==="explicit-empty-array-vs-populated-array"));
});
test("an explicitly empty exercises array is not repopulated from an older backup",()=>{
 const a=snap("new",{sessions:[{id:"s1",exercises:[]}]});
 const b=snap("old",{sessions:[{id:"s1",exercises:[{id:"e1",name:"Press",sets:[]}]}]});
 const r=analyzeSnapshots([a,b]);
 assert.equal(r.entities.sessions.active.length,0);
 assert.deepEqual(r.entities.sessions.quarantined[0].mergedPreview.exercises,[]);
 assert.ok(r.conflicts.some(x=>x.path==="$.exercises"));
});
test("nested empty arrays with differing contents are quarantined as conflicts",()=>{
 const a=snap("new",{sessions:[{id:"s1",exercises:[{id:"e1",sets:[]}]}]});
 const b=snap("old",{sessions:[{id:"s1",exercises:[{id:"e1",sets:[{id:"set1",weight:10,reps:10}]}]}]});
 const r=analyzeSnapshots([a,b]);
 assert.equal(r.entities.sessions.quarantined.length,1);
 assert.equal(r.entities.sessions.quarantined[0].status,"conflict");
 assert.ok(r.conflicts.some(x=>x.path.includes("sets")));
});


test("a later timestamped restoration supersedes an older tombstone",()=>{
 const r=analyzeSnapshots([
  {name:"deleted",data:{sessions:[],trash:[{type:"session",deletedAt:"2026-12-25T10:00:00Z",item:{id:"s1"}}]},meta:{savedAt:"2026-12-25T10:01:00Z"}},
  {name:"restored",data:{sessions:[{id:"s1",status:"completed"}]},meta:{savedAt:"2026-12-26T09:00:00Z"}}
 ]);
 assert.equal(r.entities.sessions.active.length,1);
 assert.equal(r.entities.sessions.quarantined.length,0);
 assert.equal(r.entities.sessions.active[0].id,"s1");
});

test("a tombstone remains effective when snapshot chronology is unknown",()=>{
 const r=analyzeSnapshots([
  snap("old",{sessions:[{id:"s1",status:"completed"}]}),
  snap("deleted",{sessions:[],trash:[{type:"session",item:{id:"s1"}}]})
 ]);
 assert.equal(r.entities.sessions.active.length,0);
 assert.equal(r.entities.sessions.quarantined.length,1);
 assert.equal(r.entities.sessions.quarantined[0].status,"deleted-or-conflicted");
});

test("an explicitly empty object conflicts with a populated object and stays empty in preview",()=>{
 const r=analyzeSnapshots([
  snap("new",{sessions:[{id:"s1",metadata:{}}]}),
  snap("old",{sessions:[{id:"s1",metadata:{source:"legacy",note:"historic"}}]})
 ]);
 assert.equal(r.entities.sessions.active.length,0);
 assert.equal(r.entities.sessions.quarantined.length,1);
 assert.deepEqual(r.entities.sessions.quarantined[0].mergedPreview.metadata,{});
 assert.ok(r.conflicts.some(x=>x.path==="$.metadata"&&x.reason==="explicit-empty-object-vs-populated-object"));
});

test("an absent object property may be filled from a populated snapshot without conflict",()=>{
 const r=analyzeSnapshots([
  snap("new",{sessions:[{id:"s1"}]}),
  snap("old",{sessions:[{id:"s1",metadata:{source:"legacy"}}]})
 ]);
 assert.equal(r.entities.sessions.active.length,1);
 assert.deepEqual(r.entities.sessions.active[0].metadata,{source:"legacy"});
 assert.equal(r.conflicts.length,0);
});
