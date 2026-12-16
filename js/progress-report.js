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
 const chart=selected.map(s=>{const v=stats.sessionSummary(s);return {date:localDate(s.completedAt),label:fmtDate(s.completedAt),shortLabel:new Date(localDate(s.completedAt)+'T12:00:00').toLocaleDateString('es-ES',{day:'2-digit',month:'2-digit'}),work:v.work,volume:v.volume,unit:v.unit}});
 return {from,to,sessionCount:selected.length,summary,sessionIds:selected.map(s=>s.id),sessions:selected,chart,generatedAt,lines};
}
function period(days,now=new Date()){if(![7,30,90].includes(days))throw Error('Periodo rápido no válido');const end=new Date(now.getFullYear(),now.getMonth(),now.getDate(),12),start=new Date(end);start.setDate(start.getDate()-days+1);return {from:localDate(start),to:localDate(end)}}
function fullHistoryRange(sessions,now=new Date()){const dates=(sessions||[]).filter(s=>s?.status==='completed').map(s=>localDate(s.completedAt)).filter(validDate).sort();if(!dates.length)return null;const today=localDate(now);return {from:dates[0],to:dates[dates.length-1]>today?dates[dates.length-1]:today}}

function pdf(report){
 const esc=s=>String(s??'').replace(/[^\x20-\xff]/g,'?').replace(/([\\()])/g,'\\$1');
 const rgb=a=>a.join(' ');
 const pages=[];let ops=[],y=0;
 const rect=(x,t,w,h,c)=>ops.push(rgb(c)+' rg '+x+' '+(842-t-h)+' '+w+' '+h+' re f');
 const rule=(x1,t1,x2,t2)=>ops.push('.82 .85 .86 RG 0.8 w '+x1+' '+(842-t1)+' m '+x2+' '+(842-t2)+' l S');
 const txt=(s,x,t,z=9,b=false,c=[.14,.17,.19])=>ops.push(rgb(c)+' rg BT /'+(b?'F2':'F1')+' '+z+' Tf 1 0 0 1 '+x+' '+(842-t-z)+' Tm ('+esc(s)+') Tj ET');
 const wrap=(s,max)=>{const a=[];let v=String(s);while(v.length>max){let n=v.lastIndexOf(' ',max);if(n<25)n=max;a.push(v.slice(0,n));v=v.slice(n).trim()}a.push(v);return a};
 const start=label=>{ops=[];rect(0,0,595,92,[.07,.09,.12]);txt('GYM LOG',38,22,25,true,[1,1,1]);txt('INFORME DE PROGRESO',38,56,9,true,[.76,.83,.86]);txt(label,430,36,9,true,[.78,.91,.2]);txt('PERIODO  '+report.from+'  —  '+report.to,38,108,9,true,[.3,.34,.36]);txt('GENERADO  '+fmtDate(report.generatedAt),390,108,7,false,[.45,.48,.5]);rule(38,128,557,128);y=150};
 const finish=()=>{txt('GYM LOG · Informe local',38,812,7,false,[.48,.5,.52]);txt(String(pages.length+1),548,812,7);pages.push(ops.join('\n'))};
 start('RESUMEN');txt('Tu progreso, de un vistazo',38,y,19,true);y+=36;
 const k=[['ENTRENAMIENTOS',report.summary.sessions],['DÍAS ACTIVOS',report.summary.days],['SERIES DE TRABAJO',report.summary.work],['REPETICIONES',report.summary.reps]];
 k.forEach((v,i)=>{const x=38+i*132;rect(x,y,120,76,[.95,.96,.94]);rect(x,y,120,4,[.72,.84,.16]);txt(v[0],x+9,y+14,7,true,[.43,.47,.48]);txt(String(v[1]),x+9,y+35,22,true)});
 y+=98;txt('CARGA Y ACTIVIDAD',38,y,9,true,[.35,.39,.4]);y+=20;
 const m=[['Volumen kg',report.summary.volume.kg>0?report.summary.volume.kg.toFixed(1)+' kg × rep':'—'],['Volumen lb',report.summary.volume.lb>0?report.summary.volume.lb.toFixed(1)+' lb × rep':'—'],['Calentamiento',report.summary.warmup+' series'],['Cardio',Math.round(report.summary.cardioSeconds/60)+' min · '+report.summary.cardioKm.toFixed(2)+' km'],['Movilidad',Math.round(report.summary.mobilitySeconds/60)+' min'],['Series asistidas',report.summary.assistedSets]];
 m.forEach((v,i)=>{const x=38+(i%2)*264,t=y+Math.floor(i/2)*34;txt(v[0],x,t,8,false,[.45,.48,.5]);txt(v[1],x+100,t,9,true)});
 y+=120;
 if(report.chart?.length>=3&&new Set(report.chart.map(x=>x.date)).size>=3){
  txt('EVOLUCIÓN · SERIES DE TRABAJO POR SESIÓN',38,y,9,true,[.35,.39,.4]);y+=18;
  const data=report.chart.slice(-12),max=Math.max(1,...data.map(x=>x.work)),base=y+90;
  rule(48,base,545,base);
  data.forEach((d,i)=>{const x=55+i*(470/data.length),w=Math.min(28,420/data.length-5),h=70*d.work/max;rect(x,base-h,w,h,[.72,.84,.16]);txt(String(d.work),x,base-h-13,7,true);if(i%Math.ceil(data.length/6)===0)txt(d.shortLabel||d.label,x-5,base+8,6,false,[.43,.47,.49])});
  y=base+32;
 }
 txt('DETALLE DEL PERIODO',38,y,9,true,[.35,.39,.4]);finish();
 start('DETALLE');
 const detailStart=report.lines.indexOf('DETALLE DE ENTRENAMIENTOS');
 for(const s of report.lines.slice(detailStart<0?report.lines.length:detailStart)){
  if(!s){y+=7;continue}
  const heading=/^(RESUMEN DEL PERIODO|DETALLE DE ENTRENAMIENTOS|Nota:)/.test(s),session=/^\d+\.\s/.test(s),exercise=/^  [^\s]/.test(s),parts=wrap(s,heading?82:90),h=parts.length*12+(heading?8:0);
  if(y+h>785){finish();start('DETALLE · CONTINUACIÓN')}
  if(heading){rect(38,y-2,519,18,[.93,.95,.93]);txt(s,46,y+1,8,true,[.25,.29,.3]);y+=20}
  else{parts.forEach(p=>{txt(p,exercise?48:s.startsWith('    ')?58:38,y,exercise?9:8,session);y+=12})}
 }
 finish();
 const objs=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.map((_,i)=>(5+i*2)+' 0 R').join(' ')+'] >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'];
 pages.forEach((p,i)=>{objs.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents '+(6+i*2)+' 0 R >>');objs.push('<< /Length '+p.length+' >>\nstream\n'+p+'\nendstream')});
 let out='%PDF-1.4\n',off=[0];objs.forEach((o,i)=>{off.push(out.length);out+=(i+1)+' 0 obj\n'+o+'\nendobj\n'});const x=out.length;out+='xref\n0 '+off.length+'\n0000000000 65535 f \n'+off.slice(1).map(v=>String(v).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+off.length+' /Root 1 0 R >>\nstartxref\n'+x+'\n%%EOF\n';return Uint8Array.from(out,c=>c.charCodeAt(0))
}

root.GymProgressReport=Object.freeze({filterSessions,build,period,fullHistoryRange,pdf});
})(typeof window==='undefined'?globalThis:window);
