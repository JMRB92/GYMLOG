const ENTITY_FIELDS = ["sessions","routines","measurements","photos","plans","library","athletes","assignments","coachReports"];
const EMPTY = value => value == null || value === "";
const clone = value => value === undefined ? undefined : JSON.parse(JSON.stringify(value));
const stable = value => {
  if (Array.isArray(value)) return "[" + value.map(stable).join(",") + "]";
  if (value && typeof value === "object") return "{" + Object.keys(value).sort().map(k => JSON.stringify(k)+":"+stable(value[k])).join(",") + "}";
  return JSON.stringify(value);
};
function fnv1a(text) {
  let h = 0x811c9dc5;
  for (let i=0;i<text.length;i++) { h ^= text.charCodeAt(i); h = Math.imul(h,0x01000193); }
  return (h>>>0).toString(16).padStart(8,"0");
}
export async function sha256Hex(text) {
  const bytes = new TextEncoder().encode(text);
  if (!globalThis.crypto?.subtle) throw new Error("SHA-256 no está disponible en este navegador.");
  const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map(x=>x.toString(16).padStart(2,"0")).join("");
}
function parseCSV(text) {
  const rows=[]; let row=[], field="", quoted=false;
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(quoted){ if(c==='"'&&text[i+1]==='"'){field+='"';i++;} else if(c==='"') quoted=false; else field+=c; }
    else if(c==='"') quoted=true;
    else if(c===","){row.push(field);field="";}
    else if(c==="\n"){row.push(field);if(row.some(v=>v!==""))rows.push(row);row=[];field="";}
    else if(c!=="\r") field+=c;
  }
  row.push(field); if(row.some(v=>v!==""))rows.push(row);
  if(!rows.length) return [];
  const headers=rows.shift().map(x=>x.trim());
  return rows.map(values=>Object.fromEntries(headers.map((h,i)=>[h,values[i]??""])));
}
function csvSnapshot(name,text) {
  const rows=parseCSV(text);
  const groups=new Map();
  for(const row of rows){
    const title=row.title||row.session||"Sesión sin título";
    const start=row.start_time||row.date||"";
    const end=row.end_time||start;
    const key=stable([title,start,end]);
    if(!groups.has(key)) groups.set(key,{title,start,end,exercises:new Map()});
    const group=groups.get(key);
    const exName=row.exercise_title||row.exercise||"Ejercicio sin nombre";
    if(!group.exercises.has(exName)) group.exercises.set(exName,[]);
    group.exercises.get(exName).push(row);
  }
  const sessions=[];
  for(const [key,g] of groups){
    const sid="csv-session-"+fnv1a(key);
    const exercises=[...g.exercises].map(([exName,sets])=>{
      const sorted=sets.slice().sort((a,b)=>(Number(a.set_index)||0)-(Number(b.set_index)||0));
      const eid="csv-ex-"+fnv1a(key+"|"+exName);
      return {id:eid,name:exName,exerciseNameSnapshot:exName,sets:sorted.map((s,i)=>({
        id:"csv-set-"+fnv1a(key+"|"+exName+"|"+(s.set_index||i+1)),
        index:Number(s.set_index)||i+1,
        type:s.set_type||"normal",
        weight:s.weight_kg===""?"":Number.isFinite(Number(s.weight_kg))?Number(s.weight_kg):s.weight_kg,
        reps:s.reps===""?"":Number.isFinite(Number(s.reps))?Number(s.reps):s.reps
      }))};
    });
    sessions.push({id:sid,recoverySourceTitle:g.title,routineNameSnapshot:g.title,startedAt:g.start||null,completedAt:g.end||null,retrospectiveAt:g.start||null,status:"completed",exercises});
  }
  return {version:1,format:"gymlog-backup",library:[],routines:[],sessions,trash:[],_source:{name,kind:"csv",records:rows.length}};
}
function parseJSONSnapshot(name, parsed) {
  const out=[];
  const add=(sourceName,data,meta={})=>{
    if(data && typeof data==="object" && !Array.isArray(data)) out.push({name:sourceName,data,meta});
  };
  if(parsed?.format==="gymlog-storage-diagnostic" && parsed.indexedDB){
    const db=(parsed.indexedDB.databases||[]).find(x=>x.name==="gymlog-v2-production");
    const store=db?.stores?.find(x=>x.name==="records");
    if(store){
      const keys=store.keys||[], values=store.values||[];
      keys.forEach((key,i)=>{
        const value=values[i];
        if(value && typeof value.raw==="string"){
          try{add(name+"#IndexedDB/"+key,JSON.parse(value.raw),{revision:value.revision??null,savedAt:value.savedAt??null,key});}
          catch(error){out.push({name:name+"#IndexedDB/"+key,error:"JSON interno inválido: "+error.message,meta:{key}});}
        }
      });
    }
    for(const [storageName,storage] of [["localStorage",parsed.localStorage],["sessionStorage",parsed.sessionStorage]]){
      const raw=storage?.gymlog_db;
      if(typeof raw==="string"){
        try{add(name+"#"+storageName+"/gymlog_db",JSON.parse(raw),{key:"gymlog_db"});}
        catch(error){out.push({name:name+"#"+storageName+"/gymlog_db",error:"JSON legacy inválido: "+error.message,meta:{key:"gymlog_db"}});}
      }
    }
    return out;
  }
  if(parsed && typeof parsed==="object" && !Array.isArray(parsed)){
    if(parsed.raw && typeof parsed.raw==="string"){
      try{add(name+"#raw",JSON.parse(parsed.raw),{revision:parsed.revision??null,savedAt:parsed.savedAt??null});}
      catch(error){out.push({name,error:"JSON raw interno inválido: "+error.message});}
    } else add(name,parsed,{revision:parsed.revision??null,savedAt:parsed.savedAt??parsed.exportedAt??null});
  }
  return out;
}
export async function parseSnapshotFile(name,text) {
  const hash=await sha256Hex(text);
  if(/\.csv$/i.test(name) || (!/^\s*[{[]/.test(text) && /title,.*start_time|exercise_title/i.test(text))){
    const data=csvSnapshot(name,text);
    return [{name,data,meta:{sha256:hash,kind:"csv",recordCount:data.sessions.reduce((n,s)=>n+s.exercises.reduce((m,e)=>m+e.sets.length,0),0)}}];
  }
  const parsed=JSON.parse(text);
  return parseJSONSnapshot(name,parsed).map(s=>({...s,meta:{...s.meta,sha256:hash,kind:"json"}}));
}
function identityOf(item) {
  return typeof item?.id==="string" && item.id.trim() ? item.id.trim() : "no-id:"+fnv1a(stable(item));
}
function tombstoneType(entry) {
  const t=String(entry?.type||entry?.kind||entry?.entityType||"").toLowerCase();
  if(t.includes("session")||t.includes("entren")) return "sessions";
  if(t.includes("routine")||t.includes("rutina")) return "routines";
  if(t.includes("measurement")||t.includes("medicion")) return "measurements";
  if(t.includes("photo")||t.includes("foto")) return "photos";
  return null;
}
function snapshotTimestamp(value) { const n=Date.parse(value??""); return Number.isFinite(n)?n:null; }
function isLaterThanTombstone(versionMeta,tombstone) {
  const activeAt=snapshotTimestamp(versionMeta?.savedAt);
  const deletedAt=snapshotTimestamp(tombstone.deletedAt) ?? snapshotTimestamp(tombstone.sourceSavedAt);
  // Sin dos fechas comparables, conservar la cuarentena: no inferir restauraciones por orden de entrada.
  return activeAt!==null && deletedAt!==null && activeAt>deletedAt;
}
function collectTombstones(sources) {
  const map=new Map();
  for(const source of sources){
    const trash=Array.isArray(source.data?.trash)?source.data.trash:[];
    for(const entry of trash){
      const item=entry?.item||entry?.record||entry?.data||entry;
      const id=item?.id||entry?.itemId||entry?.id;
      const type=tombstoneType(entry);
      if(!id||!type) continue;
      const key=type+"|"+id;
      if(!map.has(key))map.set(key,[]);
      map.get(key).push({source:source.name,deletedAt:entry.deletedAt||entry.deleted_at||entry.timestamp||null,sourceSavedAt:source.meta?.savedAt??source.data?.exportedAt??null,entry:clone(entry)});
    }
  }
  return map;
}
function mergeValue(a,b,path,sourceA,sourceB,conflicts,provenance,entityType,id) {
  if(a===undefined || EMPTY(a)) { provenance[path]=[sourceB]; return clone(b); }
  if(b===undefined || EMPTY(b)) { provenance[path]=[sourceA]; return clone(a); }
  if(stable(a)===stable(b)){provenance[path]=[sourceA,sourceB];return clone(a);}
  if(Array.isArray(a)&&Array.isArray(b)&&(a.length===0||b.length===0)){
    conflicts.push({entityType,id,path,values:[{source:sourceA,value:clone(a)},{source:sourceB,value:clone(b)}],reason:"explicit-empty-array-vs-populated-array"});
    provenance[path]=[sourceA,sourceB];
    return clone(a);
  }
  if(Array.isArray(a)&&Array.isArray(b)){
    const bothHaveIds=[...a,...b].every(x=>x&&typeof x==="object"&&!Array.isArray(x)&&x.id);
    const out=[];
    if(bothHaveIds){
      const left=new Map(a.map(x=>[identityOf(x),x])), right=new Map(b.map(x=>[identityOf(x),x]));
      const sharedLeft=a.map(identityOf).filter(k=>right.has(k));
      const sharedRight=b.map(identityOf).filter(k=>left.has(k));
      if(stable(sharedLeft)!==stable(sharedRight)) conflicts.push({entityType,id,path:path+"[order]",values:[{source:sourceA,value:sharedLeft},{source:sourceB,value:sharedRight}]});
      const order=[...a.map(identityOf),...b.map(identityOf).filter(k=>!left.has(k))];
      for(const key of order){
        if(left.has(key)&&right.has(key)) out.push(mergeValue(left.get(key),right.get(key),path+"[id="+key+"]",sourceA,sourceB,conflicts,provenance,entityType,id));
        else out.push(clone(left.get(key)??right.get(key)));
      }
      provenance[path]=[sourceA,sourceB];
      return out;
    }
    const length=Math.max(a.length,b.length);
    for(let i=0;i<length;i++){
      if(i>=a.length)out.push(clone(b[i]));
      else if(i>=b.length)out.push(clone(a[i]));
      else out.push(mergeValue(a[i],b[i],path+"["+i+"]",sourceA,sourceB,conflicts,provenance,entityType,id));
    }
    provenance[path]=[sourceA,sourceB];
    return out;
  }
  if(a&&b&&typeof a==="object"&&typeof b==="object"&&!Array.isArray(a)&&!Array.isArray(b)&&((Object.keys(a).length===0)!==(Object.keys(b).length===0))){
    conflicts.push({entityType,id,path,values:[{source:sourceA,value:clone(a)},{source:sourceB,value:clone(b)}],reason:"explicit-empty-object-vs-populated-object"});
    provenance[path]=[sourceA,sourceB];
    return clone(a);
  }
  if(a&&b&&typeof a==="object"&&typeof b==="object"&&!Array.isArray(a)&&!Array.isArray(b)){
    const out={};
    for(const key of new Set([...Object.keys(a),...Object.keys(b)])){
      out[key]=mergeValue(a[key],b[key],path+"."+key,sourceA,sourceB,conflicts,provenance,entityType,id);
      if(out[key]===undefined)delete out[key];
    }
    return out;
  }
  conflicts.push({entityType,id,path,values:[{source:sourceA,value:clone(a)},{source:sourceB,value:clone(b)}]});
  provenance[path]=[sourceA,sourceB];
  return clone(a);
}
function collectFieldProvenance(value,path,source,out) {
  if(Array.isArray(value)){out[path]=[source];value.forEach((v,i)=>collectFieldProvenance(v,path+"["+i+"]",source,out));return;}
  if(value&&typeof value==="object"){out[path]=[source];for(const [key,v] of Object.entries(value))collectFieldProvenance(v,path+"."+key,source,out);return;}
  out[path]=[source];
}
function entityVersions(sources,field,tombstones,conflicts,duplicates) {
  const groups=new Map();
  for(const source of sources){
    const list=Array.isArray(source.data?.[field])?source.data[field]:[];
    const seen=new Map();
    for(const item of list){
      if(!item||typeof item!=="object")continue;
      const id=identityOf(item), signature=stable(item);
      if(!groups.has(id))groups.set(id,[]);
      const versions=groups.get(id);
      const prior=versions.find(v=>v.signature===signature);
      if(prior){prior.sources.push(source.name);duplicates.push({entityType:field,id,source:source.name,duplicateOf:prior.sources[0]});}
      else versions.push({source:source.name,item:clone(item),signature,sources:[source.name],meta:{...source.meta,savedAt:source.meta?.savedAt??source.data?.exportedAt??null}});
      if(seen.has(id)&&seen.get(id)!==signature) conflicts.push({entityType:field,id,path:"$duplicate-id",values:[{source:source.name,value:seen.get(id)},{source:source.name,value:signature}]});
      seen.set(id,signature);
    }
  }
  const active=[],quarantined=[],records=[];
  for(const [id,versions] of groups){
    const allTombstones=tombstones.get(field+"|"+id)||[];
    const tomb=allTombstones.filter(mark=>!versions.some(version=>isLaterThanTombstone(version.meta,mark)));
    const localConflicts=[];
    let merged=clone(versions[0].item), provenance={};
    collectFieldProvenance(merged,"$",versions[0].source,provenance);
    for(let i=1;i<versions.length;i++){
      merged=mergeValue(merged,versions[i].item,"$",versions[0].source,versions[i].source,localConflicts,provenance,field,id);
    }
    conflicts.push(...localConflicts);
    const record={id,versions:versions.map(v=>({source:v.source,item:v.item})),mergedPreview:merged,provenance,tombstones:tomb,conflicts:localConflicts};
    records.push(record);
    if(tomb.length) quarantined.push({...record,status:"deleted-or-conflicted"});
    else if(localConflicts.length) quarantined.push({...record,status:"conflict"});
    else active.push(merged);
  }
  return {active,quarantined,records};
}
export function analyzeSnapshots(sources) {
  const valid=sources.filter(s=>s&&s.data&&typeof s.data==="object"&&!s.error);
  const tombstones=collectTombstones(valid), conflicts=[],duplicates=[],entities={};
  for(const field of ENTITY_FIELDS) entities[field]=entityVersions(valid,field,tombstones,conflicts,duplicates);
  const sourceSummary=valid.map(s=>({
    name:s.name,sha256:s.meta?.sha256||null,kind:s.meta?.kind||"json",
    revision:s.meta?.revision??null,savedAt:s.meta?.savedAt??s.data?.exportedAt??null,
    counts:Object.fromEntries(ENTITY_FIELDS.map(f=>[f,Array.isArray(s.data?.[f])?s.data[f].length:0])),
    trash:Array.isArray(s.data?.trash)?s.data.trash.length:0
  }));
  const candidate={version:1,format:"gymlog-forensic-candidate",generatedAt:new Date().toISOString(),sources:sourceSummary,conflicts,duplicates,tombstones:[...tombstones.entries()].map(([key,items])=>({key,items})),rootVersions:valid.map(source=>({source:source.name,fields:Object.fromEntries(Object.entries(source.data).filter(([key])=>!ENTITY_FIELDS.includes(key)&&key!=="trash"&&key!=="_source").map(([key,value])=>[key,clone(value)]))})),data:{}};
  for(const field of ENTITY_FIELDS){
    candidate.data[field]=entities[field].active;
    candidate.data[field+"_quarantined"]=entities[field].quarantined;
    candidate.data[field+"_provenance"]=entities[field].records.map(record=>({id:record.id,provenance:record.provenance}));
  }
  return {sourceSummary,entities,conflicts,duplicates,tombstones, candidate, counts:Object.fromEntries(ENTITY_FIELDS.map(f=>[f,{active:entities[f].active.length,quarantined:entities[f].quarantined.length,versions:entities[f].records.length}]))};
}
