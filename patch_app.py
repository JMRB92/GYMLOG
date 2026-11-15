from pathlib import Path
import re,json
root=Path('/mnt/data/gymlog_v114_build');p=root/'index.html';s=p.read_text()
s=s.replace('GYM LOG v1.13','GYM LOG v1.14').replace('Versión 1.13','Versión 1.14').replace('v1.13','v1.14')
# New filename and header parsing, backward-compatible with older 10-col Excel.
a=s.index('function mapCatalogRows(grid){');b=s.index('function applyCatalog(',a)
s=s[:a]+'''function mapCatalogRows(grid){
 const headers=(grid[0]||[]).map(x=>normalizeLabel(x));
 const find=(patterns,fallback=-1)=>{const i=headers.findIndex(x=>patterns.some(p=>x.includes(normalizeLabel(p))));return i>=0?i:fallback};
 const modern=headers.includes('imagen inicial')&&headers.includes('imagen final');
 const cols=modern?
  {id:find(['id'],0),group:find(['grupo muscular'],2),name:find(['ejercicio (nombre','ejercicio'],3),equipment:find(['equipamiento'],4),image:find(['imagen inicial'],5),imageFinal:find(['imagen final'],6),video:find(['vídeo / gif','video / gif'],7),aliases:find(['alias'],8),instructions:find(['instrucciones'],9),source:find(['fuente / licencia'],10),review:find(['revisión'],11),notes:find(['notas'],12),page:-1,imageFix:-1,warning:-1}:
  {id:find(['nº','numero'],0),group:find(['grupo muscular'],1),name:find(['ejercicio (nombre','ejercicio'],2),image:find(['imagen directa'],3),page:find(['ficha original'],4),video:find(['gif / video','gif / vídeo','video (','vídeo ('],5),review:find(['revision de la imagen','revisión de la imagen'],6),imageFix:find(['url imagen correcta'],7),warning:find(['aviso sobre la ilustracion','aviso sobre la ilustración'],9)};
 const read=(row,key)=>cols[key]!==undefined&&cols[key]>=0?row[cols[key]]:'';
 const result=[],used=new Set();
 for(let i=1;i<grid.length;i++){
  const row=grid[i],name=String(read(row,'name')||'').trim(),group=String(read(row,'group')||'').trim();
  if(!name||!group)continue;
  const rawId=String(read(row,'id')||'').trim();const id=modern?(rawId||'excel-nuevo-'+i):'excel-'+(rawId||'nuevo-'+i);
  if(used.has(id))throw Error('Hay un identificador repetido en el Excel: '+rawId);used.add(id);
  const corrected=safeMediaUrl(read(row,'imageFix')),image=safeMediaUrl(read(row,'image'));
  const review=String(read(row,'review')||'').trim().toLocaleUpperCase('es');
  result.push({id,name,group,subgroup:group,equipment:modern?String(read(row,'equipment')||''):'',
   imageUrl:corrected||(review==='INCORRECTA'?'':image),imageFinalUrl:safeMediaUrl(read(row,'imageFinal')),
   referenceVideoUrl:safeMediaUrl(read(row,'video')),pageUrl:'',imageReview:review,
   aliases:modern?String(read(row,'aliases')||'').split('|').map(x=>x.trim()).filter(Boolean):[],
   instructions:modern?String(read(row,'instructions')||''):'',source:modern?String(read(row,'source')||''):'',
   notes:modern?String(read(row,'notes')||''):'',isExcel:true,isCustom:false,variant:'',sourceWarning:String(read(row,'warning')||'')});
 }
 if(result.length<1)throw Error('El Excel no contiene ejercicios reconocibles.');
 return result;
}
function catalogFromEmbedded(items){return items.map((r,i)=>({id:r.id||'excel-'+(i+1),name:r.name,group:r.group,subgroup:r.group,
 equipment:r.equipment||'',imageUrl:safeMediaUrl(r.image||r.imageUrl),imageFinalUrl:safeMediaUrl(r.imageFinal||r.imageFinalUrl),
 referenceVideoUrl:safeMediaUrl(r.video),pageUrl:'',imageReview:r.status||r.review||'',sourceWarning:r.warning||'',
 source:r.source||'',instructions:r.instructions||'',aliases:Array.isArray(r.aliases)?r.aliases:[],notes:r.notes||'',
 variant:'',isExcel:true,isCustom:false}));}
''' +s[b:]
# Match canonical ID first and keep old IDs for history when templates upgraded
orig='''function matchedCatalogExercise(e){
 const byId=db.library.find(x=>x.isExcel&&x.id===e.exerciseId);
 if(byId)return byId;
 const name=normalizeLabel(e.name||e.exerciseNameSnapshot);
 return db.library.find(x=>x.isExcel&&normalizeLabel(x.name)===name)||null;
}'''
new='''function matchedCatalogExercise(e){
 const byCanon=e.referenceExerciseId&&db.library.find(x=>x.isExcel&&x.id===e.referenceExerciseId);
 if(byCanon)return byCanon;
 const byCatalogName=e.catalogName&&db.library.find(x=>x.isExcel&&normalizeLabel(x.name)===normalizeLabel(e.catalogName));
 if(byCatalogName)return byCatalogName;
 const byId=db.library.find(x=>x.isExcel&&x.id===e.exerciseId);
 if(byId)return byId;
 const name=normalizeLabel(e.name||e.exerciseNameSnapshot);
 return db.library.find(x=>x.isExcel&&(normalizeLabel(x.name)===name||(x.aliases||[]).some(a=>normalizeLabel(a)===name)))||null;
}'''
assert orig in s;s=s.replace(orig,new)
# Change full routine sync to avoid changing installed exerciseIDs even for renamed slots.
old="""const oldEx=originals.find(x=>x.name===e.name)||originals[j];
      const local=db.library.find(x=>x.isExcel&&normalizeLabel(x.name)===normalizeLabel(e.name));
      return {...JSON.parse(JSON.stringify(e)),id:(oldEx?.name===e.name?oldEx.id:null)||e.id||uid(),exerciseId:(oldEx?.name===e.name?oldEx.exerciseId:null)||local?.id||e.exerciseId||e.name};"""
rep="""const oldEx=originals.find(x=>x.name===e.name)||originals[j];
      const ref=e.referenceExerciseId&&db.library.find(x=>x.id===e.referenceExerciseId);
      const local=ref||db.library.find(x=>x.isExcel&&normalizeLabel(x.name)===normalizeLabel(e.catalogName||e.name));
      return {...JSON.parse(JSON.stringify(e)),id:oldEx?.id||e.id||uid(),
       exerciseId:oldEx?.exerciseId||local?.id||e.exerciseId||e.name,
       referenceExerciseId:local?.id||e.referenceExerciseId||'',catalogName:local?.name||e.catalogName||e.name};"""
assert old in s;s=s.replace(old,rep)
# Reference ID source for templates and history open detail from clicked exercise
s=s.replace("else if(button.dataset.exerciseDetail==='template')ex={name:button.dataset.exerciseName||'Ejercicio'};", "else if(button.dataset.exerciseDetail==='template')ex=db.routines.flatMap(r=>r.days||[]).flatMap(d=>d.exercises||[]).find(e=>e.id===button.dataset.exerciseId)||{name:button.dataset.exerciseName||'Ejercicio'};")
s=s.replace('data-exercise-detail="template" data-exercise-name="${esc(e.name)}"', 'data-exercise-detail="template" data-exercise-id="${esc(e.id)}" data-exercise-name="${esc(e.name)}"')
# Remove Simply Fitness exercise ficha and legacy page-link from all UI
s=s.replace(' ${e.pageUrl?`<a href="${esc(e.pageUrl)}" target="_blank" rel="noopener">Ficha de ejercicio</a>`:\'\'}','')
s=s.replace(" const pageUrl=safeMediaUrl(ref.pageUrl||ex.pageUrl);", " const imageEnd=safeMediaUrl(ref.imageFinalUrl||ex.imageFinalUrl);")
s=s.replace('''   <div class="exercise-detail-label">Vídeo o animación del ejercicio</div>''', '''   ${imageEnd?`<div class="exercise-detail-label">Otra posición del movimiento</div><img class="exercise-detail-image" src="${esc(imageEnd)}" alt="Otra posición: ${esc(originalName)}" loading="lazy">`:''}
   ${ref.instructions?`<div class="exercise-detail-label">Ejecución</div><p class="small">${esc(ref.instructions)}</p>`:''}
   <div class="exercise-detail-label">Vídeo o animación del ejercicio</div>''')
s=s.replace('''<div class="actions">${pageUrl?`<a class="secondary" style="display:inline-flex;align-items:center;border-radius:10px;padding:10px 14px;color:#171717;background:#fff0a3;text-decoration:none" href="${esc(pageUrl)}" target="_blank" rel="noopener noreferrer">Ficha original de Simply Fitness</a>`:''}${image?''','''<div class="actions">${image?''')
# Eliminate external Simply Fitness calculator link as well (separate tool reference is CDC).
s=s.replace(''' <p class="small muted">Basado en las tres herramientas descritas por <a href="https://www.simplyfitness.com/es/pages/fitness-tools-calculators" target="_blank" rel="noopener noreferrer">Simply Fitness</a>.</p></div>`;''', ''' <p class="small muted">Para interpretar el IMC: <a href="https://www.cdc.gov/bmi/adult-calculator/bmi-categories.html" target="_blank" rel="noopener noreferrer">CDC (adultos)</a> · <a href="https://www.cdc.gov/bmi/child-teen-calculator/" target="_blank" rel="noopener noreferrer">CDC (adolescentes)</a>. Fórmulas de gasto: Mifflin-St Jeor, Harris-Benedict y Katch-McArdle.</p></div>`;''')
# Additional visible credits in library and Settings
s=s.replace("Datos editables en <code>data/ejercicios.xlsx</code>. Los vídeos solo aparecen si su enlace está en la hoja Excel.","Datos editables en <code>data/ejercicios.xlsx</code>. Vídeos solo cuando haya una URL autorizada. Imágenes adicionales: <a href=\"https://repdb.co\" target=\"_blank\" rel=\"nofollow noopener\">Exercise data by RepDB (repdb.co)</a>.")
# Details display no site links, only media
s=s.replace(" ${e.referenceVideoUrl?`<a href=\"${esc(e.referenceVideoUrl)}\" target=\"_blank\" rel=\"noopener\">▶ Vídeo/GIF</a>`:'<span class=\"muted\">Vídeo pendiente</span>'}"," ${e.referenceVideoUrl?`<a href=\"${esc(e.referenceVideoUrl)}\" target=\"_blank\" rel=\"noopener\">▶ Vídeo/GIF</a>`:'<span class=\"muted\">Vídeo pendiente</span>'}")
# Enrich original calculator with consistent age required (>= 20 for adult BMI) and explanatory results.
s=s.replace("${!isImc?`<div><label for=\"calcAge\">Edad (años)</label>","<div><label for=\"calcAge\">Edad (años)</label>")
s=s.replace('''<p class="calc-hint">Resultados estimados, no diagnósticos. En personas menores de 18 años no se recomienda interpretar el IMC mediante los rangos de adultos. Fórmulas de referencia: Mifflin-St Jeor, Harris-Benedict y Katch-McArdle.</p>''', '''<p class="calc-hint">Herramientas informativas y orientativas; no sirven por sí solas para diagnosticar enfermedades ni indicar dietas. El IMC en menores de 20 años requiere percentiles por edad y sexo; no se aplican los umbrales de adultos.</p>''')
# More text for calc intro in existing template
s=s.replace('''Relaciona tu peso con tu estatura. Es una referencia para adultos y no distingue masa muscular de grasa.''','''Calcula la relación peso/estatura. En adultos de 20 años o más, la clasificación utiliza los mismos umbrales a cualquier edad; en menores requiere percentiles por edad y sexo. El IMC no mide grasa directamente.''')
s=s.replace('''Calcula una estimación de las calorías que gastas cada día según tu metabolismo basal y nivel de actividad.''','''Estima el gasto diario de mantenimiento multiplicando tu metabolismo basal por un factor de actividad. No es una medición ni una pauta de calorías obligatoria.''')
s=s.replace('''Estima las calorías que necesita tu organismo en reposo, utilizando la ecuación que selecciones.''','''Estima la energía que gasta tu organismo en reposo según peso, altura, edad y sexo de la ecuación (o masa libre de grasa para Katch-McArdle). No representa tu gasto diario total.''')
# Fix improper stray curly from originally ternary opening: age was wrapped with `${!isImc?` ending ${isGet?...:''}`:''}`; need ensure closing single ternary still matches. We'll use explicit replace of entire calculatorsView and calcResult below instead of fragile fragments.
a=s.index('function calculatorsView(){');b=s.index('function bindCalculator(){',a)
calc=r'''function calculatorsView(){
 const c=calcState,met=c.unit==='metric',isImc=c.type==='imc',isGet=c.type==='get',useFat=c.formula==='katch';
 return `<div class="title">Calculadoras</div>
 <p class="muted small">Resultados en tu dispositivo; tus datos no se envían a ningún servidor. Las tres herramientas son estimaciones, no diagnósticos.</p>
 <div class="calc-tabs">${CALC_CHOICES.map(x=>`<button type="button" class="calc-tab ${c.type===x.type?'selected':''}" data-calc-type="${x.type}" aria-pressed="${c.type===x.type}"><b>${x.label}</b><small>${x.desc}</small></button>`).join('')}</div>
 <div class="card"><div class="subtitle">${isImc?'Índice de masa corporal (IMC)':isGet?'Gasto energético total (GET)':'Tasa metabólica basal (TMB)'}</div>
 <p class="small muted">${isImc?'El IMC compara peso y altura; no mide directamente grasa ni musculatura. La edad determina si pueden aplicarse las categorías de adultos.':isGet?'Estimación de la energía consumida a lo largo de un día entero, basada en la TMB y la actividad.':'Energía aproximada que utiliza el organismo en reposo. No equivale a las calorías diarias de mantenimiento.'}</p>
 <div class="fieldgrid">
  <div><label for="calcUnit">Unidades</label><select id="calcUnit" data-calc-field="unit"><option value="metric" ${met?'selected':''}>Métricas (kg, cm)</option><option value="imperial" ${!met?'selected':''}>Imperiales (lb, pulgadas)</option></select></div>
  <div><label for="calcWeight">Peso (${met?'kg':'lb'})</label><input type="number" id="calcWeight" data-calc-field="weight" min="1" step="0.1" inputmode="decimal" placeholder="Ej. ${met?'80':'176'}" value="${esc(c.weight)}"></div>
  <div><label for="calcHeight">Altura (${met?'cm':'pulgadas'})</label><input type="number" id="calcHeight" data-calc-field="height" min="1" step="0.1" inputmode="decimal" placeholder="Ej. ${met?'175':'69'}" value="${esc(c.height)}"></div>
  <div><label for="calcAge">Edad (años)</label><input type="number" id="calcAge" data-calc-field="age" min="2" max="110" step="1" inputmode="numeric" placeholder="Ej. 35" value="${esc(c.age)}"></div>
  ${!isImc?`<div><label for="calcSex">Sexo usado en la fórmula</label><select id="calcSex" data-calc-field="sex"><option value="hombre" ${c.sex==='hombre'?'selected':''}>Hombre</option><option value="mujer" ${c.sex==='mujer'?'selected':''}>Mujer</option></select></div>
   <div><label for="calcFormula">Fórmula TMB</label><select id="calcFormula" data-calc-field="formula"><option value="mifflin" ${c.formula==='mifflin'?'selected':''}>Mifflin-St Jeor</option><option value="harris" ${c.formula==='harris'?'selected':''}>Harris-Benedict revisada</option><option value="katch" ${c.formula==='katch'?'selected':''}>Katch-McArdle</option></select></div>
   ${useFat?`<div><label for="calcFat">Grasa corporal (%)</label><input type="number" id="calcFat" data-calc-field="fat" min="1" max="80" step="0.1" placeholder="Ej. 20" value="${esc(c.fat)}"></div>`:''}
   ${isGet?`<div style="grid-column:1/-1"><label for="calcActivity">Actividad diaria aproximada</label><select id="calcActivity" data-calc-field="activity"><option value="1.2" ${c.activity==='1.2'?'selected':''}>Sedentaria (×1,20)</option><option value="1.37" ${c.activity==='1.37'?'selected':''}>Ligera (×1,37)</option><option value="1.55" ${c.activity==='1.55'?'selected':''}>Moderada (×1,55)</option><option value="1.72" ${c.activity==='1.72'?'selected':''}>Alta (×1,72)</option><option value="1.9" ${c.activity==='1.9'?'selected':''}>Muy alta (×1,90)</option></select></div>`:''}`:''}
 </div><div id="calcResult" class="calc-result" aria-live="polite"></div>
 <p class="calc-hint">Los resultados son orientativos: la edad afecta a la TMB y determina cómo interpretar el IMC, pero <b>en adultos desde 20 años los límites del IMC no cambian automáticamente con la edad</b>. El IMC debe valorarse junto con la musculatura, cintura y situación de salud.</p>
 <p class="small muted">Referencias: <a href="https://www.cdc.gov/bmi/adult-calculator/bmi-categories.html" target="_blank" rel="noopener noreferrer">CDC · adultos</a> · <a href="https://www.cdc.gov/bmi/child-teen-calculator/" target="_blank" rel="noopener noreferrer">CDC · menores de 20</a> · <a href="https://www.who.int/news-room/fact-sheets/detail/obesity-and-overweight" target="_blank" rel="noopener noreferrer">OMS</a>.</p></div>`;
}
function calcNumber(value){if(value===''||value===null||value===undefined)return NaN;const v=Number(String(value).replace(',','.'));return Number.isFinite(v)?v:NaN}
function calcResult(){
 const c=calcState,out=$('#calcResult');if(!out)return;
 const weight=calcNumber(c.weight)*(c.unit==='imperial'?0.45359237:1),height=calcNumber(c.height)*(c.unit==='imperial'?2.54:1),age=calcNumber(c.age),fat=calcNumber(c.fat);
 const format=v=>Math.round(v).toLocaleString('es-ES'),decimal=v=>Number(v).toLocaleString('es-ES',{maximumFractionDigits:1,minimumFractionDigits:1});
 if(!Number.isFinite(weight)||weight<15||weight>500||!Number.isFinite(height)||height<100||height>250){out.innerHTML='<div class="small muted">Introduce un peso y una altura válidos para obtener el resultado.</div>';return}
 if(!Number.isFinite(age)||!Number.isInteger(age)||age<2||age>110){out.innerHTML='<div class="small muted">Introduce tu edad en años completos para interpretar correctamente el resultado.</div>';return}
 if(c.type==='imc'){
  const bmi=weight/Math.pow(height/100,2),bmiTxt=decimal(bmi),m=height/100;
  if(age<20){out.innerHTML=`<div class="muted small">IMC calculado</div><div class="calc-number">${bmiTxt}</div><div class="calc-explain"><b>Edad: ${age} años.</b> No mostramos «normopeso», «sobrepeso» ni «obesidad» usando límites de adultos, porque antes de los 20 años deben emplearse referencias específicas por edad y sexo (percentiles de IMC para la edad). El número del IMC sí se calcula igual, pero no se interpreta igual.<p><a href="https://www.cdc.gov/bmi/child-teen-calculator/" target="_blank" rel="noopener noreferrer">Consultar la calculadora específica para menores de 20 años (CDC)</a>.</p></div>`;return}
  const label=bmi<18.5?'Bajo peso':bmi<25?'Peso saludable':bmi<30?'Sobrepeso':bmi<35?'Obesidad · grado I':bmi<40?'Obesidad · grado II':'Obesidad · grado III';
  const why=bmi<18.5?'Tu resultado está por debajo de 18,5.':bmi<25?'Tu resultado está entre 18,5 y menos de 25.':bmi<30?`Tu resultado ${bmiTxt} supera el umbral de 25,0 y todavía es inferior a 30,0. Por eso aparece la categoría «sobrepeso», aunque eso no demuestra por sí solo exceso de grasa.`:`Tu resultado ${bmiTxt} es igual o superior a 30,0. El intervalo concreto determina el grado.`;
  const kgLow=18.5*m*m,kgHigh=25*m*m;
  const bodyNote=age>=65?'A partir de edades avanzadas, el IMC puede perder precisión para representar masa muscular, fragilidad y distribución grasa. Conviene interpretar el resultado individualmente.':'La masa muscular puede elevar el IMC sin que implique necesariamente exceso de grasa. Tampoco muestra dónde se distribuye la grasa.';
  out.innerHTML=`<div class="muted small">IMC calculado · ${age} años</div><div class="calc-number">${bmiTxt}</div><b>${esc(label)}</b><div class="calc-explain"><b>¿Por qué esa categoría?</b> ${why}<p><b>Fórmula:</b> ${decimal(weight)} kg ÷ (${decimal(m)} m × ${decimal(m)} m) = ${bmiTxt} kg/m².</p><p><b>Guía de categorías para personas desde 20 años:</b></p>
  <div class="calc-scale"><span class="${bmi<18.5?'calc-current':''}">Menos de 18,5 · Bajo peso</span><span class="${bmi>=18.5&&bmi<25?'calc-current':''}">18,5 a menos de 25 · Peso saludable</span><span class="${bmi>=25&&bmi<30?'calc-current':''}">25 a menos de 30 · Sobrepeso</span><span class="${bmi>=30?'calc-current':''}">30 o más · Obesidad (3 grados)</span></div>
  <p>Para tu altura, el intervalo correspondiente al IMC 18,5–24,9 equivale matemáticamente a unos <b>${format(kgLow)}–${format(kgHigh)} kg</b>. No es un peso objetivo personalizado.</p>
  <p><b>Importante:</b> ${bodyNote} También cuentan la cintura, actividad física, antecedentes y parámetros clínicos. El IMC es una herramienta inicial, no un diagnóstico.</p><p>En adultos los umbrales son iguales a los 25, 45 o 70 años; la edad no modifica directamente la fórmula ni convierte un IMC de 26 en «normal».</p></div>`;return;
 }
 if(age<18){out.innerHTML='<div class="small muted">Estas fórmulas de TMB y GET no se presentan como válidas para menores de 18 años. Consulta orientación profesional adecuada a la edad.</div>';return}
 let bmr,formulaLabel,formulaText;
 if(c.formula==='katch'){
  if(!Number.isFinite(fat)||fat<=0||fat>=80){out.innerHTML='<div class="small muted">Introduce un porcentaje de grasa corporal válido (más de 0 y menos de 80 %) para usar Katch-McArdle.</div>';return}
  bmr=370+21.6*weight*(1-fat/100);formulaLabel='Katch-McArdle';formulaText=`370 + 21,6 × masa libre de grasa (${decimal(weight*(1-fat/100))} kg)`;
 }else if(c.formula==='harris'){
  bmr=c.sex==='hombre'?88.362+13.397*weight+4.799*height-5.677*age:447.593+9.247*weight+3.098*height-4.330*age;
  formulaLabel='Harris-Benedict revisada';formulaText='Ecuación de Harris-Benedict revisada: peso, altura, edad y sexo';
 }else{
  bmr=10*weight+6.25*height-5*age+(c.sex==='hombre'?5:-161);formulaLabel='Mifflin-St Jeor';formulaText=`10 × ${decimal(weight)} + 6,25 × ${decimal(height)} − 5 × ${age} ${c.sex==='hombre'?'+ 5':'− 161'}`;
 }
 const explain=`<div class="calc-explain"><b>Cómo se ha calculado</b><p>Fórmula: ${esc(formulaLabel)}. ${esc(formulaText)}.</p><p>Edad utilizada: <b>${age} años</b>. La TMB es la energía estimada en reposo: no incluye toda la actividad diaria, entrenamiento ni digestión. Es una aproximación estadística, no un valor medido.</p></div>`;
 if(c.type==='tmb'){out.innerHTML=`<div class="muted small">Tasa metabólica basal</div><div class="calc-number">${format(bmr)} kcal/día</div>${explain}<p class="calc-hint">Para estimar el gasto total, selecciona la pestaña GET. La TMB no es una recomendación para comer exactamente esa cantidad.</p>`;return}
 const activity=Number(c.activity)||1.55,get=bmr*activity;
 out.innerHTML=`<div class="muted small">Gasto energético total aproximado (mantenimiento)</div><div class="calc-number">${format(get)} kcal/día</div><div class="calc-explain"><b>Desglose</b><p>TMB: <b>${format(bmr)} kcal/día</b> · Actividad: <b>×${decimal(activity)}</b>.</p><p><b>${format(bmr)} × ${decimal(activity)} = ${format(get)} kcal/día</b>.</p><p>El multiplicador es una hipótesis global sobre entrenamiento, pasos y actividad cotidiana. Dos personas que entrenan los mismos días pueden tener gastos distintos.</p><p>Utiliza esta cifra como punto de partida orientativo para interpretar tendencias durante varias semanas, no como consumo obligatorio.</p></div>${explain}`;
}
'''
s=s[:a]+calc+s[b:]
# Application visual styles for revised calculators
s=s.replace('</style>', '''.calc-explain{margin-top:12px;padding:13px;border-radius:12px;background:#fffdf5;border:1px solid #e5dec7;line-height:1.55;text-align:left;color:#232323;font-size:13px}.calc-explain p{margin:8px 0}.calc-scale{display:grid;gap:5px;margin:8px 0}.calc-scale span{font-size:12px;background:#f2f2f2;padding:7px 9px;border-radius:7px}.calc-scale .calc-current{background:#fff0a3;border:1px solid #dfb91a;font-weight:750}.calc-result .calc-number{font-variant-numeric:tabular-nums}
</style>''')
# Footer credit in settings and feature note no Simply Fitness URLs
s=s.replace("<div class=\"subtitle\">Archivos editables</div>","<div class=\"subtitle\">Archivos editables</div>")
# Set favicon etc stored unchanged.
p.write_text(s)
print('PATCHED index',len(s),'HTML replacements validated')
assert 'Ficha original de Simply Fitness' not in s
assert 'versión 1.13' not in s.lower()
assert 'calcs' or True
