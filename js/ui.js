/* Componentes de presentación independientes. Sin red ni almacenamiento. */
(function(root){
 'use strict';
 const paths={
 home:'<path d="M3 10 12 3l9 7v11h-6v-7H9v7H3z"/>',
 workout:'<path d="M6 4v16M3 8v8M18 4v16M21 8v8M6 12h12"/>',
 library:'<path d="M3 4h6v16H3zM10 4h5v16h-5zM16 5l4-1 4 15-4 1z"/>',
 progress:'<path d="M3 3v18h18M6 15l5-5 4 3 6-7"/>',
 more:'<path d="M4 6h16M4 12h16M4 18h16"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18"/>',
 calculator:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h2M14 12h2M8 16h2M14 16h2"/>',
 settings:'<circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3"/>',
 timer:'<circle cx="12" cy="13" r="8"/><path d="M10 2h4M12 9v5l3 2"/>'
 };
 const icon=name=>'<svg class="gl-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(paths[name]||paths.more)+'</svg>';
 const navigation=[['home','Inicio','home'],['routines','Entrenar','workout'],['library','Biblioteca','library'],['progress','Progreso','progress'],['more','Más','more']];
 function navMarkup(){return navigation.map(([page,label,i])=>'<button type="button" data-page="'+page+'">'+icon(i)+'<span>'+label+'</span></button>').join('')}
 function activePage(page){return ['workout','timer','planner','generator'].includes(page)?'routines':['history','muscle','stats','records','body','goals'].includes(page)?'progress':['settings','calculators','sport-calcs','academy','exchange','coach'].includes(page)?'more':page}
 function theme(value){return ['light','dark','auto'].includes(value)?value:'auto'}
 function weeklySummary(sessions,at=new Date()){
  const start=new Date(at);start.setHours(0,0,0,0);start.setDate(start.getDate()-(start.getDay()+6)%7);
  const end=new Date(start);end.setDate(end.getDate()+7);
  const days=Array(7).fill(0);let count=0,sets=0;
  for(const s of sessions||[]){const d=new Date(s.completedAt);if(s.status!=='completed'||!Number.isFinite(+d)||d<start||d>=end||d>at)continue;count++;days[(d.getDay()+6)%7]++;for(const e of s.exercises||[])for(const x of e.sets||[])if(x.completed===true)sets++}
  return {count,sets,days};
 }
 function dashboard(data,escape,at=new Date()){
  const v=weeklySummary(data.sessions,at);
  const days=['L','M','X','J','V','S','D'].map((d,i)=>'<div class="gl-day"><span>'+d+'</span><span class="gl-day-dot '+(v.days[i]?'is-done':'')+'" aria-label="'+v.days[i]+' entrenamientos">'+(v.days[i]?v.days[i]:'–')+'</span></div>').join('');
  return '<section class="gl-hero"><div class="gl-eyebrow">TU CENTRO DE ENTRENAMIENTO</div><h1>Tu entrenamiento</h1><p>'+escape(at.toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long'}))+'</p><button data-go="routines">'+icon('workout')+' '+(data.activeSession?'Mis rutinas':'Elegir entrenamiento')+'</button></section><section class="card gl-week"><div class="section-head"><div class="subtitle">Esta semana</div><button class="ghost" data-go="history">Historial</button></div><div class="gl-week-days">'+days+'</div><div class="gl-stats"><div><span>Entrenamientos</span><strong>'+v.count+'</strong></div><div><span>Series registradas</span><strong>'+v.sets+'</strong></div></div></section>';
 }
 function moreMarkup(){return '<div class="title">Más herramientas</div><div class="gl-shortcuts">'+[['calculators','Calculadoras','calculator'],['history','Historial','calendar'],['timer','Temporizador','timer'],['body','Evolución corporal','progress'],['goals','Objetivos y logros','progress'],['academy','GYM LOG Academy','library'],['coach','GYM LOG Coach','workout'],['exchange','Importar y exportar','settings'],['settings','Ajustes y recuperación','settings']].map(([page,label,i])=>'<button class="gl-shortcut" data-go="'+page+'">'+icon(i)+'<span>'+label+'</span></button>').join('')+'</div><div class="card"><p class="muted small">Tus datos se guardan en este dispositivo.</p><button class="secondary" data-action="share-link">Compartir GYM LOG</button></div>'}
 root.GymUI=Object.freeze({icon,navigation,navMarkup,activePage,theme,weeklySummary,dashboard,moreMarkup});
})(typeof window==='undefined'?globalThis:window);
