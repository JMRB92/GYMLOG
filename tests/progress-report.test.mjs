import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
await import('../js/stats.js');
await import('../js/progress-report.js');
const R=globalThis.GymProgressReport;
const base={id:'s1',status:'completed',startedAt:'2026-12-10T17:00:00.000Z',completedAt:'2026-12-10T18:00:00.000Z',routineNameSnapshot:'Torso',dayNameSnapshot:'Día A',weightUnit:'kg',exercises:[
 {id:'e1',name:'Press de pecho',sets:[{id:'a',completed:true,weight:40,reps:12,type:'normal'},{id:'b',completed:true,weight:42.5,reps:10,type:'drop',drops:[{weight:30,reps:8}],rir:1},{id:'c',completed:true,weight:20,reps:5,type:'warmup'}]},
 {id:'e2',name:'Jalón',sets:[{id:'d',completed:true,weight:50,reps:10,type:'restpause',blocks:[{reps:3,pause:20}]}]},
 {id:'e3',name:'Cinta',metric:'cardio',sets:[{id:'f',completed:true,duration:900,distance:1.5}]},
 {id:'e4',name:'Movilidad',metric:'duration',sets:[{id:'g',completed:true,duration:60}]}
]};
test('Filtra sesiones completadas dentro del intervalo inclusivo y ordena sin mutar',()=>{
 const old={...base,id:'old',completedAt:'2026-12-01T10:00:00Z'},future={...base,id:'future',completedAt:'2026-12-16T10:00:00Z'},open={...base,id:'open',status:'active'};
 const input=[future,base,old,open],out=R.filterSessions(input,'2026-12-10','2026-12-10');
 assert.deepEqual(out.map(x=>x.id),['s1']);assert.equal(input[0].id,'future');
});
test('Rechaza fechas personalizadas imposibles o invertidas',()=>{
 assert.throws(()=>R.filterSessions([],'2026-02-30','2026-03-01'));
 assert.throws(()=>R.filterSessions([],'2026-12-11','2026-12-10'));
});
test('Informe detalla sesiones, ejercicios, series, técnicas, dropsets, bloques y métricas cardio/movilidad',()=>{
 const report=R.build([base],'2026-12-10','2026-12-10',new Date('2026-12-15T12:00:00Z'));
 const joined=report.lines.join('\n');
 for(const part of ['Torso','Día A','Press de pecho','40 kg × 12 rep','42.5 kg × 10 rep','Reducción: 30 kg × 8 rep','Jalón','Bloque: 3 rep · pausa 20 s','Cinta','900 s · 1.5 km','Movilidad','60 s'])assert.ok(joined.includes(part),part);
 assert.equal(report.sessionCount,1);assert.ok(joined.includes('10 de diciembre de 2026'));
});
test('Resumen usa estadísticas existentes y mantiene unidades separadas',()=>{
 const pounds={...base,id:'lb',completedAt:'2026-12-11T18:00:00Z',weightUnit:'lb',exercises:[{id:'x',name:'Row',sets:[{id:'x1',completed:true,weight:100,reps:5}]}]};
 const unknown={...base,id:'unknown',completedAt:'2026-12-12T18:00:00Z',weightUnit:'unknown',exercises:[{id:'u',name:'Press',sets:[{id:'u1',completed:true,weight:20,reps:5}]}]};
 const result=R.build([base,pounds,unknown],'2026-12-10','2026-12-12');
 assert.equal(result.summary.sessions,3);assert.equal(result.summary.volume.kg,40*12+42.5*10+30*8+50*13);
 assert.equal(result.summary.volume.lb,500);assert.equal(result.summary.volume.unknown,100);
 assert.equal(result.summary.cardioSeconds,900);assert.equal(result.summary.mobilitySeconds,60);
});
test('Ventanas rápidas incluyen hoy y exactamente 7 o 30 días naturales',()=>{
 assert.deepEqual(R.period(7,new Date('2026-12-15T23:00:00')), {from:'2026-12-09',to:'2026-12-15'});
 assert.deepEqual(R.period(30,new Date('2026-12-15T23:00:00')), {from:'2026-11-16',to:'2026-12-15'});
});
test('El informe completo abarca todo el historial completado y omite filtros cuando está vacío',()=>{
 const old={...base,id:'old',completedAt:'2024-01-03T18:00:00Z'};
 const future={...base,id:'future',completedAt:'2026-12-16T18:00:00Z'};
 const active={...base,id:'active',status:'active',completedAt:'2026-12-15T18:00:00Z'};
 assert.deepEqual(R.fullHistoryRange([base,old,active,future],new Date('2026-12-15T12:00:00Z')),{from:'2024-01-03',to:'2026-12-16'});
 assert.equal(R.fullHistoryRange([active],new Date('2026-12-15T12:00:00Z')),null);
 const range=R.fullHistoryRange([base,old],new Date('2026-12-15T12:00:00Z'));
 assert.deepEqual(range,{from:'2024-01-03',to:'2026-12-15'});
 const report=R.build([base,old],range.from,range.to);
 assert.equal(report.sessionCount,2);
 const bytes=R.pdf(report);
 assert.ok(bytes instanceof Uint8Array);assert.ok(new TextDecoder('latin1').decode(bytes).startsWith('%PDF-1.4'));
});
test('No modifica las sesiones ni los identificadores del historial',()=>{
 const original=structuredClone(base);R.build([base],'2026-12-10','2026-12-10');assert.deepEqual(base,original);assert.equal(base.id,'s1');
});

test('La descarga real del PDF crea un Blob application/pdf y activa el enlace',async()=>{
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
 const start=html.indexOf('function download('),end=html.indexOf(String.fromCharCode(10),start);
 assert.ok(start>=0&&end>start,'función download presente en la aplicación');
 assert.ok(html.includes('const bytes=api.pdf(report);'),'el manejador genera el PDF');
 assert.ok(html.includes("download(bytes,'gymlog-progreso-"),'el manejador entrega el PDF a download');
 let blobSeen=null,clicked=false,revoked=null;
 const context={Blob,URL:{createObjectURL(blob){blobSeen=blob;return 'blob:test-pdf'},revokeObjectURL(url){revoked=url}},document:{createElement(tag){assert.equal(tag,'a');return {click(){clicked=true}}}},setTimeout(){}};
 const download=vm.runInNewContext('('+html.slice(start,end)+')',context);
 const report=R.build([base],'2026-12-10','2026-12-10');
 const bytes=R.pdf(report);
 download(bytes,'gymlog-progreso-completo-test.pdf','application/pdf');
 assert.ok(blobSeen instanceof Blob);assert.equal(blobSeen.type,'application/pdf');
 assert.equal(clicked,true);assert.equal(revoked,null);
 assert.deepEqual(new Uint8Array(await blobSeen.arrayBuffer()),bytes);
});
test('PDF generado localmente tiene cabecera y cierre válidos',async()=>{
 await import('../js/exchange.js');
 const report=R.build([base],'2026-12-10','2026-12-10');
 const pdf=globalThis.GymExchange.pdf(report.lines);
 const text=new TextDecoder('latin1').decode(pdf);
 assert.ok(text.startsWith('%PDF-1.4'));
 assert.ok(text.includes('%%EOF'));
 assert.ok(pdf.length>500);
});


test('PDF premium muestra resumen y gráfico solo con datos suficientes',()=>{
 const sessions=[base,{...base,id:'s2',completedAt:'2026-12-11T18:00:00Z'},{...base,id:'s3',completedAt:'2026-12-12T18:00:00Z'}];
 const report=R.build(sessions,'2026-12-10','2026-12-12'),raw=new TextDecoder('latin1').decode(R.pdf(report));
 assert.ok(raw.startsWith('%PDF-1.4'));assert.ok(raw.includes('GYM LOG'));assert.ok(raw.includes('RESUMEN'));assert.ok(raw.includes('EVOLUCI'));assert.ok(raw.includes('%%EOF'));
});
test('PDF premium omite gráfico con pocos datos y conserva el detalle',()=>{
 const report=R.build([base],'2026-12-10','2026-12-10'),raw=new TextDecoder('latin1').decode(R.pdf(report));
 assert.ok(!raw.includes('EVOLUCI'));assert.ok(raw.includes('Press de pecho'));assert.ok(raw.includes('%%EOF'));
});

test('PDF premium no repite el resumen en las páginas de detalle y conserva el índice xref',()=>{
 const report=R.build([base],'2026-12-10','2026-12-10',new Date('2026-12-16T10:00:00Z'));
 const raw=new TextDecoder('latin1').decode(R.pdf(report));
 assert.ok(!raw.includes('RESUMEN DEL PERIODO'));
 const nl=String.fromCharCode(10),start=raw.indexOf('startxref'+nl);
 assert.ok(start>=0,'startxref presente');
 const offset=Number(raw.slice(start+10).split(nl)[0]);assert.ok(raw.slice(offset).startsWith('xref'+nl),'xref apunta a su tabla');
 assert.match(raw,/GENERADO/);
});
test('PDF premium pagina historiales extensos y mantiene referencias de objetos válidas',()=>{
 const sessions=Array.from({length:40},(_,i)=>{
  const d=new Date(Date.UTC(2026,9,1+i,18));
  return {...base,id:'long-'+i,completedAt:d.toISOString()};
 });
 const report=R.build(sessions,'2026-10-01','2026-11-09',new Date('2026-11-10T12:00:00Z'));
 const raw=new TextDecoder('latin1').decode(R.pdf(report));
 const pages=Number(raw.split('/Type /Pages /Count ')[1]?.split(' ')[0]||0);
 assert.ok(pages>=3,'el informe extenso se divide en varias páginas');
 assert.equal(raw.split('/Type /Page /Parent').length-1,pages);
 const nl=String.fromCharCode(10),start=raw.indexOf('startxref'+nl);
 const offset=Number(raw.slice(start+10).split(nl)[0]);assert.ok(raw.slice(offset).startsWith('xref'+nl),'xref apunta a su tabla');
 assert.ok(raw.includes('Press de pecho'));
});

test('PDF referencia correctamente los objetos de página y sus flujos de contenido',()=>{
 const report=R.build([base],'2026-12-10','2026-12-10',new Date('2026-12-16T10:00:00Z'));
 const raw=new TextDecoder('latin1').decode(R.pdf(report));
 const kids=raw.match(/\/Kids \[([^\]]+)\]/)?.[1]?.match(/\d+ 0 R/g)||[];
 const count=Number(raw.match(/\/Type \/Pages \/Count (\d+)/)?.[1]);
 assert.equal(kids.length,count);
 for(const ref of kids){
  const pageId=Number(ref.split(' ')[0]);
  const pageObjectStart=raw.indexOf(pageId+' 0 obj\n');
  const pageObjectEnd=raw.indexOf('\nendobj',pageObjectStart);
  const pageObject=raw.slice(pageObjectStart,pageObjectEnd);
  assert.ok(pageObject.includes('/Type /Page'),'referencia un objeto de página');
  assert.ok(pageObject.includes('/Contents '+(pageId+1)+' 0 R'),'la página apunta al flujo correcto');
  const contentObjectStart=raw.indexOf((pageId+1)+' 0 obj\n');
  const streamStart=raw.indexOf('stream\n',contentObjectStart);
  const streamEnd=raw.indexOf('\nendstream',streamStart);
  const streamBody=raw.slice(streamStart+7,streamEnd);
  assert.ok(streamStart>contentObjectStart&&streamEnd>streamStart,'cada página tiene un flujo de contenido');
  assert.ok(streamBody.includes('BT'),'el flujo de cada página contiene texto visible');
 }
});
test('periodos rápidos incluyen semana, mes y tres meses',()=>{
 assert.equal(R.period(7,new Date('2026-12-16T12:00:00')).from,'2026-12-10');
 assert.equal(R.period(30,new Date('2026-12-16T12:00:00')).from,'2026-11-17');
 assert.equal(R.period(90,new Date('2026-12-16T12:00:00')).from,'2026-09-18');
});


test('La vista Descargar progreso conserva la barra de navegación de pestañas',async()=>{
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
 assert.match(html,/const tabbar=.*gl-progress-tabs.*data-prog-tab/,'la barra compartida contiene las cinco pestañas');
 assert.match(html,/if\(tab==='download'\)return .*\+tabbar\+body;/,'la vista de descarga incluye la barra antes del formulario PDF');
});


test('La descarga PDF ofrece exactamente último mes, últimos tres meses e histórico',async()=>{
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
 const start=html.indexOf("}else if(tab==='download'){");
 const end=html.indexOf("}else if(tab==='muscles')",start);
 assert.ok(start>=0&&end>start,'vista de descarga localizada');
 const view=html.slice(start,end);
 for(const label of ['Último mes','Últimos 3 meses','Histórico','Descargar PDF'])assert.ok(view.includes(label),label);
 assert.equal((view.match(/data-export-period=/g)||[]).length,1,'los selectores se generan desde una única lista de tres opciones');
 assert.ok(view.includes("[['month','Último mes'],['quarter','Últimos 3 meses'],['history','Histórico']]"));
 const handler=html.slice(html.indexOf("else if(a==='export-progress-pdf')"),html.indexOf("else if(a==='session-pdf')"));
 assert.ok(handler.includes("api.fullHistoryRange(db.sessions,new Date())"),'el histórico utiliza todas las sesiones completadas');
 assert.ok(handler.includes('api.period(30,new Date())'),'último mes usa 30 días');
 assert.ok(handler.includes('api.period(90,new Date())'),'tres meses usa 90 días');
});
