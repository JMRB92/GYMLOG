import { readFileSync } from 'node:fs';
function runTests(html){
 const results=[];
 function check(name,condition){if(!condition)throw Error("FALLO: "+name);results.push(name)}
 const source=html.match(/<script>([\s\S]*?)<\/script>/)[1];
 new Function(source);check("Sintaxis JavaScript completa",true);
 const block=source.slice(source.indexOf("const exercise="),source.indexOf("let page='home'"));
 function harness(initial,legacy=null,mode={}){
  let raw=initial, alerts=[],writes=0;
  const local={getItem(){if(mode.readFail)throw Error("denied");return raw},setItem(k,v){if(mode.writeFail)throw Error("quota");raw=v;writes++}};
  const session={getItem(){return legacy}};
  const a=new Function("localStorage","sessionStorage","alert","console","uid",block+";return {load,save,hasCompletedSets,canRemoveLastSet,getDb:()=>db,setDb:v=>db=v,problem:()=>storageProblem}") (local,session,v=>alerts.push(v),{error(){}},()=>"id");
  return {...a,raw:()=>raw,writes:()=>writes,alerts,external:v=>raw=v};
 }
 const fixture={version:1,library:[{id:"ex1",name:"Press"}],routines:[{id:"r1",name:"Personal",isTemplate:false,active:true,days:[{id:"d1",exercises:[]}]}],sessions:[{id:"s1",exercises:[{exerciseId:"ex1",sets:[{weight:60,reps:12,completed:true}]}]}],activeSession:{id:"a1",status:"active"},settings:{unit:"kg"}};
 const original=JSON.stringify(fixture);
 let a=harness(original);
 check("Carga conserva historial, rutina, sesión activa y peso",a.load()&&a.getDb().sessions[0].exercises[0].sets[0].weight===60&&a.getDb().routines[0].id==="r1"&&a.getDb().activeSession.id==="a1");
 a=harness("{malformed");
 check("JSON corrupto no se sobrescribe",!a.load()&&a.raw()==="{malformed"&&a.writes()===0);
 a=harness(JSON.stringify({routines:[],library:[]}));
 check("Estructura incompleta no se sobrescribe",!a.load()&&a.writes()===0);
 a=harness(original,null,{readFail:true});
 check("Permiso de lectura denegado no inicializa",!a.load()&&a.writes()===0);
 a=harness(original,null,{writeFail:true});
 check("Cuota agotada no comunica éxito y conserva datos",!a.load()&&a.raw()===original&&a.alerts.length===1);
 a=harness(null,original);
 check("Rescate de almacenamiento temporal legado",a.load()&&JSON.parse(a.raw()).sessions[0].id==="s1");
 a=harness(null);
 check("Instalación nueva crea base válida",a.load()&&JSON.parse(a.raw()).sessions.length===0);
 a=harness(original);a.load();const foreign=JSON.stringify({...fixture,foreign:true});a.external(foreign);a.getDb().sessions.push({id:"s2"});
 check("Conflicto de copia obsoleta bloquea sobrescritura",!a.save()&&a.raw()===foreign);
 a=harness(original);a.load();
 check("No permite eliminar última serie completada",!a.canRemoveLastSet({sets:[{}, {completed:true}]}));
 check("No permite eliminar única serie",!a.canRemoveLastSet({sets:[{completed:false}]}));
 check("Permite eliminar última serie no completada",a.canRemoveLastSet({sets:[{completed:true},{completed:false}]}));
 check("Detecta series completadas antes de eliminar o sustituir ejercicio",a.hasCompletedSets({sets:[{completed:true}]})&&!a.hasCompletedSets({sets:[{completed:false}]}));
 const move=source.slice(source.indexOf("else if(a==='move-session-ex')"),source.indexOf("else if(a==='remove-session-ex')"));
 const db={activeSession:{exercises:[{id:"a"},{id:"b"}]},routines:[{days:[{exercises:[{id:"a"},{id:"b"}]}]}]};
 new Function("db","b","a","save","render","if(false){}"+move)(db,{dataset:{ex:"a",dir:"1"}},"move-session-ex",()=>true,()=>{});
 check("Reordenar sesión no modifica la rutina",db.activeSession.exercises[0].id==="b"&&db.routines[0].days[0].exercises[0].id==="a");
 return results;
}
const results=runTests(readFileSync(new URL('../index.html',import.meta.url),'utf8'));
for(const r of results) console.log('OK '+r);
console.log(results.length+' pruebas superadas');
