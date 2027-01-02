/* Componentes de presentación independientes. Sin red ni almacenamiento. */
(function(root){
 'use strict';
 const paths={
 water:'<path d="M12 3C9 8 5 12 5 15a7 7 0 0 0 14 0c0-3-4-7-7-12z"/>',
 home:'<path d="M3 10 12 3l9 7v11h-6v-7H9v7H3z"/>',
 workout:'<path d="M6 4v16M3 8v8M18 4v16M21 8v8M6 12h12"/>',
 library:'<path d="M3 4h6v16H3zM10 4h5v16h-5zM16 5l4-1 4 15-4 1z"/>',
 stretching:'<path d="M12 3v4M8 7l4 4 4-4M12 11v4M7 21l5-6 5 6M5 13h14"/>',
 progress:'<path d="M3 3v18h18M6 15l5-5 4 3 6-7"/>',
 more:'<path d="M4 6h16M4 12h16M4 18h16"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18"/>',
 calculator:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h2M14 12h2M8 16h2M14 16h2"/>',
 settings:'<circle cx="12" cy="12" r="3"/><path d="M19 15a2 2 0 0 0 .3 2l-2 2a2 2 0 0 0-2-.3 2 2 0 0 0-1.2 1.8h-2.8a2 2 0 0 0-1.2-1.8 2 2 0 0 0-2 .3l-2-2a2 2 0 0 0 .3-2A2 2 0 0 0 4 14v-3a2 2 0 0 0 1.7-1.2 2 2 0 0 0-.3-2l2-2a2 2 0 0 0 2 .3A2 2 0 0 0 10.6 4h2.8a2 2 0 0 0 1.2 1.8 2 2 0 0 0 2-.3l2 2a2 2 0 0 0-.3 2A2 2 0 0 0 20 11v3a2 2 0 0 0-1 1z"/>',
 pro:'<path d="m12 2 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 8.6l6.2-.9L12 2z"/>',
 database:'<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v7c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12v7c0 1.7 3.6 3 8 3s8-1.3 8-3v-7"/>',
 timer:'<circle cx="12" cy="13" r="8"/><path d="M10 2h4M12 9v5l3 2"/>'
 };
 const icon=name=>'<svg class="gl-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(paths[name]||paths.more)+'</svg>';
 const navigation=[['home','Inicio','home'],['routines','Entrenar','workout'],['stretching','Estirar','stretching'],['library','Ejercicios','library'],['progress','Progreso','progress'],['water','Agua','water'],['more','Más','more']];
 function navMarkup(){return navigation.map(([page,label,i])=>'<button type="button" data-page="'+page+'">'+icon(i)+'<span>'+label+'</span></button>').join('')}
 function activePage(page){return ['workout','timer','planner','generator'].includes(page)?'routines':['history','muscle','stats','records','body','goals','progress-detail'].includes(page)?'progress':['nutrition','pro','settings','calculators','sport-calcs','academy','exchange','coach'].includes(page)?'more':page}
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
  return '<div class="title">Tu entrenamiento</div><section class="card gl-week-panel"><div class="row between"><b>Esta semana</b><button class="ghost" data-go="history">Historial</button></div><div class="gl-stats"><div><strong>'+v.count+'</strong><span>Entrenamientos</span></div><div><strong>'+v.sets+'</strong><span>Series completadas</span></div></div><div class="gl-week-days">'+days+'</div></section>';
 }
 function moreMarkup(){return '<div class="title">Más herramientas</div><div class="gl-shortcuts">'+[['pro','GYM LOG PRO','pro'],['calculators','Calculadoras','calculator'],['timer','Temporizador','timer'],['academy','Ayuda y guías','library'],['exchange','Mis datos','database'],['settings','Ajustes','settings']].map(([page,label,i])=>'<button class="gl-shortcut" data-go="'+page+'">'+icon(i)+'<span>'+label+'</span></button>').join('')+'</div><div class="card"><p class="muted small">Tus datos se guardan en este dispositivo.</p><div class="actions"><button class="secondary" data-action="show-privacy">Privacidad</button><button class="secondary" data-action="share-link">Compartir GYM LOG</button></div></div>'}
 root.GymUI=Object.freeze({icon,navigation,navMarkup,activePage,theme,weeklySummary,dashboard,moreMarkup});
})(typeof window==='undefined'?globalThis:window);
