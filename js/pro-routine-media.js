/* Suplemento visual para posiciones históricas de Hipertrofia 5 días.
   Las posiciones, variantes, estadísticas y enlaces guardados no se modifican. */
(function(root){
'use strict';
const entries=new Map(Object.entries({
  "or8tpu6umw4twqx1": [
    "6cilh8ucmw4twqwy",
    "excel-209",
    "tamadu-206",
    "Zancadas caminando con mancuernas",
    "Mancuernas",
    "Cuádriceps",
    "Da un paso amplio y flexiona ambas piernas con estabilidad; avanza alternando lados."
  ],
  "7tpcjgd4mw4twqx1": [
    "h3bo6yzjmw4twqwy",
    "excel-206",
    "technogym-linear-leg-press",
    "Prensa de piernas inclinada a 45°",
    "Máquina",
    "Cuádriceps",
    "Apoya ambos pies, desciende hasta un rango que mantenga la pelvis estable y empuja sin rebote."
  ],
  "afm0ehn7mw4twqx1": [
    "emqs5d9omw4twqwy",
    "excel-227",
    "technogym-standing-calf",
    "Elevación de gemelos de pie en máquina",
    "Máquina",
    "Gemelos",
    "Eleva los talones con rodillas casi extendidas y baja lentamente hasta un estiramiento cómodo."
  ],
  "g67nfdf3mw4twqx1": [
    "umg8aup8mw4twqwy",
    "excel-146",
    "tamadu-1660",
    "Press de pecho en polea baja",
    "Polea",
    "Pectorales",
    "Coloca los agarres bajos y empuja hacia delante y arriba conservando una postura estable."
  ],
  "yors5w0bmw4twqx1": [
    "oczrno3smw4twqwy",
    "excel-15",
    "tamadu-805",
    "Extensión de tríceps en polea con cuerda",
    "Polea",
    "Tríceps",
    "Mantén los brazos próximos al tronco y extiende los codos; controla el retorno."
  ],
  "n9ccll98mw4twqx1": [
    "r21qkcs5mw4twqwy",
    "excel-201",
    "tamadu-1513",
    "Extensión de tríceps sobre la cabeza en polea con cuerda",
    "Polea",
    "Tríceps",
    "Con la cuerda por encima de la cabeza, estabiliza los brazos y extiende los codos sin arquear el tronco."
  ],
  "p6h335m5mw4twqx1": [
    "hvkgo4jqmw4twqwy",
    "excel-29",
    "tamadu-723",
    "Jalón al pecho con agarre ancho",
    "Polea",
    "Espalda",
    "Dirige los codos hacia abajo hasta acercar la barra al pecho; retorna con control."
  ],
  "8uxw5zk0mw4twqx1": [
    "Remo bajo en polea",
    "excel-161",
    "tamadu-1117",
    "Remo sentado en polea baja",
    "Polea",
    "Espalda",
    "Con pies apoyados, acerca el agarre al tronco y vuelve sin balanceo."
  ],
  "rmj6e5rimw4twqx1": [
    "640a5b0fmw4twqwy",
    "excel-167",
    "@remo-unilateral",
    "Remo unilateral en máquina",
    "Máquina",
    "Espalda",
    "Tira con un brazo manteniendo la pelvis y el tronco estables; repite al otro lado."
  ],
  "tzie6rmnmw4twqx1": [
    "juel6ipymw4twqwy",
    "excel-177",
    "tamadu-629",
    "Pullover en polea con cuerda",
    "Polea",
    "Espalda",
    "Con codos ligeramente flexionados, lleva la cuerda desde arriba hacia los muslos sin convertirlo en un remo."
  ],
  "yvzchiosmw4twqx1": [
    "fwvawbeomw4twqwy",
    "excel-188",
    "tamadu-222",
    "Face pull con cuerda",
    "Polea",
    "Hombros",
    "Tira de la cuerda hacia la altura de la cara separando sus extremos y mantén el cuello relajado."
  ],
  "usgizprtmw4twqx1": [
    "bcv5uzttmw4twqwy",
    "excel-52",
    "@curl-alterno",
    "Curl alterno con mancuernas",
    "Mancuernas",
    "Bíceps",
    "Flexiona un codo mientras giras la palma hacia arriba si procede; baja y alterna."
  ],
  "g80e3jm5mw4twqx1": [
    "epyiu9l3mw4twqwy",
    "excel-57",
    "tamadu-204",
    "Curl inclinado con mancuernas",
    "Mancuernas",
    "Bíceps",
    "Apoya la espalda en un banco inclinado y flexiona los codos sin adelantar los brazos."
  ],
  "ahp679x4mw4twqx1": [
    "1mcg2dcjmw4twqwy",
    "excel-212",
    "@femoral-discos",
    "Curl femoral sentado en máquina de discos",
    "Máquina",
    "Femoral o isquiotibiales",
    "Alinea las rodillas con el eje y ajusta la sujeción del muslo. Flexiona las rodillas con control."
  ],
  "xy411dnvmw4twqx1": [
    "xuk0555emw4twqwy",
    "excel-214",
    "tamadu-507",
    "Peso muerto rumano con barra",
    "Barra",
    "Femoral o isquiotibiales",
    "Con rodillas ligeramente flexionadas, lleva la cadera atrás y mantén la barra cerca del cuerpo. Vuelve extendiendo la cadera."
  ],
  "61nzdngzmw4twqx1": [
    "i9t8lbrimw4twqwy",
    "excel-178",
    "@lumbares-lastre",
    "Hiperextensiones lumbares con lastre",
    "Peso corporal y lastre",
    "Espalda",
    "Sujeta el lastre cerca del cuerpo, flexiona la cadera y retorna hasta alinear el tronco."
  ],
  "jbk37i9omw4twqx1": [
    "dc9ehtbdmw4twqwy",
    "excel-230",
    "tamadu-1573",
    "Rueda abdominal",
    "Rueda abdominal",
    "Abdominales",
    "Desde rodillas, desliza la rueda hacia delante hasta mantener control lumbar y vuelve sin arquearte."
  ],
  "ym8xqrhhmw4twqx1": [
    "wndrbyxlmw4twqwy",
    "excel-231",
    "tamadu-1194",
    "Pallof press en polea",
    "Polea",
    "Abdominales",
    "Colócate de lado a la polea y aleja el agarre del pecho sin dejar que el tronco rote."
  ],
  "w52e4ywsmw4twqx1": [
    "Jalón unilateral en polea",
    "excel-171",
    "tamadu-1972",
    "Jalón unilateral en polea",
    "Polea",
    "Espalda",
    ""
  ],
  "4mjtwznfmw4twqx1": [
    "usmqoi3jmw4twqwy",
    "excel-169",
    "technogym-chest-supported-row",
    "Remo en máquina con apoyo de pecho",
    "Máquina",
    "Espalda",
    "Mantén el pecho sobre el soporte y tira de los agarres hacia el cuerpo."
  ],
  "40s9t10emw4twqx1": [
    "fwvawbeomw4twqwy",
    "excel-188",
    "tamadu-222",
    "Face pull con cuerda",
    "Polea",
    "Hombros",
    "Tira de la cuerda hacia la altura de la cara separando sus extremos y mantén el cuello relajado."
  ],
  "76euh6dnmw4twqx1": [
    "pro-alternar-brazos",
    "",
    "#alternar-brazos",
    "Bíceps / Tríceps",
    "No fijado",
    "Brazos",
    "La rutina indica alternar bíceps y tríceps sin fijar un ejercicio concreto."
  ]
}));
// A duplicated routine gets new slot IDs, but retains the verified exercise/reference pair.
const copiedPairs=new Map();
for(const row of entries.values()){
 const key=JSON.stringify(row.slice(0,2));
 if(!copiedPairs.has(key))copiedPairs.set(key,row);
 else if(copiedPairs.get(key)?.[2]!==row[2])copiedPairs.set(key,null);
}
function find(ex,library,catalog){
 if(!ex)return null;
 const arm=ex.exerciseId==='pro-biceps-libre'?'Bíceps':ex.exerciseId==='pro-triceps-libre'?'Tríceps':'';
 if(arm&&ex.name===arm&&!ex.referenceExerciseId)
  return {ref:null,visual:{image:'assets/pro-routine-media/alternar-brazos.webp',end:'',kind:'muscle-group',source:'Ilustración anatómica de los brazos. No indica un ejercicio concreto.'},name:arm,equipment:'A elegir',group:arm,instructions:'Elige un ejercicio de '+arm.toLocaleLowerCase('es')+'.'};
 // Historical copies stored "1330" for this same verified exercise.
 const reference=ex.exerciseId==='usmqoi3jmw4twqwy'&&String(ex.referenceExerciseId)==='1330'?'excel-169':ex.referenceExerciseId;
 const matches=row=>!!row&&ex.exerciseId===row[0]&&reference===row[1];
 const bySlot=entries.get(ex.id);
 const row=matches(bySlot)?bySlot:copiedPairs.get(JSON.stringify([ex.exerciseId,reference]));
 if(!matches(row))return null;
 const [,,target,name,equipment,group,instructions]=row;
 if(target==='#alternar-brazos')return {ref:null,visual:{image:'assets/pro-routine-media/alternar-brazos.webp',end:'',kind:'muscle-group',source:'Ilustración anatómica genérica de GYM LOG generada con IA'},name,equipment,group,instructions};
 if(target.startsWith('@')){
  const path='assets/pro-routine-media/'+target.slice(1);
  return {ref:null,visual:{image:path+'-inicio.webp',end:path+'-final.webp',source:'Ilustraciones de GYM LOG generadas con IA; borradores pendientes de revisión'},name,equipment,group,instructions};
 }
 const ref=library.find(r=>r.id===target&&r.isExcel);
 if(!ref)return null;
 const visual=catalog.visual(ref);
 return visual.image||visual.end?{ref,visual,name,equipment,group,instructions}:null;
}
root.GymProRoutineMedia=Object.freeze({find});
})(typeof window==='undefined'?globalThis:window);
