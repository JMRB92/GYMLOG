/* Informes PDF de progreso: lectura pura del historial, sin red ni almacenamiento. */
(function(root){
'use strict';
const validDate=value=>{if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;const [y,m,d]=value.split('-').map(Number),date=new Date(y,m-1,d,12);return date.getFullYear()===y&&date.getMonth()===m-1&&date.getDate()===d};
const localDate=value=>{const d=new Date(value);return Number.isFinite(+d)?d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'):''};
const fmtDate=value=>{const d=new Date(value);return Number.isFinite(+d)?d.toLocaleDateString('es-ES',{dateStyle:'long'}):'Fecha no disponible'};
const fmtTime=value=>{const d=new Date(value);return Number.isFinite(+d)?d.toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'}):''};
const clean=value=>String(value??'').replace(/[\r\n]+/g,' ').trim();
const num=value=>value!==''&&value!=null&&Number.isFinite(Number(value))?Number(value):null;
const unitOf=s=>['kg','lb'].includes(s?.weightUnit)?s.weightUnit:'unidad no registrada';
const technique=s=>{const out=[];if(s.type&&s.type!=='normal')out.push(({warmup:'Calentamiento',failure:'Al fallo',drop:'Dropset',restpause:'Rest-pause',cluster:'Cluster',negative:'Negativas',unilateral:'Unilateral'})[s.type]||s.type);if(s.assistance!==''&&s.assistance!=null)out.push('asistencia '+s.assistance);if(s.rir!==''&&s.rir!=null)out.push('RIR '+s.rir);if(s.rpe!==''&&s.rpe!=null)out.push('RPE '+s.rpe);if(s.side)out.push(s.side==='left'?'lado izquierdo':s.side==='right'?'lado derecho':s.side);if(s.eccentric)out.push(s.eccentric+' s excéntrica');return out.length?' ('+out.join(', ')+')':''};
function filterSessions(sessions,from,to){
 if(!validDate(from)||!validDate(to)||from>to)throw Error('Selecciona un intervalo de fechas válido.');
 return (sessions||[]).filter(s=>s?.status==='completed'&&validDate(localDate(s.completedAt))&&localDate(s.completedAt)>=from&&localDate(s.completedAt)<=to).slice().sort((a,b)=>Date.parse(a.completedAt)-Date.parse(b.completedAt)||String(a.id).localeCompare(String(b.id)));
}
function build(sessions,from,to,generatedAt=new Date(),stats=root.GymStats){
 const selected=filterSessions(sessions,from,to),summary={sessions:selected.length,days:new Set(selected.map(s=>localDate(s.completedAt))).size,work:0,warmup:0,reps:0,volume:{kg:0,lb:0,unknown:0},cardioSeconds:0,cardioKm:0,mobilitySeconds:0,assistedSets:0};
 for(const session of selected){const v=stats.sessionSummary(session);summary.work+=v.work;summary.warmup+=v.warmup;summary.assistedSets+=v.assistedSets;summary.reps+=v.reps;summary.cardioSeconds+=v.cardioSeconds;summary.cardioKm+=v.cardioKm;summary.mobilitySeconds+=v.mobilitySeconds;summary.volume[v.unit==='kg'?'kg':v.unit==='lb'?'lb':'unknown']+=v.volume}
 const lines=['GYM LOG · INFORME DE PROGRESO','Periodo: '+from+' a '+to,'Generado: '+fmtDate(generatedAt)+' · '+fmtTime(generatedAt),'','RESUMEN DEL PERIODO','Entrenamientos: '+summary.sessions,'Días entrenados: '+summary.days,'Series de fuerza: '+summary.work,'Series de calentamiento: '+summary.warmup,'Repeticiones registradas: '+summary.reps,'Volumen externo: '+summary.volume.kg.toFixed(2)+' kg × rep · '+summary.volume.lb.toFixed(2)+' lb × rep','Unidad histórica desconocida: '+summary.volume.unknown.toFixed(2)+' unidades × rep','Series asistidas (separadas del volumen): '+summary.assistedSets,'Cardio: '+Math.round(summary.cardioSeconds/60*10)/10+' min · '+summary.cardioKm.toFixed(2)+' km','Movilidad / duración: '+Math.round(summary.mobilitySeconds/60*10)/10+' min','','DETALLE DE ENTRENAMIENTOS'];
 if(!selected.length)lines.push('No hay entrenamientos completados en este periodo.');
 for(const [index,s] of selected.entries()){
  const v=stats.sessionSummary(s),unit=unitOf(s);
  lines.push('',(index+1)+'. '+fmtDate(s.completedAt)+' · '+fmtTime(s.completedAt),clean(s.routineNameSnapshot||'Entrenamiento')+' · '+clean(s.dayNameSnapshot||''),'Series de trabajo: '+v.work+' · Calentamiento: '+v.warmup+' · Volumen: '+v.volume.toFixed(2)+' '+unit+' × rep');
  for(const e of s.exercises||[]){
   const completed=(e.sets||[]).filter(x=>x?.completed===true);if(!completed.length)continue;
   lines.push('  '+clean(e.exerciseNameSnapshot||e.name||'Ejercicio')+(e.variant?' · '+clean(e.variant):''));
   for(const [i,set] of completed.entries()){
    if(e.metric==='cardio'||e.metric==='duration'){
     const details=[num(set.duration)!==null?set.duration+' s':'',num(set.distance)!==null?set.distance+' km':'',num(set.resistance)!==null?'resistencia '+set.resistance:'',num(set.incline)!==null?'inclinación '+set.incline+' %':''].filter(Boolean).join(' · ');
     lines.push('    Serie '+(i+1)+': '+(details||'sin métricas adicionales')+technique(set));continue;
    }
    const weight=num(set.weight),reps=num(set.reps),load=weight===null?'sin carga registrada':weight+' '+unit;
    lines.push('    Serie '+(i+1)+': '+load+(reps!==null?' × '+reps+' rep':'')+technique(set));
    if(set.type==='drop'&&Array.isArray(set.drops))for(const d of set.drops)lines.push('      Reducción: '+(num(d.weight)??'—')+' '+unit+' × '+(num(d.reps)??'—')+' rep');
    if(['restpause','cluster'].includes(set.type)&&Array.isArray(set.blocks))for(const block of set.blocks)lines.push('      Bloque: '+(num(block.reps)??'—')+' rep · pausa '+(num(block.pause)??'—')+' s');
   }
  }
 }
 lines.push('','Nota: el volumen es carga × repeticiones cuando existe una unidad comparable. No se mezclan kg, lb ni registros sin unidad.');
 return {from,to,sessionCount:selected.length,summary,sessionIds:selected.map(s=>s.id),lines};
}
function period(days,now=new Date()){if(![7,30].includes(days))throw Error('Periodo rápido no válido');const end=new Date(now.getFullYear(),now.getMonth(),now.getDate(),12),start=new Date(end);start.setDate(start.getDate()-days+1);return {from:localDate(start),to:localDate(end)}}
root.GymProgressReport=Object.freeze({filterSessions,build,period});
})(typeof window==='undefined'?globalThis:window);
