/* Ayuda visual por posición de la plantilla oficial; sin cambiar catálogo, rutina ni historial. */
(function(root){
'use strict';
const slots=Object.freeze({
 // [ID de ejercicio, ID de referencia, recurso, nombre de la imagen, aclaración opcional]
 'ostgs2unmw4twqx1':['','','technogym-seated-adductor','Aducción de cadera sentado en máquina','Imagen de referencia del movimiento, no del modelo del gimnasio.'],
 '3o0eivffmw4twqx1':['','','technogym-upper-back','Remo alto en máquina','Ejemplo de una máquina de espalda alta, no del modelo del gimnasio.'],
 '9io3hgicmw4twqx4':['','','technogym-low-row','Remo sentado en máquina','Ejemplo de remo en máquina, no del modelo del gimnasio.'],
 'ketcphvpmw4twqx5':['','','technogym-reverse-fly','Aperturas inversas en máquina para deltoides posterior','Ejemplo del movimiento para hombro trasero, no del modelo del gimnasio.'],
 'nxr1nislmw4twqx1':['excel-54','excel-54','tamadu-94','Curl de bíceps con barra Z'],
 'ksg3o4rcmw4twqx2':['excel-83','excel-83','tamadu-566','Press militar con barra','Ejemplo del movimiento con barra; la tabla no especifica equipo.'],
 'nrc1qarzmw4twqx2':['excel-187','excel-187','tamadu-917','Elevación frontal en polea con barra recta'],
 '3k2dvyoimw4twqx2':['excel-199','excel-199','technogym-seated-dip','Fondos de tríceps sentado en máquina'],
 'gymlog114-slot-2naoxvgdmw4twqx1-5-5':['excel-114','excel-114','tamadu-718','Silla isométrica en pared'],
 'f4h1xmezmw4twqx2':['','','technogym-seated-dip','Fondos de tríceps sentado en máquina','Modelo de referencia, no se indica el modelo de la tabla.'],
 '9zrek2k0mw4twqx4':['excel-168','excel-168','technogym-upper-back','Remo alto en máquina'],
 'kgf893crmw4twqx4':['','','tamadu-984','Zancadas','El ejemplo no añade carga a la pauta.'],
 'ojzb6z4tmw4twqx4':['','','tamadu-294','Hip thrust','Ejemplo del movimiento con barra; la tabla no especifica equipo.'],
 'b97dj8b8mw4twqx4':['excel-185','excel-185','technogym-shoulder-press','Press de hombros en máquina con agarre frontal'],
 'bxy6a07fmw4twqx5':['','','tamadu-73','Press de banca plano','Ejemplo con barra; la tabla no indica equipo.'],
 'd0sk9a4ymw4twqx5':['','','tamadu-538','Press de banca inclinado','Ejemplo con barra; la tabla no indica equipo.'],
 'gwe39zmmmw4twqx1':['excel-218','excel-218','@patada-gluteo-tumbada','Patada de glúteo tumbada en máquina'],
 'gymlog114-slot-2naoxvgdmw4twqx1-5-3':['excel-218','excel-218','@patada-gluteo-tumbada','Patada de glúteo tumbada en máquina'],
 'x5tq2oglmw4twqx1':['excel-162','excel-162','@remo-abierto-polea','Remo abierto en polea'],
 '2sjxwf2emw4twqx2':['excel-205','excel-205','@prensa-pendular','Prensa de piernas pendular'],
 '18t0qjtamw4twqx4':['excel-205','excel-205','@prensa-pendular','Prensa de piernas pendular'],
 '2s5lrqy8mw4twqx2':['excel-198','excel-198','@extension-triceps-z','Extensión de tríceps en polea alta con barra Z'],
 '4t43i1dfmw4twqx2':['excel-198','excel-198','@extension-triceps-z','Extensión de tríceps en polea alta con barra Z'],
 'aclikwxcmw4twqx5':['excel-198','excel-198','@extension-triceps-z','Extensión de tríceps en polea alta con barra Z'],
 'fj3g64k3mw4twqx2':['excel-193','excel-193','@curl-polea-z','Curl de bíceps en polea baja con barra Z'],
 'i9h793a5mw4twqx4':['excel-165','excel-165','@remo-abierto-maquina','Remo abierto en máquina'],
 '7wnk7k7omw4twqx4':['excel-196','excel-196','@curl-maquina-discos','Curl de bíceps en máquina de discos'],
 '7m8q0mk8mw4twqx5':['excel-170','excel-170','@remo-t-agarre-superior','Remo en T con agarre superior'],
 '8omydwn4mw4twqx4':['','','@curl-unilateral','Curl unilateral de bíceps en polea','Se ilustra la opción de polea de las dos que indica la tabla.'],

});
function find(ex,library,catalog){
 if(!Object.hasOwn(slots,ex?.id))return null;
 const [exerciseId,referenceId,target,name,note]=slots[ex.id];
 if(ex.exerciseId!==exerciseId||ex.referenceExerciseId!==referenceId)return null;
 if(target.startsWith('@')){
  const path='assets/doblej-routine-media/'+target.slice(1);
  return {ref:null,visual:{image:path+'-inicio.webp',end:path+'-final.webp',source:'Ilustración orientativa de GYM LOG generada con IA'},name,note:note||''};
 }
 const ref=library.find(r=>r.id===target&&r.isExcel);
 if(!ref)return null;
 const visual=catalog.visual(ref);
 return visual.image||visual.end?{ref,visual,name,note:note||''}:null;
}
root.GymDobleJRoutineMedia=Object.freeze({find});
})(typeof window==='undefined'?globalThis:window);
