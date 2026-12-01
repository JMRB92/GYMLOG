/* Mapa muscular esquemático: datos de series registradas, no estimación fisiológica. */
(function(root){
'use strict';
const zones={pecho:'Pecho',espalda:'Espalda',hombros:'Hombros',biceps:'Bíceps',triceps:'Tríceps',antebrazos:'Antebrazos',core:'Core',gluteos:'Glúteos',cuadriceps:'Cuádriceps',femoral:'Isquiotibiales',aductores:'Aductores',gemelos:'Gemelos',tibial:'Tibial anterior'};
function zone(name){const n=String(name||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();for(const [id,re] of [['pecho',/pectoral/],['espalda',/dorsal|romboide|trapecio|erectores|redondo mayor|espalda/],['hombros',/deltoides|supraespinoso|infraespinoso|redondo menor|rotadores externos/],['biceps',/biceps|^braquial$/],['triceps',/triceps/],['antebrazos',/antebrazo|braquiorradial|flexores de muneca|extensores de muneca/],['core',/abdominal|oblicuo/],['gluteos',/gluteo|tensor de la fascia/],['cuadriceps',/cuadriceps/],['femoral',/isquiotibial/],['aductores',/aductor/],['gemelos',/gemelo|gastrocnemio|soleo/],['tibial',/tibial/]])if(re.test(n))return id;return null}
function summarize(sessions,library,days=7,now=new Date()){
 const end=+now,start=new Date(now);start.setHours(0,0,0,0);start.setDate(start.getDate()-days+1);
 const result=Object.fromEntries(Object.keys(zones).map(id=>[id,{direct:0,indirect:0,exerciseIds:[],days:[],last:null}]));
 let unclassified=0;const byId=new Map(library.map(x=>[x.id,x]));
 for(const s of sessions){const at=Date.parse(s.completedAt);if(s.status!=='completed'||!Number.isFinite(at)||at<+start||at>end)continue;
 for(const e of s.exercises||[]){const count=(e.sets||[]).filter(x=>x.completed&&x.type!=='warmup').length;if(!count||['cardio','duration'].includes(e.metric))continue;
 const ref=byId.get(e.referenceExerciseId)||byId.get(e.exerciseId);const direct=new Set((ref?.primary||[]).map(zone).filter(Boolean)),indirect=new Set((ref?.secondary||[]).map(zone).filter(x=>x&&!direct.has(x)));if(!direct.size)unclassified+=count;
 for(const [ids,key] of [[direct,'direct'],[indirect,'indirect']])for(const id of ids){result[id][key]+=count;const date=new Date(at),day=date.getFullYear()+'-'+String(date.getMonth()+1).padStart(2,'0')+'-'+String(date.getDate()).padStart(2,'0');if(!result[id].days.includes(day))result[id].days.push(day);if(!result[id].last||at>Date.parse(result[id].last))result[id].last=s.completedAt;if(ref?.id&&!result[id].exerciseIds.includes(ref.id))result[id].exerciseIds.push(ref.id)}
 }}return {zones:result,unclassified};
}
root.GymMuscle=Object.freeze({zones,zone,summarize});
})(typeof window==='undefined'?globalThis:window);
