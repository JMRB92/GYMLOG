/* Motor de series: sin DOM, red ni almacenamiento. */
(function(root){
'use strict';
const labels=Object.freeze({normal:'Normal',warmup:'Calentamiento',failure:'Al fallo',drop:'Dropset'});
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
 return {...set,type:input.type,rir,rpe,drops};
}
function completionError(s,metric){if(type(s)!=='drop')return '';try{edit(s,{type:'drop',rir:s.rir,rpe:s.rpe,drops:s.drops},metric);return ''}catch(e){return e.message}}
function copyValues(target,source){if(!source||target.completed)return null;return {...target,weight:source.weight??'',reps:source.reps??'',duration:source.duration??'',distance:source.distance??''}}
function groupPair(exercises,id,groupId){
 const i=exercises.findIndex(e=>e.id===id),a=exercises[i],b=exercises[i+1];
 if(!a||!b||a.supersetId||b.supersetId||a.sets.some(s=>s.completed)||b.sets.some(s=>s.completed))return false;
 if(!a.sets.length||!b.sets.length||a.sets.length!==b.sets.length)return false;
 a.supersetId=b.supersetId=groupId;return true;
}
function ungroup(exercises,id){const a=exercises.find(e=>e.id===id),g=a?.supersetId;if(!g)return false;for(const e of exercises)if(e.supersetId===g)delete e.supersetId;return true}
function restAfter(exercises,ex,index){if(!ex.supersetId)return true;const pair=exercises.filter(e=>e.supersetId===ex.supersetId);return pair.length!==2||pair.every(e=>!e.sets[index]||e.sets[index].completed)}
function seriesCount(exercises){let total=0,warmup=0,work=0,dropBlocks=0;for(const e of exercises||[])for(const s of e.sets||[])if(s.completed){total++;if(type(s)==='warmup')warmup++;else work++;if(type(s)==='drop')dropBlocks+=(s.drops||[]).length}return {total,warmup,work,dropBlocks}}
function loadRecords(s){if(!s.completed||type(s)==='warmup')return [];const entries=[{weight:s.weight,reps:s.reps,drop:false},...(type(s)==='drop'&&Array.isArray(s.drops)?s.drops.map(d=>({...d,drop:true})):[])];return entries.filter(p=>p.weight!==''&&p.weight!=null&&p.reps!==''&&p.reps!=null&&Number.isFinite(Number(p.weight))&&Number(p.weight)>=0&&Number.isFinite(Number(p.reps))&&Number(p.reps)>0).map(p=>({...p,weight:Number(p.weight),reps:Number(p.reps)}))}
function summary(s){const parts=[labels[type(s)]];if(s.rir!==''&&s.rir!=null)parts.push('RIR '+s.rir);if(s.rpe!==''&&s.rpe!=null)parts.push('RPE '+s.rpe);if(type(s)==='drop'&&s.drops?.length)parts.push(s.drops.map(d=>d.weight+' × '+d.reps).join(' → '));return parts.join(' · ')}
root.GymTraining=Object.freeze({labels,type,number,edit,completionError,copyValues,groupPair,ungroup,restAfter,seriesCount,loadRecords,summary});
})(typeof window==='undefined'?globalThis:window);
