import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
await import('../js/ui.js');
const ui=globalThis.GymUI;
test('Cinco destinos de navegación, sin duplicados',()=>{assert.equal(ui.navigation.length,5);assert.equal(new Set(ui.navigation.map(x=>x[0])).size,5);assert.equal(ui.activePage('history'),'progress');assert.equal(ui.activePage('settings'),'more');assert.equal(ui.activePage('workout'),'routines')});
test('Preferencias válidas y valor por defecto',()=>{assert.equal(ui.theme('dark'),'dark');assert.equal(ui.theme('light'),'light');assert.equal(ui.theme('wrong'),'auto')});
test('Resumen semanal usa solo sesiones completadas dentro de la semana',()=>{const at=new Date(2026,10,26,12);const completedAt=new Date(2026,10,23,12).toISOString();const sessions=[{status:'completed',completedAt,exercises:[{sets:[{completed:true},{completed:false}]}]},{status:'active',completedAt},{status:'completed',completedAt:new Date(2026,10,22,12).toISOString()},{status:'completed',completedAt:new Date(2026,10,28,12).toISOString()}];assert.deepEqual(ui.weeklySummary(sessions,at),{count:1,sets:1,days:[1,0,0,0,0,0,0]})});
test('Pantalla inicial no inventa sesiones y conserva destinos',()=>{const html=ui.dashboard({sessions:[]},String,new Date(2026,10,26));assert.match(html,/<strong>0<\/strong><span>Entrenamientos<\/span>/);assert.match(html,/<strong>0<\/strong><span>Series completadas<\/span>/);assert.match(html,/data-go="history"/);for(const x of ['calculators','history','timer','settings'])assert.match(ui.moreMarkup(),new RegExp('data-go="'+x+'"'))});
test('Render utiliza selector múltiple y carga los componentes',()=>{const h=readFileSync(new URL('../index.html',import.meta.url),'utf8');assert.ok(h.includes("$$('.nav button').forEach"));assert.match(h,/src="js\/ui.js"/);assert.match(h,/href="css\/ui.css"/);assert.ok(h.includes('GymUI.navMarkup()'))});

test('descanso: cancelar siempre está disponible, −30 s cierra al llegar a cero y no muestra duración ficticia de 1 s',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 assert.match(html,/id="floatingTimerCancel" aria-label="Cancelar descanso">Cancelar/);
 assert.match(html,/data-action="timer-cancel">Cancelar/);
 assert.match(html,/if\(step<0\)\{timer\.open=false;timer\.hidden=true\}/);
 assert.match(html,/page=db\.activeSession\?'workout':'home';render\(\)/);
 assert.match(html,/remaining>0\?'<div class="fieldgrid">/);
 assert.match(html,/Descanso finalizado\. Puedes iniciar otro o cancelar\./);
 assert.match(html,/const visible=bootReady&&page==='workout'&&db\.activeSession\?\.status==='active'&&timer\.open&&!timer\.hidden/);
});


test('marcar una serie comunica el error de validación sin completar ni guardar la serie',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 const start=html.indexOf("else if(a==='toggle-set')"),end=html.indexOf("else if(a==='block-rest')",start);
 assert.ok(start>=0&&end>start,'No se encuentra la acción real de marcar serie');
 const action=html.slice(start,end);
 assert.match(action,/GymTraining\.completionError\(set,e\.metric\)/);
 assert.match(action,/if\(error\)\{alert\(error\);return\}/);
 assert.ok(action.indexOf('if(error)')<action.indexOf('set.completed=!done'),'La validación debe ocurrir antes de cambiar el estado de la serie');
 assert.ok(action.indexOf('if(error)')<action.indexOf('await save()'),'La validación debe ocurrir antes de guardar');
});

test('Biblioteca y selectores: mapa sincronizado y resultados paginados',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 const muscleStart=html.indexOf('function libraryMuscles()'),muscleEnd=html.indexOf('function libraryView()',muscleStart);
 assert.ok(muscleStart>=0&&muscleEnd>muscleStart);
 const map=html.slice(muscleStart,muscleEnd);
 assert.match(map,/id="libMuscleSelect"/);
 assert.match(map,/tamaduMuscleLabels/);
 const bindStart=html.indexOf("$$\('.tamadu-body [data-muscle]'"),bindEnd=html.indexOf("const equipment=\$('#libEquipment')",bindStart);
 assert.ok(bindStart>=0&&bindEnd>bindStart);
 const bind=html.slice(bindStart,bindEnd);
 assert.match(bind,/window\.glLibraryMuscle=mid/);
 assert.match(bind,/muscleSelect\.onchange/);
 assert.match(bind,/aria-pressed/);
 assert.match(html,/\$\$\('\.tamadu-body \[data-muscle\]'\)\.forEach/,'El mapa anatómico debe usar el selector múltiple seguro en todas las vistas');
 const pickerStart=html.indexOf('function chooseExercise('),pickerEnd=html.indexOf('function editExercise(',pickerStart);
 const picker=html.slice(pickerStart,pickerEnd);
 assert.match(picker,/const limit=24/);
 assert.match(picker,/data-pick-page/);
 assert.doesNotMatch(picker,/slice\(0,500\)/);
 const replaceStart=html.indexOf('function openSessionReplaceModal('),replaceEnd=html.indexOf('function openSetTech(',replaceStart);
 const replace=html.slice(replaceStart,replaceEnd);
 assert.match(replace,/replaceLimit=24/);
 assert.match(replace,/data-replace-page/);
 assert.doesNotMatch(replace,/slice\(0,150\)/);
});


test('Agua: objetivo diario, porcentaje, historial de siete días y racha',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 assert.match(html,/waterTargetMl/);
 assert.match(html,/data-water-percent/);
 assert.match(html,/data-water-progress/);
 assert.match(html,/data-water-days/);
 assert.match(html,/Racha actual:/);
 assert.match(html,/if\(index>=0&&!rows\[index\]\.done\)index--/,'La racha sigue contando hasta ayer si hoy aún no se ha alcanzado el objetivo');
 assert.match(html,/waterTargetMl===undefined\|\|Number\.isInteger\(meta\.waterTargetMl\)/);
});

test('Calendario distingue días pasados sin entrenar y días futuros',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 assert.match(html,/const missed=d<today&&!sessions\.length&&!planned\.length/);
 assert.match(html,/missed\?'missed'/);
 assert.match(html,/future\?'future'/);
 assert.match(html,/Pasado sin entrenar/);
});

test('Más ofrece accesos directos a ayuda y privacidad',()=>{
 const source=readFileSync(new URL('../js/ui.js',import.meta.url),'utf8');
 assert.match(source,/\['academy','Ayuda y guías','library'\]/);
 assert.match(source,/data-action="show-privacy">Privacidad/);
});

test('Favoritos de Ejercicios se guardan por separado y pueden filtrarse',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 assert.match(html,/gymlog_exercise_favorites_v1/);
 assert.match(html,/data-action="exercise-favorite"/);
 assert.match(html,/data-action="toggle-exercise-favorites"/);
 assert.match(html,/favoritesOnly\|\|favIds\.has\(e\.id\)/);
 assert.match(html,/writeStored\(exerciseFavoritesKey,JSON\.stringify\(next\)\)/);
 assert.match(html,/glLibraryFavoritesOnly=false/,'Limpiar filtros también desactiva solo favoritos');
});

test('Avisos de Estiramientos configurables y solo al cambiar de lado',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 const stretching=readFileSync(new URL('../js/stretching.js',import.meta.url),'utf8');
 assert.match(html,/id="stretchAlerts"/);
 assert.match(html,/db\.settings\.stretchAlerts=\$\('#stretchAlerts'\)\.checked/);
 assert.match(stretching,/alertsEnabled=context\.db\?\.settings\?\.stretchAlerts!==false/);
 assert.match(stretching,/sideChanged=next\.id===previousId&&next\.phase!==previousPhase/);
 assert.match(stretching,/if\(sideChanged\)soundAndVibrate\(false\)/);
});

test('La vista previa de rutina PRO mantiene los ejercicios bloqueados sin exponer prescripciones',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 const start=html.indexOf('function viewTemplate('),end=html.indexOf('// Lector XLSX',start);
 assert.ok(start>=0&&end>start);
 const view=html.slice(start,end);
 assert.match(view,/Vista previa de GYM LOG PRO/);
 assert.match(view,/Contenido PRO/);
 assert.match(view,/Ver activación PRO/);
 assert.match(view,/locked\?/);
 assert.match(html,/La descarga PDF de progreso está disponible gratis y no requiere PRO/);
});


test('Consulta protegida: rutinas en espacio aislado sin escribir current ni copias internas',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 assert.match(html,/gymlog_protected_routines_v1/);
 assert.match(html,/function applyProtectedRoutineOverlay\(/);
 assert.match(html,/function saveProtectedRoutineOverlay\(/);
 assert.match(html,/if\(saveProtectedRoutineOverlay\(\)\)return true/);
 assert.match(html,/recoveryProtectedBaseline=JSON\.stringify/);
 assert.match(html,/crear y editar rutinas en un espacio local aislado/);
 assert.match(html,/separado de current y de las copias internas/);
 const saver=html.slice(html.indexOf('function saveProtectedRoutineOverlay'),html.indexOf('async function load()',html.indexOf('function saveProtectedRoutineOverlay')));
 assert.match(saver,/writeStored\(protectedRoutineOverlayKey/);
 assert.doesNotMatch(saver,/commitGymState|storeConnection\.transaction/);
});

test('Estiramientos fijados se guardan en clave aislada y funcionan en consulta protegida',()=>{
 const source=readFileSync(new URL('../js/stretching.js',import.meta.url),'utf8');
 assert.match(source,/gymlog_stretching_favorites_v1/);
 assert.match(source,/if\(!context\.recoveryReadOnly&&!await context\.save/);
 assert.match(source,/if\(!context\.recoveryReadOnly\)\{\s*const priorSetting/,'En modo protegido el fijado no modifica settings ni bloquea el espacio aislado de rutinas');
 assert.match(source,/context\.db\.settings\.stretchingFavorites=current/);
});

test('Mis datos explica con precisión los permisos de consulta protegida',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 assert.match(html,/Permitido:<\/strong> consultar datos, crear y editar rutinas en un espacio local aislado/);
 assert.match(html,/iniciar entrenamientos temporales en memoria, registrar agua y guardar favoritos\/fijados/);
 assert.match(html,/La importación y los cambios permanentes del historial y las copias internas están bloqueados/);
});
