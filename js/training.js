/* Motor de series: sin DOM, red ni almacenamiento. */
(function(root){
'use strict';
const labels=Object.freeze({normal:'Normal',warmup:'Calentamiento',failure:'Al fallo',drop:'Dropset',restpause:'Rest-pause',cluster:'Cluster',negative:'Negativas',unilateral:'Unilateral'});
const type=s=>Object.hasOwn(labels,s?.type)?s.type:'normal';
function number(value,min,max,step=0){if(value===null||value===undefined||String(value).trim()==='')return '';const n=Number(value);if(!Number.isFinite(n)||n<min||n>max||(step&&Math.abs(n/step-Math.round(n/step))>1e-8))throw Error('Valor numérico fuera de rango');return n}
function edit(set,input,metric='reps'){
 if(!Object.hasOwn(labels,input.type))throw Error('Tipo de serie no válido');
 const rir=number(input.rir,0,10,1),rpe=number(input.rpe,1,10,.5);
 if(input.type==='failure'&&rir!==''&&rir!==0)throw Error('Una serie al fallo debe tener RIR 0 o dejarlo vacío.');
 if(input.type==='failure'&&rpe!==''&&rpe!==10)throw Error('Una serie al fallo debe tener RPE 10 o dejarlo vacío.');
 let drops=[];
 if(input.type==='drop'){
  if(metric!=='reps')throw Error('Dropset disponible solo para ejercicios por repeticiones.');
  let previous=number(set.weight,0,100000),baseReps=number(set.reps,1,10000,1);
  if(previous===''||previous<=0||baseReps==='')throw Error('Introduce primero el peso y las repeticiones de la serie principal.');
  if(!Array.isArray(input.drops)||!input.drops.length||input.drops.length>6)throw Error('Añade entre 1 y 6 reducciones de carga.');
  drops=input.drops.map(d=>{const weight=number(d.weight,0,100000),reps=number(d.reps,1,10000,1);if(weight===''||reps===''||weight>=previous)throw Error('Cada reducción necesita repeticiones y una carga inferior a la anterior.');previous=weight;return {weight,reps}});
 }
 let blocks=[],eccentric='',side='';
 if(['restpause','cluster'].includes(input.type)){
  if((metric||'reps')!=='reps'||number(set.reps,1,10000,1)==='')throw Error('Introduce las repeticiones del bloque inicial.');
  if(!Array.isArray(input.blocks)||!input.blocks.length||input.blocks.length>6)throw Error('Añade entre 1 y 6 bloques.');
  blocks=input.blocks.map(b=>{const reps=number(b.reps,1,10000,1),pause=number(b.pause,1,600,1);if(reps===''||pause==='')throw Error('Cada bloque requiere repeticiones y pausa en segundos.');return {reps,pause}});
 }
 if(input.type==='negative'){eccentric=number(input.eccentric,1,60,1);if((metric||'reps')!=='reps'||eccentric==='')throw Error('Indica los segundos de fase excéntrica.')}
 if(input.type==='unilateral'){side=input.side;if((metric||'reps')!=='reps'||!['left','right'].includes(side))throw Error('Selecciona el lado entrenado.')}
 return {...set,type:input.type,rir,rpe,drops,blocks,eccentric,side};
}
function completionError(s,metric){if(metric==='cardio'||metric==='duration'){try{if(number(s.duration,1,100000,1)==='')return 'Indica una duración positiva en segundos.';number(s.distance,0,100000);number(s.resistance,0,100000);number(s.incline,0,100);edit(s,{...s,type:type(s)},metric);return ''}catch(e){return e.message}}try{if(number(s.reps,1,10000,1)==='')return 'Indica las repeticiones realizadas.';number(s.weight,0,100000);assistance(s.assistance);edit(s,{...s,type:type(s)},metric||'reps');return ''}catch(e){return e.message}}
function copyValues(target,source){if(!source||target.completed)return null;return {...target,weight:source.weight??'',reps:source.reps??'',duration:source.duration??'',distance:source.distance??'',resistance:source.resistance??'',incline:source.incline??'',assistance:source.assistance??''}}
function groupMany(exercises,id,groupId,count=2){
 if(!Number.isInteger(count)||count<2||count>6||typeof groupId!=='string'||!groupId.trim()||exercises.some(e=>e.supersetId===groupId))return false;
 const i=exercises.findIndex(e=>e.id===id);if(i<0)return false;const group=exercises.slice(i,i+count);
 if(group.length!==count||group.some(e=>e.supersetId||(e.metric||'reps')!=='reps'||!e.sets.length||e.sets.length!==group[0].sets.length||e.sets.some(s=>s.completed)))return false;
 for(const e of group)e.supersetId=groupId;return true;
}
function groupPair(exercises,id,groupId){return groupMany(exercises,id,groupId,2)}
function groupLabel(count){return count===2?'Superserie':count===3?'Triserie':'Serie gigante'}
function sequenceError(exercises,ex,index){if(!ex.supersetId)return '';const group=exercises.filter(e=>e.supersetId===ex.supersetId),pos=group.indexOf(ex);if(group.some(e=>e.sets.slice(0,index).some(s=>!s.completed))||group.slice(0,pos).some(e=>!e.sets[index]?.completed))return 'Completa primero los ejercicios anteriores de la ronda.';return ''}
function undoError(exercises,ex,index){if(!ex.supersetId)return '';const group=exercises.filter(e=>e.supersetId===ex.supersetId),pos=group.indexOf(ex);if(group.some(e=>e.sets.slice(index+1).some(s=>s.completed))||group.slice(pos+1).some(e=>e.sets[index]?.completed))return 'Desmarca primero las series posteriores de la ronda.';return ''}
function metricFor(ex){return ex.group==='Cardio'?'cardio':ex.group==='Movilidad'?'duration':'reps'}
function cardioSummary(s){return [s.duration!==''&&s.duration!=null?s.duration+' s':'',s.distance!==''&&s.distance!=null?s.distance+' km':'',s.resistance!==''&&s.resistance!=null?'Resistencia '+s.resistance:'',s.incline!==''&&s.incline!=null?'Inclinación '+s.incline+' %':''].filter(Boolean).join(' · ')||'Sin datos'}
function targets(rir,rpe){return {targetRir:number(rir,0,10,1),targetRpe:number(rpe,1,10,.5)}}
function ungroup(exercises,id){const a=exercises.find(e=>e.id===id),g=a?.supersetId;if(!g)return false;for(const e of exercises)if(e.supersetId===g)delete e.supersetId;return true}
function restAfter(exercises,ex,index){if(!ex.supersetId)return true;const pair=exercises.filter(e=>e.supersetId===ex.supersetId);return pair.length<2||pair.every(e=>e.sets[index]?.completed)}
function seriesCount(exercises){let total=0,warmup=0,work=0,dropBlocks=0;for(const e of exercises||[])for(const s of e.sets||[])if(s.completed){total++;if(type(s)==='warmup')warmup++;else work++;if(type(s)==='drop')dropBlocks+=(s.drops||[]).length}return {total,warmup,work,dropBlocks}}
function loadRecords(s){if(!s.completed||type(s)==='warmup')return [];const entries=[{weight:s.weight,reps:s.reps,drop:false},...(type(s)==='drop'&&Array.isArray(s.drops)?s.drops.map(d=>({...d,drop:true})):[])];return entries.filter(p=>p.weight!==''&&p.weight!=null&&p.reps!==''&&p.reps!=null&&Number.isFinite(Number(p.weight))&&Number(p.weight)>=0&&Number.isFinite(Number(p.reps))&&Number(p.reps)>0).map(p=>({...p,weight:Number(p.weight),reps:Number(p.reps)}))}
function summary(s){const parts=[labels[type(s)]];if(s.assistance!==''&&s.assistance!=null)parts.push('Asistencia '+s.assistance+' (unidad de carga)');if(s.rir!==''&&s.rir!=null)parts.push('RIR '+s.rir);if(s.rpe!==''&&s.rpe!=null)parts.push('RPE '+s.rpe);if(type(s)==='drop'&&s.drops?.length)parts.push(s.drops.map(d=>d.weight+' × '+d.reps).join(' → '));if(['restpause','cluster'].includes(type(s))&&s.blocks?.length)parts.push(s.blocks.map(b=>b.pause+' s / '+b.reps+' reps').join(' → '));if(type(s)==='negative'&&s.eccentric)parts.push(s.eccentric+' s excéntrica');if(type(s)==='unilateral'&&s.side)parts.push(s.side==='left'?'Izquierda':'Derecha');return parts.join(' · ')}
function retrospectiveDate(value,now=new Date()){if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value))throw Error('Fecha y hora no válidas');const date=new Date(value),pad=n=>String(n).padStart(2,'0'),local=date.getFullYear()+'-'+pad(date.getMonth()+1)+'-'+pad(date.getDate())+'T'+pad(date.getHours())+':'+pad(date.getMinutes());if(!Number.isFinite(+date)||local!==value||date>now)throw Error('Indica una fecha real que no sea futura');return date.toISOString()}
function editHistorical(session,exerciseId,setId,fields){if(session?.status!=='completed')throw Error('Sesión no finalizada');const next=JSON.parse(JSON.stringify(session)),ex=next.exercises.find(e=>e.id===exerciseId),set=ex?.sets.find(s=>s.id===setId);if(!set?.completed)throw Error('Serie completada no encontrada');const metric=ex.metric||'reps',keys=metric==='reps'?['weight','reps','assistance']:['duration','distance','resistance','incline'];for(const k of keys)if(Object.hasOwn(fields,k))set[k]=number(fields[k],0,k==='incline'?100:k==='reps'?10000:100000,['reps','duration'].includes(k)?1:0);const error=completionError(set,metric);if(error)throw Error(error);return next}
function replacePlannedExercise(routine,dayId,slotId,exercise){if(!routine||routine.isTemplate||routine.coachAssignment||routine.proOnly)throw Error('Duplica la rutina protegida antes de modificarla.');const next=JSON.parse(JSON.stringify(routine)),day=next.days.find(x=>x.id===dayId),slot=day?.exercises.find(x=>x.id===slotId);if(!slot||!exercise?.id||!exercise.name)throw Error('No se encuentra el ejercicio de la rutina');if(slot.supersetId)throw Error('Desvincula primero el grupo de ejercicios.');const metric=metricFor(exercise);if((slot.metric||'reps')!==metric)throw Error('Elige un ejercicio con el mismo tipo de registro para conservar la planificación.');Object.assign(slot,{exerciseId:exercise.id,name:exercise.name,variant:exercise.variant||'',referenceExerciseId:exercise.referenceExerciseId||'',referenceVideoUrl:exercise.referenceVideoUrl||''});return next}
const modalities=Object.freeze({cardio:['','Caminar','Correr','Bicicleta','Elíptica','Remo','Natación','Escaladora','Otro'],duration:['','Movilidad articular','Estiramiento dinámico','Estiramiento estático','Equilibrio','Otro'],reps:['']});
function plannedTechnique(value,metric){if(value==null||value==='')return '';if(!Object.hasOwn(labels,value)||((metric||'reps')!=='reps'&&['drop','restpause','cluster','negative','unilateral'].includes(value)))throw Error('Técnica incompatible con el registro');return value}
function activityMode(value,metric){if(!(modalities[metric||'reps']||[]).includes(value))throw Error('Modalidad incompatible con el registro');return value}
function editSessionMetadata(session,input,at=new Date()){
 if(session?.status!=='completed')throw Error('Sesión no finalizada');
 const name=String(input.name||'').trim(),day=String(input.day||'').trim();
 if(!name||name.length>120||day.length>120)throw Error('Revisa el nombre y día');
 const completedAt=retrospectiveDate(input.date,at);
 const next={...JSON.parse(JSON.stringify(session)),routineNameSnapshot:name,dayNameSnapshot:day,completedAt};
 if(session.retrospectiveAt)next.retrospectiveAt=completedAt;
 const start=Date.parse(session.startedAt),end=Date.parse(completedAt);
 if(end<start){
  const duration=Date.parse(session.completedAt)-start;
  next.startedAt=Number.isFinite(duration)&&duration>=0?new Date(end-duration).toISOString():null;
 }
 return next;
}
function planGroup(exercises,index,count,id){if(!Number.isInteger(index)||index<0||!Number.isInteger(count)||count<2||count>6||!id||exercises.some(e=>e.supersetId===id))throw Error('Grupo no válido');const group=exercises.slice(index,index+count);if(group.length!==count||group.some(e=>e.supersetId||(e.metric||'reps')!=='reps'||!Number.isInteger(Number(e.sets))||Number(e.sets)<1||Number(e.sets)!==Number(group[0].sets)))throw Error('Selecciona ejercicios consecutivos de fuerza con igual número de series y sin grupo');return exercises.map((e,i)=>i>=index&&i<index+count?{...e,supersetId:id}:{...e})}
function plannedSetCount(exercise,isDobleJ=false){const value=exercise?.sets;if(value==null||value==='')return 0;const numeric=Number(value);if(isDobleJ&&numeric===0)return String(exercise?.reps??'').trim()?1:0;return Math.max(1,Math.min(30,Math.floor(numeric)||3))}
function moveExercise(exercises,index,direction){if(!Array.isArray(exercises))return [];if(!Number.isInteger(index)||![-1,1].includes(direction))return exercises.slice();const target=index+direction;if(index<0||index>=exercises.length||target<0||target>=exercises.length)return exercises.slice();const next=exercises.slice();[next[index],next[target]]=[next[target],next[index]];return next}
function moveDay(days,index,direction){if(!Array.isArray(days))return [];if(!Number.isInteger(index)||![-1,1].includes(direction))return days.slice();const target=index+direction;if(index<0||index>=days.length||target<0||target>=days.length)return days.slice();const next=days.slice();[next[index],next[target]]=[next[target],next[index]];return next}
function unplanGroup(exercises,id){return exercises.map(e=>{const x={...e};if(x.supersetId===id)delete x.supersetId;return x})}
function techniqueNote(value){const s=String(value??'').trim();if(s.length>240)throw Error('Máximo 240 caracteres para la técnica prevista');return s}
function techniquePlan(kind,input={}){const required=(v,min,max,step)=>{const n=number(v,min,max,step);if(n==='')throw Error('Completa los parámetros de técnica');return n};if(kind==='drop'){if(!input.reductions)return {};const values=String(input.reductions).split(',').map(x=>required(x,1,99,1));if(values.length>6)throw Error('Máximo seis reducciones');return {reductions:values}}if(['cluster','restpause'].includes(kind)){if(!input.blocks)return {};const blocks=String(input.blocks).split(',').map(x=>{const parts=x.split(':');if(parts.length!==2)throw Error('Usa repeticiones:pausa');return {reps:required(parts[0],1,10000,1),pause:required(parts[1],1,600,1)}});if(blocks.length>6)throw Error('Máximo seis bloques');return {blocks}}if(kind==='negative')return input.eccentric?{eccentric:required(input.eccentric,1,60,1)}:{};if(kind==='unilateral'){if(input.side&&!['left','right','both'].includes(input.side))throw Error('Lado no válido');return input.side?{side:input.side}:{}}return {}}
function assistance(value){return number(value,0,100000)}
root.GymTraining=Object.freeze({plannedSetCount,moveExercise,moveDay,techniquePlan,assistance,editSessionMetadata,planGroup,unplanGroup,techniqueNote,modalities,plannedTechnique,activityMode,replacePlannedExercise,editHistorical,labels,type,number,edit,completionError,copyValues,groupPair,groupMany,groupLabel,sequenceError,undoError,metricFor,cardioSummary,targets,ungroup,restAfter,seriesCount,loadRecords,summary,retrospectiveDate});
})(typeof window==='undefined'?globalThis:window);
