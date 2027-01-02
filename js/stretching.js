/* Catálogo independiente de estiramientos. No crea sesiones ni ejercicios de fuerza. */
(function(root){
 'use strict';
 const CATALOG=[
  {id:'cuello-lateral',name:'Cuello lateral',muscle:'Cuello',image:'01_cuello_lateral.webp',mode:'sides',seconds:30,instructions:'Inclina suavemente la cabeza hacia un hombro, sin elevarlo. Mantén el tronco erguido y no tires de la cabeza.'},
  {id:'trapecio',name:'Trapecio',muscle:'Trapecio',image:'02_trapecio.webp',mode:'sides',seconds:30,instructions:'Inclina la cabeza hacia un lado y lleva ligeramente la barbilla hacia el pecho. Mantén el hombro contrario relajado.'},
  {id:'deltoides-anterior',name:'Deltoides anterior',muscle:'Deltoides anterior',image:'03_deltoides_anterior.webp',mode:'sides',seconds:30,instructions:'Lleva el brazo suavemente hacia atrás con el codo extendido. Mantén el pecho abierto y evita arquear la espalda.'},
  {id:'deltoides-posterior',name:'Deltoides posterior',muscle:'Deltoides posterior',image:'04_deltoides_posterior.webp',mode:'sides',seconds:30,instructions:'Cruza el brazo por delante del pecho y acércalo suavemente con la otra mano. Mantén el hombro bajo.'},
  {id:'triceps-tras-nuca',name:'Tríceps tras nuca',muscle:'Tríceps',image:'05_triceps_tras_nuca.webp',mode:'sides',seconds:30,instructions:'Flexiona un codo por detrás de la cabeza y acompáñalo suavemente con la otra mano. No fuerces el cuello.'},
  {id:'biceps-pared',name:'Bíceps en pared',muscle:'Bíceps',image:'06_biceps_en_pared.webp',mode:'sides',seconds:30,instructions:'Apoya la palma y el brazo en la pared, gira el tronco en sentido contrario hasta notar tensión suave en la parte anterior del brazo.'},
  {id:'flexores-muneca',name:'Flexores de muñeca',muscle:'Antebrazo anterior',image:'07_flexores_de_muneca.webp',mode:'sides',seconds:30,instructions:'Extiende el codo y lleva suavemente los dedos hacia atrás con la otra mano, sin bloquear ni forzar la muñeca.'},
  {id:'extensores-muneca',name:'Extensores de muñeca',muscle:'Antebrazo posterior',image:'08_extensores_de_muneca.webp',mode:'sides',seconds:30,instructions:'Extiende el codo y flexiona suavemente la muñeca hacia abajo ayudándote con la otra mano.'},
  {id:'pecho-puerta',name:'Pecho en puerta',muscle:'Pectoral mayor',image:'09_pecho_en_puerta.webp',mode:'sides',seconds:30,instructions:'Apoya el antebrazo en el marco con el codo aproximadamente a la altura del hombro. Da un pequeño paso y gira el pecho.'},
  {id:'pectoral-menor',name:'Pectoral menor',muscle:'Pectoral menor',image:'10_pectoral_menor.webp',mode:'sides',seconds:30,instructions:'Apoya el brazo por encima de la altura del hombro y gira el tronco suavemente hacia fuera, manteniendo las costillas controladas.'},
  {id:'espalda-alta',name:'Espalda alta',muscle:'Romboides',image:'11_espalda_alta.webp',mode:'both',seconds:45,instructions:'Entrelaza las manos delante del cuerpo, empuja las palmas hacia delante y separa suavemente las escápulas.'},
  {id:'dorsal-pared',name:'Dorsal en pared',muscle:'Dorsal ancho',image:'12_dorsal_en_pared.webp',mode:'sides',seconds:30,instructions:'Apoya una mano alta en la pared y lleva la cadera hacia atrás y al lado contrario, manteniendo la espalda larga.'},
  {id:'gato-vaca',name:'Gato-vaca',muscle:'Columna',image:'13_gato_vaca.webp',mode:'both',seconds:60,movement:true,instructions:'En cuadrupedia, alterna lentamente redondear la espalda y extenderla con suavidad. Coordina el movimiento con la respiración.'},
  {id:'postura-nino',name:'Postura del niño',muscle:'Espalda',image:'14_postura_del_nino.webp',mode:'both',seconds:60,instructions:'Lleva la cadera hacia los talones y extiende los brazos al frente. Respira con calma y adapta la apertura de las rodillas.'},
  {id:'postura-cachorro',name:'Postura del cachorro',muscle:'Dorsal y hombros',image:'15_postura_del_cachorro.webp',mode:'both',seconds:45,instructions:'Desde cuadrupedia, camina con las manos hacia delante y acerca el pecho al suelo sin forzar la zona lumbar.'},
  {id:'torsion-tumbado',name:'Torsión tumbado',muscle:'Oblicuos',image:'16_torsion_tumbado.webp',mode:'sides',seconds:30,instructions:'Tumbado boca arriba, deja caer las rodillas hacia un lado con los hombros apoyados. Gira solo hasta donde resulte cómodo.'},
  {id:'cobra-suave',name:'Cobra suave',muscle:'Abdomen',image:'17_cobra_suave.webp',mode:'both',seconds:30,instructions:'Boca abajo, apoya las manos y eleva suavemente el pecho. Mantén la pelvis apoyada y no comprimas la zona lumbar.'},
  {id:'oblicuo-pie',name:'Oblicuo de pie',muscle:'Oblicuo',image:'18_oblicuo_de_pie.webp',mode:'sides',seconds:30,instructions:'Eleva un brazo y flexiona el tronco hacia el lado contrario sin girar la pelvis ni inclinarte hacia delante.'},
  {id:'figura-4',name:'Figura 4 tumbado',muscle:'Glúteo',image:'19_figura_4_tumbado.webp',mode:'sides',seconds:30,instructions:'Cruza un tobillo sobre la rodilla contraria y acerca las piernas al pecho hasta notar tensión suave en el glúteo.'},
  {id:'paloma-suave',name:'Paloma suave',muscle:'Glúteo',image:'20_paloma_suave.webp',mode:'sides',seconds:30,instructions:'Coloca una pierna flexionada delante y la otra extendida atrás. Mantén la pelvis estable y usa apoyo si lo necesitas.'},
  {id:'gluteo-medio',name:'Glúteo medio',muscle:'Glúteo medio',image:'21_gluteo_medio.webp',mode:'sides',seconds:30,instructions:'Cruza una pierna y lleva la cadera suavemente hacia el lado contrario, sin girar el tronco.'},
  {id:'flexor-cadera',name:'Flexor de cadera',muscle:'Psoas',image:'22_flexor_de_cadera.webp',mode:'sides',seconds:30,instructions:'En posición de zancada con una rodilla apoyada, lleva la pelvis ligeramente hacia delante manteniendo el abdomen activo.'},
  {id:'mariposa',name:'Mariposa',muscle:'Aductores',image:'23_mariposa.webp',mode:'both',seconds:45,instructions:'Junta las plantas de los pies y deja que las rodillas bajen por su propio peso. Mantén la espalda larga.'},
  {id:'rotacion-90-90',name:'Rotación 90/90',muscle:'Cadera',image:'24_rotacion_90_90.webp',mode:'alternating',seconds:30,relatedExerciseId:'tamadu-1884',instructions:'Sentado con ambas rodillas flexionadas, cambia lentamente las piernas de un lado al otro manteniendo el tronco erguido.'},
  {id:'cuadriceps-pie',name:'Cuádriceps de pie',muscle:'Cuádriceps',image:'25_cuadriceps_de_pie.webp',mode:'sides',seconds:30,instructions:'De pie, acerca el talón al glúteo sujetando el empeine. Mantén las rodillas próximas y la pelvis neutra.'},
  {id:'isquios-sentado',name:'Isquios sentado',muscle:'Isquiotibiales',image:'26_isquios_sentado.webp',mode:'both',seconds:45,instructions:'Extiende las piernas sentado y flexiona desde la cadera con la espalda larga. No rebotes ni busques tocar los pies.'},
  {id:'isquios-pie',name:'Isquios de pie',muscle:'Isquiotibiales',image:'27_isquios_de_pie.webp',mode:'sides',seconds:30,instructions:'Apoya un talón delante con la rodilla extendida y lleva la cadera atrás, manteniendo la espalda recta.'},
  {id:'aductor-lateral',name:'Aductor lateral',muscle:'Aductores',image:'28_aductor_lateral.webp',mode:'sides',seconds:30,instructions:'Abre las piernas y desplaza la cadera hacia un lado flexionando esa rodilla. Mantén la otra pierna extendida.'},
  {id:'banda-iliotibial',name:'Banda iliotibial',muscle:'Tensor de la fascia lata',image:'29_banda_iliotibial.webp',mode:'sides',seconds:30,instructions:'Cruza una pierna por detrás y desplaza la cadera hacia el lado contrario, sin inclinar el tronco hacia delante.'},
  {id:'gemelo-pared',name:'Gemelo en pared',muscle:'Gemelos',image:'30_gemelo_en_pared.webp',mode:'sides',seconds:30,instructions:'Apoya las manos en la pared, lleva una pierna atrás con la rodilla extendida y acerca el talón al suelo.'},
  {id:'soleo',name:'Sóleo',muscle:'Sóleo',image:'31_soleo.webp',mode:'sides',seconds:30,instructions:'En posición de zancada contra la pared, flexiona ligeramente la rodilla trasera manteniendo el talón apoyado.'},
  {id:'tibial-anterior',name:'Tibial anterior',muscle:'Tibial anterior',image:'32_tibial_anterior.webp',mode:'both',seconds:30,instructions:'Arrodíllate con los empeines apoyados y siéntate suavemente hacia los talones. Reduce el recorrido si molesta.'},
  {id:'planta-pie',name:'Planta del pie',muscle:'Fascia plantar',image:'33_planta_del_pie.webp',mode:'sides',seconds:30,instructions:'Sentado, lleva los dedos del pie suavemente hacia la espinilla para tensar la planta. Puedes masajear con la mano.'},
  {id:'movilidad-tobillo',name:'Movilidad de tobillo',muscle:'Tobillo',image:'34_movilidad_de_tobillo.webp',mode:'sides',seconds:30,existingExerciseId:'tamadu-1865',instructions:'Lleva la rodilla hacia delante sobre el pie manteniendo el talón apoyado. Muévete despacio y sin rebotes.'},
  {id:'rodillas-pecho',name:'Rodillas al pecho',muscle:'Espalda baja',image:'35_rodillas_al_pecho.webp',mode:'both',seconds:45,instructions:'Tumbado boca arriba, acerca las rodillas al pecho y sujétalas suavemente. Mantén la respiración fluida.'},
  {id:'puente-gluteos',name:'Puente de glúteos',muscle:'Glúteos',image:'36_puente_de_gluteos.webp',mode:'both',seconds:30,instructions:'Tumbado con rodillas flexionadas, eleva la pelvis hasta alinear caderas y tronco. Mantén la posición sin arquear la espalda.'},
  {id:'pecho-esquina',name:'Pecho en esquina',muscle:'Pectoral',image:'37_pecho_en_esquina.webp',mode:'both',seconds:45,instructions:'Apoya ambos antebrazos en las paredes de una esquina y avanza el pecho suavemente, sin elevar los hombros.'},
  {id:'escapulas-pared',name:'Escápulas en pared',muscle:'Escápulas',image:'38_escapulas_en_pared.webp',mode:'both',seconds:60,movement:true,instructions:'Apoya espalda y brazos en la pared. Desliza los brazos lentamente hacia arriba y abajo manteniendo el contacto cómodo.'},
  {id:'cadera-90-90-sentado',name:'Cadera 90/90 sentado',muscle:'Cadera',image:'39_cadera_90_90_sentado.webp',mode:'sides',seconds:30,instructions:'Siéntate en posición 90/90 y flexiona suavemente el tronco desde la cadera delantera. Cambia de lado sin forzar las rodillas.'},
  {id:'respiracion-diafragmatica',name:'Respiración diafragmática',muscle:'Diafragma',image:'40_respiracion_diafragmatica.webp',mode:'both',seconds:60,instructions:'Coloca una mano sobre el abdomen. Inspira por la nariz dejando que se eleve suavemente y suelta el aire despacio.'}
 ];
 const EXISTING=[
  {id:'tamadu-1865',name:'Movilidad de tobillo',detail:'Ficha existente exacta'},
  {id:'tamadu-1966',name:'Rotación torácica semiarrodillado',detail:'Movilidad torácica existente'},
  {id:'tamadu-1028',name:'Rotación torácica en cuadrupedia',detail:'Movilidad torácica existente'},
  {id:'tamadu-1884',name:'Estiramiento shinbox en rotación interna',detail:'Movimiento de cadera relacionado; no es una ficha exacta de Rotación 90/90'}
 ];
 const ROUTINES=[
  {id:'cooldown-leg',name:'Vuelta a la calma · Tren inferior',items:['flexor-cadera','cuadriceps-pie','isquios-sentado','figura-4','mariposa','gemelo-pared']},
  {id:'cooldown-torso',name:'Vuelta a la calma · Tren superior',items:['pecho-puerta','dorsal-pared','triceps-tras-nuca','deltoides-posterior','gato-vaca','cuello-lateral']},
  {id:'cooldown-chest-shoulders-triceps',name:'Pecho, hombro y tríceps',items:['pecho-puerta','pectoral-menor','deltoides-anterior','deltoides-posterior','triceps-tras-nuca','pecho-esquina']},
  {id:'cooldown-back-shoulders-biceps',name:'Espalda, hombro y bíceps',items:['dorsal-pared','espalda-alta','postura-cachorro','deltoides-posterior','biceps-pared','flexores-muneca']},
  {id:'cooldown-full',name:'Cuerpo completo exprés',items:['cuello-lateral','pecho-esquina','postura-nino','flexor-cadera','isquios-pie','gemelo-pared','respiracion-diafragmatica']},
  {id:'cooldown-pelvis',name:'Pelvis y espalda baja',items:['rodillas-pecho','postura-nino','mariposa','puente-gluteos','postura-cachorro','torsion-tumbado']}
 ];
 let selectedId=null,selectedRoutineId=null,activeTab='catalog',query='',timer=null,timerInterval=null,audio=null,warmRequested=false,alertsEnabled=true;
 const byId=id=>CATALOG.find(item=>item.id===id)||null;
 function pinnedIds(db){try{const raw=root.localStorage?.getItem('gymlog_stretching_favorites_v1');if(raw!==null&&raw!==undefined){const ids=JSON.parse(raw);return Array.isArray(ids)?ids.filter(id=>byId(id)):[]}}catch(e){}return Array.isArray(db?.settings?.stretchingFavorites)?db.settings.stretchingFavorites.filter(id=>byId(id)):[]}
 function sortPinned(items,pinnedIds=[]){
  const rank=new Map((Array.isArray(pinnedIds)?pinnedIds:[]).map((id,index)=>[id,index]));
  return [...items].sort((a,b)=>{
   const ap=rank.has(a.id),bp=rank.has(b.id);
   if(ap!==bp)return ap?-1:1;
   if(ap)return rank.get(a.id)-rank.get(b.id);
   return CATALOG.indexOf(a)-CATALOG.indexOf(b);
  });
 }
 function phasesFor(item){
  if(item.mode==='sides')return [{label:'Izquierdo',seconds:item.seconds},{label:'Derecho',seconds:item.seconds}];
  if(item.mode==='alternating')return [{label:'Lado izquierdo',seconds:30},{label:'Lado derecho',seconds:30}];
  return [{label:item.movement?'Movimiento lento':'Ambos lados',seconds:item.seconds}];
 }
 function formatTime(seconds){const n=Math.max(0,Math.ceil(seconds));return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')}
 const routineById=id=>ROUTINES.find(routine=>routine.id===id)||null;
 function routineDuration(routine){
  return (routine?.items||[]).reduce((total,id)=>total+phasesFor(byId(id)).reduce((sum,phase)=>sum+phase.seconds,0),0);
 }
 function suggestRoutine(completed,catalog=[]){
  const normalize=value=>String(value||'').toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  const day=normalize(completed?.dayNameSnapshot),routineName=normalize(completed?.routineNameSnapshot);
  if(/pierna|lower|leg day/.test(day)&&!/torso/.test(day))return 'cooldown-leg';
  if(/torso|upper/.test(day)&&!/pierna/.test(day))return 'cooldown-torso';
  if(/pierna|lower|leg day/.test(routineName)&&!/torso/.test(routineName))return 'cooldown-leg';
  if(/torso|upper/.test(routineName)&&!/pierna/.test(routineName))return 'cooldown-torso';
  let leg=0,torso=0;
  for(const exercise of completed?.exercises||[]){
   const linked=catalog.find(item=>[exercise.exerciseId,exercise.exerciseIdSnapshot,exercise.referenceExerciseId,exercise.catalogId,exercise.id].filter(Boolean).includes(item.id)||normalize(item.name)===normalize(exercise.name||exercise.exerciseNameSnapshot));
   const labels=normalize([exercise.group,exercise.muscle,exercise.muscleGroup,linked?.group,...(linked?.primary||[]),...(linked?.secondary||[])].filter(Boolean).join(' '));
   const sets=(exercise.sets||[]).filter(set=>set.completed===true).length||1;
   if(/pierna|cuadriceps|isquiotib|femor|glute|gemelo|soleo|aductor|abductor|psoas|tibial/.test(labels))leg+=sets;
   if(/pectoral|pecho|espalda|dorsal|hombro|deltoid|trapecio|biceps|triceps|brazo|abdominal|antebrazo/.test(labels))torso+=sets;
  }
  return leg>torso?'cooldown-leg':torso>leg?'cooldown-torso':'cooldown-full';
 }
 function unlockAudio(){
  try{const AudioContext=root.AudioContext||root.webkitAudioContext;if(!AudioContext)return;audio=audio||new AudioContext();if(audio.state==='suspended')audio.resume().catch(()=>{})}catch(e){}
 }
 function soundAndVibrate(final=false){
  if(!alertsEnabled)return;
  try{if(navigator.vibrate)navigator.vibrate(final?[260,100,260]:[140,70,140])}catch(e){}
  try{
   const AudioContext=root.AudioContext||root.webkitAudioContext;
   if(!AudioContext)return;
   audio=audio||new AudioContext();
   if(audio.state==='suspended')audio.resume().catch(()=>{});
   const oscillator=audio.createOscillator(),gain=audio.createGain();
   oscillator.type='sine';oscillator.frequency.value=final?880:660;
   gain.gain.setValueAtTime(.0001,audio.currentTime);
   gain.gain.exponentialRampToValueAtTime(.12,audio.currentTime+.02);
   gain.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+.28);
   oscillator.connect(gain);gain.connect(audio.destination);
   oscillator.start();oscillator.stop(audio.currentTime+.3);
  }catch(e){}
 }
 function totalRemaining(){
  if(!timer)return 0;
  let total=timer.remaining;
  for(let i=timer.phase+1;i<timer.phases.length;i++)total+=timer.phases[i].seconds;
  const routine=routineById(timer.routineId);
  if(routine)for(let i=timer.routineIndex+1;i<routine.items.length;i++)total+=phasesFor(byId(routine.items[i])).reduce((sum,phase)=>sum+phase.seconds,0);
  return Math.ceil(total);
 }
 function stopTimerInterval(){if(timerInterval){clearInterval(timerInterval);timerInterval=null}}
 function completeTimer(status='Completado'){if(!timer)return;timer.running=false;timer.completed=true;timer.remaining=0;timer.status=status;stopTimerInterval();soundAndVibrate(true)}
 function advanceState(state,now=Date.now()){
  const next={...state};
  if(next.phase<next.phases.length-1){next.phase++;next.remaining=next.phases[next.phase].seconds;next.phaseDuration=next.remaining;next.phaseStartedAt=now;next.endAt=now+next.remaining*1000;next.status='En curso';return next}
  const routine=routineById(next.routineId);
  if(routine&&next.routineIndex<routine.items.length-1){next.routineIndex++;next.id=routine.items[next.routineIndex];next.phases=phasesFor(byId(next.id));next.phase=0;next.remaining=next.phases[0].seconds;next.phaseDuration=next.remaining;next.phaseStartedAt=now;next.endAt=now+next.remaining*1000;next.status='En curso';return next}
  next.running=false;next.completed=true;next.remaining=0;next.status=routine?'Rutina completada':'Estiramiento completado';return next
 }
 function advanceTimer(){if(!timer||timer.completed)return false;const previousId=timer.id,previousPhase=timer.phase,next=advanceState(timer,Date.now()),sideChanged=next.id===previousId&&next.phase!==previousPhase;Object.assign(timer,next);if(timer.completed){stopTimerInterval();soundAndVibrate(true);return false}timer.running=true;timer.status='En curso';if(!timerInterval)timerInterval=setInterval(updateTimer,200);if(sideChanged)soundAndVibrate(false);return true}
 function updateTimer(){
  if(!timer)return;
  if(timer.running){timer.remaining=Math.max(0,(timer.endAt-Date.now())/1000);if(timer.remaining<=0)advanceTimer()}
  const card=document.querySelector('[data-stretch-timer-card]');if(!card)return;
  const phase=timer.phases[timer.phase],routine=routineById(timer.routineId),item=byId(timer.id);
  const digits=card.querySelector('[data-stretch-timer-digits]'),side=card.querySelector('[data-stretch-timer-side]'),status=card.querySelector('[data-stretch-timer-status]'),title=card.querySelector('[data-stretch-timer-title]'),progress=card.querySelector('[data-stretch-timer-progress]'),remaining=card.querySelector('[data-stretch-timer-remaining]'),image=card.querySelector('[data-stretch-timer-image]'),bar=card.querySelector('[data-stretch-progress-fill]'),track=card.querySelector('[data-stretch-progress]');
  if(digits)digits.textContent=formatTime(timer.remaining);if(side)side.textContent=phase?.label||'';
  if(status)status.textContent=timer.completed?timer.status||'Completado':timer.status||(timer.running?'En curso':'En pausa');
  if(title)title.textContent=item?.name||'Estiramiento';
  if(progress)progress.textContent=routine?'Postura '+(timer.routineIndex+1)+' de '+routine.items.length+' · Tiempo total restante '+formatTime(totalRemaining()):item?.muscle||'';
  if(remaining)remaining.textContent='Quedan '+formatTime(timer.remaining);
  if(image&&item&&image.dataset.image!==item.image){image.src='assets/stretching/'+item.image;image.alt='Ilustración del estiramiento '+item.name;image.dataset.image=item.image}
  const duration=Math.max(1,Number(timer.phaseDuration)||phase?.seconds||1),ratio=timer.completed?1:Math.max(0,Math.min(1,1-timer.remaining/duration)),percent=Math.round(ratio*100);
  if(bar)bar.style.width=percent+'%';if(track)track.setAttribute('aria-valuenow',String(percent));
  const pauseButton=card.querySelector('[data-stretch-pause]'),skipButton=card.querySelector('[data-stretch-skip]');
  if(pauseButton){pauseButton.textContent=timer.running?'Pausar':'Reanudar';pauseButton.disabled=timer.completed}if(skipButton)skipButton.disabled=timer.completed;
 }
 function start(id){
  const item=byId(id);if(!item||timer&&!timer.completed)return;
  unlockAudio();
  const phases=phasesFor(item);
  const startedAt=Date.now();timer={id,phases,phase:0,remaining:phases[0].seconds,phaseDuration:phases[0].seconds,phaseStartedAt:startedAt,endAt:startedAt+phases[0].seconds*1000,running:true,completed:false,status:'En curso'};
  if(timerInterval)clearInterval(timerInterval);
  timerInterval=setInterval(updateTimer,200);
  updateTimer();
 }
 function startRoutine(id){
  const routine=routineById(id),item=byId(routine?.items[0]);if(!routine||!item||timer&&!timer.completed)return;
  unlockAudio();
  const phases=phasesFor(item);
  const startedAt=Date.now();timer={id:item.id,phases,phase:0,remaining:phases[0].seconds,phaseDuration:phases[0].seconds,phaseStartedAt:startedAt,endAt:startedAt+phases[0].seconds*1000,running:true,completed:false,status:'En curso',routineId:id,routineIndex:0};
  selectedRoutineId=id;activeTab='routines';
  if(timerInterval)clearInterval(timerInterval);
  timerInterval=setInterval(updateTimer,200);
  updateTimer();
 }
 function pause(){if(!timer||timer.completed)return;if(timer.running){timer.remaining=Math.max(0,(timer.endAt-Date.now())/1000);timer.running=false;timer.status='En pausa';stopTimerInterval();if(timer.remaining<=0){timer.running=true;advanceTimer();return}}else{timer.running=true;timer.status='En curso';timer.endAt=Date.now()+timer.remaining*1000;if(!timerInterval)timerInterval=setInterval(updateTimer,200)}updateTimer()}
 function skip(){if(!timer||timer.completed)return;advanceTimer();updateTimer()}
 function cancel(){stopTimerInterval();timer=null}
 function timerMarkup(){
  if(!timer)return '';
  const item=byId(timer.id),phase=timer.phases[timer.phase],routine=routineById(timer.routineId);
  const duration=Math.max(1,Number(timer.phaseDuration)||phase.seconds),percent=timer.completed?100:Math.round(Math.max(0,Math.min(1,1-timer.remaining/duration))*100);return '<section class="card gl-stretch-timer" data-stretch-timer-card aria-live="polite"><div class="row between"><strong data-stretch-timer-title>'+item.name+'</strong><span data-stretch-timer-status>'+(timer.completed?(timer.status||'Completado'):timer.running?'En curso':'En pausa')+'</span></div>'+(routine?'<p data-stretch-timer-progress>Postura '+(timer.routineIndex+1)+' de '+routine.items.length+' · Tiempo total restante '+formatTime(totalRemaining())+'</p>':'<p data-stretch-timer-progress>'+item.muscle+'</p>')+'<img class="gl-stretch-timer-image" data-stretch-timer-image data-image="'+item.image+'" src="assets/stretching/'+item.image+'" alt="Ilustración del estiramiento '+item.name+'" loading="eager" decoding="async"><div class="gl-stretch-clock" data-stretch-timer-digits>'+formatTime(timer.remaining)+'</div><p data-stretch-timer-side>'+phase.label+'</p><p class="gl-stretch-timer-remaining" data-stretch-timer-remaining>Quedan '+formatTime(timer.remaining)+'</p><div class="gl-stretch-progress" data-stretch-progress role="progressbar" aria-label="Progreso del estiramiento" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+percent+'"><span data-stretch-progress-fill style="width:'+percent+'%"></span></div><div class="row gl-stretch-timer-actions"><button type="button" class="secondary" data-stretch-pause '+(timer.completed?'disabled':'')+'>'+(timer.running?'Pausar':'Reanudar')+'</button><button type="button" class="ghost" data-stretch-skip '+(timer.completed?'disabled':'')+'>Saltar</button><button type="button" class="ghost" data-stretch-cancel>Cancelar</button></div></section>';
 }
 function card(item,pinnedIds){
  const pinned=pinnedIds.includes(item.id);
  const time=item.mode==='sides'?'30 s/lado':item.mode==='alternating'?'60 s alternando':item.seconds+' s',active=!!(timer&&!timer.completed);
  return '<article class="card gl-stretch-card"><button type="button" class="gl-stretch-image-button" data-stretch-open="'+item.id+'" aria-label="Abrir '+item.name+'"><img src="assets/stretching/'+item.image+'" alt="Ilustración anatómica de '+item.name+'" loading="lazy" decoding="async"></button><div class="gl-stretch-card-body"><div class="row between"><strong>'+item.name+'</strong><button type="button" class="ghost gl-stretch-pin" data-stretch-pin="'+item.id+'" aria-pressed="'+pinned+'" aria-label="'+(pinned?'Desfijar':'Fijar')+' '+item.name+'">'+(pinned?'📌':'＋')+'</button></div><span class="muted small">'+item.muscle+' · '+time+'</span><div class="row"><button type="button" class="secondary" data-stretch-open="'+item.id+'">Ficha</button><button type="button" class="ghost" data-stretch-start="'+item.id+'" '+(active?'disabled aria-disabled="true"':'')+'>'+(active?'Temporizador activo':'Iniciar')+'</button></div></div></article>';
 }
 function detail(item,pinnedIds){
  const pinned=pinnedIds.includes(item.id);
  const time=item.mode==='sides'?'30 segundos por lado':item.mode==='alternating'?'30 segundos por lado, alternando':item.seconds+' segundos';
  const existingId=item.existingExerciseId||item.relatedExerciseId,active=!!(timer&&!timer.completed);
  const existingLabel=item.relatedExerciseId?'Abrir ficha relacionada: Shinbox (no es una ficha 90/90 exacta)':'Abrir ficha original de movilidad';
  const existingLink=existingId?'<button type="button" class="ghost" data-stretch-existing="'+existingId+'">'+existingLabel+'</button>':'';
  return '<button type="button" class="ghost" data-stretch-back>← Volver al catálogo</button><section class="card gl-stretch-detail"><img src="assets/stretching/'+item.image+'" alt="Ilustración anatómica de '+item.name+'" class="gl-stretch-detail-image"><div><h2>'+item.name+'</h2><p><strong>Músculo:</strong> '+item.muscle+'</p><p><strong>Tiempo:</strong> '+time+'</p><p>'+item.instructions+'</p><p class="gl-stretch-warning" role="note">Tensión suave, sin dolor. Si duele, para.</p><div class="row"><button type="button" class="secondary" data-stretch-start="'+item.id+'" '+(active?'disabled aria-disabled="true"':'')+'>'+(active?'Temporizador activo':'Iniciar temporizador')+'</button><button type="button" class="ghost" data-stretch-pin="'+item.id+'" aria-pressed="'+pinned+'">'+(pinned?'📌 Fijado':'＋ Fijar')+'</button></div>'+existingLink+'</div></section>';
 }
 function detailView(id,db={}){const item=byId(id),favorites=pinnedIds(db);return item?detail(item,favorites):'';}
 function routineCard(routine){
  return '<article class="card gl-stretch-routine-card"><h3>'+routine.name+'</h3><p class="muted small">'+routine.items.length+' posturas · '+formatTime(routineDuration(routine))+'</p><button type="button" class="secondary" data-stretch-routine="'+routine.id+'">Ver rutina</button></article>';
 }
 function routineDetail(routine){
  const rows=routine.items.map((id,index)=>{const item=byId(id),seconds=phasesFor(item).reduce((sum,phase)=>sum+phase.seconds,0);return '<li><span>'+item.name+'</span><span class="muted small">'+formatTime(seconds)+'</span></li>'}).join('');
  return '<button type="button" class="ghost" data-stretch-routine-back>← Volver a rutinas</button><section class="card gl-stretch-routine-detail"><h2>'+routine.name+'</h2><p>Duración calculada: <strong>'+formatTime(routineDuration(routine))+'</strong></p><ol>'+rows+'</ol><button type="button" class="secondary" data-stretch-routine-start="'+routine.id+'">Iniciar rutina guiada</button></section>';
 }
 function view(db,escapeHtml){
  const esc=escapeHtml||((v)=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])));
  const header='<div class="title">Estiramientos</div><div class="gl-stretch-tabs"><button type="button" class="'+(activeTab==='catalog'?'active':'ghost')+'" data-stretch-tab="catalog">Catálogo</button><button type="button" class="'+(activeTab==='routines'?'active':'ghost')+'" data-stretch-tab="routines">Vuelta a la calma</button></div>';
  let content='';
  if(activeTab==='routines'){
   const routine=routineById(selectedRoutineId);
   content=routine?routineDetail(routine):'<div class="gl-stretch-routines">'+ROUTINES.map(routineCard).join('')+'</div>';
  }else{
   const favorites=pinnedIds(db);
   const item=byId(selectedId),sorted=sortPinned(CATALOG,favorites).filter(x=>!query||[x.name,x.muscle].some(v=>v.toLowerCase().includes(query.toLowerCase())));
   const pinned=sorted.filter(x=>favorites.includes(x.id)),others=sorted.filter(x=>!favorites.includes(x.id));
   content=item?(timer&&timer.id===item.id?'':detail(item,favorites)):'<p class="muted small">40 estiramientos · Los fijados aparecen primero.</p><p class="muted small">En la primera visita con conexión se preparan las imágenes para uso sin conexión.</p><label class="gl-stretch-search-label" for="glStretchSearch">Buscar estiramiento</label><input id="glStretchSearch" value="'+esc(query)+'" placeholder="Nombre o músculo"><div class="gl-stretch-grid">'+(pinned.length?'<h2 class="gl-stretch-section-title">Fijados</h2>'+pinned.map(x=>card(x,favorites)).join(''):'')+(others.length?'<h2 class="gl-stretch-section-title">Todos</h2>'+others.map(x=>card(x,favorites)).join(''):'<p class="muted">No hay coincidencias.</p>')+'</div>';
  }
  return header+timerMarkup()+content;
 }
 async function togglePin(id,context){
  const previous=pinnedIds(context.db),current=previous.slice(),index=current.indexOf(id);
  if(index>=0)current.splice(index,1);else if(byId(id))current.push(id);
  try{root.localStorage?.setItem('gymlog_stretching_favorites_v1',JSON.stringify(current));if(root.localStorage?.getItem('gymlog_stretching_favorites_v1')!==JSON.stringify(current))throw Error('No se pudo guardar el favorito.')}catch(error){return}
  if(!context.recoveryReadOnly){
   const priorSetting=context.db.settings.stretchingFavorites;
   context.db.settings.stretchingFavorites=current;
   if(!await context.save(false,undefined,{blockUI:false})){
    context.db.settings.stretchingFavorites=priorSetting;
    try{root.localStorage?.setItem('gymlog_stretching_favorites_v1',JSON.stringify(previous))}catch(e){}
    return;
   }
  }
  context.render();
 }
 function requestOfflineWarm(){
  const serviceWorker=root.navigator?.serviceWorker;if(!serviceWorker||warmRequested||root.navigator?.onLine===false)return;
  warmRequested=true;serviceWorker.ready.then(reg=>reg.active?.postMessage({type:'gymlog-warm-stretching'})).catch(()=>{warmRequested=false});
 }
 function openRoutine(id){if(!routineById(id))return;activeTab='routines';selectedRoutineId=id;selectedId=null;query='';}
 function bind(main,context){
  if(!main||!context)return;
  alertsEnabled=context.db?.settings?.stretchAlerts!==false;
  requestOfflineWarm();
  main.querySelectorAll('[data-stretch-tab]').forEach(button=>button.onclick=()=>{activeTab=button.dataset.stretchTab;selectedId=null;selectedRoutineId=null;context.render()});
  main.querySelectorAll('[data-stretch-routine]').forEach(button=>button.onclick=()=>{selectedRoutineId=button.dataset.stretchRoutine;context.render()});
  main.querySelectorAll('[data-stretch-routine-back]').forEach(button=>button.onclick=()=>{selectedRoutineId=null;context.render()});
  main.querySelectorAll('[data-stretch-routine-start]').forEach(button=>button.onclick=()=>{startRoutine(button.dataset.stretchRoutineStart);context.render();root.requestAnimationFrame?.(()=>document.querySelector('[data-stretch-timer-card]')?.scrollIntoView({behavior:'smooth',block:'center'}))});
  main.querySelectorAll('[data-stretch-open]').forEach(button=>button.onclick=()=>{selectedId=button.dataset.stretchOpen;context.render()});
  main.querySelectorAll('[data-stretch-back]').forEach(button=>button.onclick=()=>{selectedId=null;context.render()});
  main.querySelectorAll('[data-stretch-pin]').forEach(button=>button.onclick=()=>togglePin(button.dataset.stretchPin,context));
  main.querySelectorAll('[data-stretch-start]').forEach(button=>button.onclick=()=>{start(button.dataset.stretchStart);context.render();root.requestAnimationFrame?.(()=>document.querySelector('[data-stretch-timer-card]')?.scrollIntoView({behavior:'smooth',block:'center'}))});
  main.querySelectorAll('[data-stretch-pause]').forEach(button=>button.onclick=()=>pause());
  main.querySelectorAll('[data-stretch-skip]').forEach(button=>button.onclick=()=>skip());
  main.querySelectorAll('[data-stretch-cancel]').forEach(button=>button.onclick=()=>{cancel();context.render()});
  main.querySelectorAll('[data-stretch-existing]').forEach(button=>button.onclick=()=>context.onOpenExisting?.(button.dataset.stretchExisting));
  const search=main.querySelector('#glStretchSearch');
  if(search)search.oninput=()=>{query=search.value;const pos=search.selectionStart;context.render();const next=main.querySelector('#glStretchSearch');next?.focus();next?.setSelectionRange(pos,pos)};
 }
 function reset(){selectedId=null;selectedRoutineId=null;activeTab='catalog';query='';cancel()}
 if(root.addEventListener)root.addEventListener('online',()=>{warmRequested=false;requestOfflineWarm()});
 root.GymStretching=Object.freeze({catalog:CATALOG,existing:EXISTING,routines:ROUTINES,sortPinned,phasesFor,formatTime,routineDuration,suggestRoutine,advanceState,detailView,view,bind,start,startRoutine,openRoutine,pause,skip,cancel,reset});
})(typeof window==='undefined'?globalThis:window);
