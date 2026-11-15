import json,re,unicodedata,hashlib,copy
from pathlib import Path
from artifact_tool import Blob, Workbook, SpreadsheetFile
ROOT=Path('/mnt/data/gymlog_v114_build');DATA=ROOT/'data'
orig=json.loads((DATA/'routines.json').read_text())
byname={r['name']:r for r in orig}

def norm(x):
 return ' '.join(''.join(ch for ch in unicodedata.normalize('NFD',x.casefold()) if unicodedata.category(ch)!='Mn').split())

def R(templ,days,source_notes=None):
 r=byname[templ];old=r['days']; result=[]
 for di,(dn,items) in enumerate(days):
  oldday=old[di] if di<len(old) else None
  d={'id':oldday['id'] if oldday else f'gymlog114-{r["id"]}-d{di+1}','name':dn,'exercises':[]}
  for ei,row in enumerate(items):
   name,cat,sets,reps,*rest=row
   extra=rest[0] if rest else {}
   oldex=oldday['exercises'][ei] if oldday and ei<len(oldday['exercises']) else None
   # Every slot stays stable for installed users; template reference points to canonical official catalog.
   stable_exid=oldex.get('exerciseId') if oldex else f'gymlog114-{r["id"]}-e{di+1}-{ei+1}'
   obj={'id':oldex['id'] if oldex else f'gymlog114-slot-{r["id"]}-{di+1}-{ei+1}',
     'exerciseId':stable_exid,'name':name,'variant':'',
     'sets':sets,'reps':reps,'rest':120,'notes':extra.get('notes',''),
     'metric':extra.get('metric','reps'),'catalogName':cat}
   if extra.get('rir') is not None:obj['rir']=extra['rir']
   if extra.get('repsNote'):obj['repsNote']=extra['repsNote']
   d['exercises'].append(obj)
  result.append(d)
 r['days']=result
 if source_notes:r['sourceNotes']=source_notes
 return r

def q(name,cat,sets,reps,**kw):return (name,cat,sets,reps,kw)
# First routine -- source is actual 5-day uploaded PDF.
R('Plan de entrenamiento — 5 días',[
 ('Día 1 — Glúteo y femoral',[
  q('Máquina de aductores glúteos','Aducción de cadera en máquina',3,'12, 10, 8'),q('Hip thrust','Hip thrust en máquina específica',3,'12, 10, 8'),q('Máquina patada de glúteo tumbada','Patada de glúteo en máquina tumbada',3,'12, 10, 8'),q('Búlgaras','Sentadilla búlgara con mancuernas',3,'12, 10, 8'),q('Máquina femoral sentado','Curl femoral sentado en máquina de discos',3,'12, 10, 8'),q('Peso muerto rumano','Peso muerto rumano con barra',3,'12, 10, 8')]),
 ('Día 2 — Espalda, hombro trasero y bíceps',[
  q('Jalón','Jalón con agarre ancho',3,'12, 10, 8'),q('Remo abierto en polea','Remo sentado en polea con agarre ancho',3,'12, 10, 8'),q('Máquina asistida espalda alta','Remo alto en máquina (High Row)',3,'12, 10, 8'),q('Máquina hombro trasero','Aperturas inversas en máquina (Peck Deck invertido)',3,'12, 10, 8'),q('Curl de bíceps con barra Z','Curl con barra EZ',3,'12, 10, 8'),q('Curl martillo','Curl alterno de martillo con mancuernas',3,'12, 10, 8')]),
 ('Día 3 — Cuádriceps y aductores',[
  q('Máquina aductor','Aducción de cadera en máquina',3,'12, 10, 8'),q('Máquina extensión de cuádriceps','Extensión de piernas en máquina',3,'12, 10, 8'),q('Zancadas (20 pasos)','Zancadas caminando con mancuernas',3,'12, 10, 8',notes='El documento también indica 20 pasos; mantener ambas anotaciones sin reinterpretarlas.'),q('Hack','Sentadilla Hack en máquina',3,'12, 10, 8'),q('Prensa pendular','Prensa pendular de piernas',3,'12, 10, 8')]),
 ('Día 4 — Hombros, bíceps, tríceps y pecho',[
  q('Máquina elevaciones laterales','Elevaciones laterales en máquina',3,'12, 10, 8'),q('Press militar','Press militar de pie con barra',3,'12, 10, 8'),q('Hombro frontal en polea con barra recta','Elevación frontal en polea con barra recta',3,'12, 10, 8'),q('Máquina apertura de pecho','Aperturas en máquina Peck Deck o Contractora',3,'12, 10, 8'),q('Extensión de tríceps en polea con barra Z','Extensión de tríceps en polea alta con barra Z',3,'12, 10, 8'),q('Máquina fondos de tríceps','Fondos de tríceps en máquina sentado',3,'12, 10, 8'),q('Curl de bíceps en polea con barra Z','Curl de bíceps en polea baja con barra Z',0,'',notes='El PDF no especifica series ni repeticiones; se pueden añadir manualmente durante el entrenamiento.')]),
 ('Día 5 — Piernas completas',[
  q('Máquina aductores','Aducción de cadera en máquina',3,'12, 10, 8'),q('Máquina femoral sentado','Curl femoral sentado en máquina de discos',3,'12, 10, 8'),q('Máquina patada de glúteo tumbada','Patada de glúteo en máquina tumbada',3,'12, 10, 8'),q('Máquina extensión de cuádriceps','Extensión de piernas en máquina',3,'12, 10, 8'),q('Ejercicio de silla para cuádriceps','Sentadilla isométrica apoyado sobre la pared',3,'1 minuto',metric='duration',notes='Aumentar progresivamente el tiempo. Duración por serie: 60 segundos.')]),
],source_notes='PDF original: 3 series de 12, 10 y 8 repeticiones, salvo las excepciones expresas. Calentamiento previo; descanso de 2 minutos; después 30 minutos de cardio en cinta o bicicleta.')
# Second routine exact 5-day PDF, including unusual 12 10 8 8, Hip Thrust 3x10 and unspecified scheme.
R('TABLA DE ENTRENAMIENTO',[
 ('DÍA 1 — PECHO Y TRÍCEPS',[
  q('Máquina apertura','Aperturas en máquina Peck Deck o Contractora',4,'12, 10, 8, 6',rir='indicado sin valor'),q('Máquina press plano','Press de banca en máquina sentado',4,'12, 10, 8, 6',rir='indicado sin valor'),q('Máquina press superior','Press inclinado en máquina',4,'12, 10, 8, 6',rir='indicado sin valor'),q('Máquina press inferior','Press declinado en máquina',4,'12, 10, 8, 6',rir='indicado sin valor'),q('Extensión tríceps polea barra Z','Extensión de tríceps en polea alta con barra Z',4,'12, 10, 8, 6',rir='indicado sin valor'),q('Máquina fondo tríceps','Fondos de tríceps en máquina sentado',0,'',notes='PDF: no se indican series, repeticiones ni RIR.')]),
 ('DÍA 2 — ESPALDA Y BÍCEPS',[
  q('Jalón','Jalón con agarre ancho',4,'12, 10, 8, 6',rir='indicado sin valor'),q('Máquina remo abierto','Remo abierto en máquina',4,'12, 10, 8, 6',rir='indicado sin valor'),q('Máquina espalda alta','Remo alto en máquina (High Row)',4,'12, 10, 8, 6',rir='indicado sin valor'),q('Remo en máquina asistida','Remo en máquina',4,'12, 10, 8, 6',rir='indicado sin valor'),q('Curl bíceps máquina/polea unilateral','Curl de bíceps unilateral en polea baja',4,'12, 10, 8, 6',rir='indicado sin valor'),q('Curl bíceps máquina discos','Curl de bíceps en máquina de discos',4,'12, 10, 8, 6',rir='indicado sin valor')]),
 ('DÍA 3 — PIERNAS COMPLETAS',[
  q('Máquina aductores','Aducción de cadera en máquina',4,'12, 10, 8, 6',rir='indicado sin valor'),q('Máquina femoral sentado','Curl femoral sentado en máquina de discos',4,'12, 10, 8, 6',rir='indicado sin valor'),q('Máquina extensión cuádriceps','Extensión de piernas en máquina',4,'12, 10, 8, 6',rir='indicado sin valor'),q('Zancadas','Zancadas caminando con mancuernas',0,'20 pasos',notes='PDF: 20 pasos, sin número de series ni RIR. No imponer tres series.'),q('Hip Thrust','Hip thrust en máquina específica',3,'10',rir='indicado sin valor',notes='PDF: 10 × 3 (10 repeticiones, 3 series).'),q('Prensa pendular','Prensa pendular de piernas',4,'12, 10, 8, 6',rir='indicado sin valor')]),
 ('DÍA 4 — HOMBROS',[
  q('Máquina vuelo pájaro','Pájaros en máquina',4,'12, 10, 8, 6',rir='indicado sin valor'),q('Press militar agarre frontal','Press de hombros en máquina con agarre frontal',4,'12, 10, 8, 6',rir='indicado sin valor'),q('Hombro frontal polea barra recta','Elevación frontal en polea con barra recta',4,'12, 10, 8, 6',rir='indicado sin valor'),q('Máquina asistida hombro trasero','Aperturas inversas en máquina (Peck Deck invertido)',4,'12, 10, 8, 8',rir='indicado sin valor'),q('Vuelo pájaro mancuerna','Pájaros con mancuernas inclinado',4,'12, 10, 8, 6',rir='indicado sin valor')]),
 ('DÍA 5 — TREN SUPERIOR — ESPALDA, PECHO Y BRAZOS',[
  q('Jalón agarre estrecho','Jalón al pecho con agarre cerrado',4,'12, 10, 8, 6',rir='indicado sin valor'),q('Máquina "T" agarre superior','Remo en máquina T con agarre superior',4,'12, 10, 8, 6',rir='indicado sin valor'),q('Press plano','Press de banca en máquina sentado',4,'12, 10, 8, 6',rir='indicado sin valor'),q('Press superior','Press inclinado en máquina',4,'12, 10, 8, 6',rir='indicado sin valor'),q('Tríceps polea barra Z','Extensión de tríceps en polea alta con barra Z',4,'12, 10, 8, 6',rir='indicado sin valor'),q('Bíceps barra Z','Curl con barra EZ',4,'12, 10, 8, 6',rir='indicado sin valor')])
],source_notes='PDF original: mantener el RIR según planificación; no se indican valores numéricos. Las series sin especificar no se han inventado.')
# The third user-confirmed routine is PRO-only hybrid, 37 exercises, separate biceps and triceps at the end.
R('Rutina híbrida — 5 días',[
 ('Día 1 — Lunes — Pierna A',[
 q('Aductor (cierre)','Aducción de cadera en máquina',3,'10–15'),q('Extensión de cuádriceps','Extensión de piernas en máquina',4,'10–15'),q('Zancadas','Zancadas caminando con mancuernas',3,'8–12'),q('Prensa','Prensa de piernas inclinada a 45°',4,'8–12'),q('Gemelos','Elevación de gemelos de pie en máquina',4,'15–20'),q('Hack squat','Sentadilla Hack en máquina',3,'8–12')]),
 ('Día 2 — Martes — Pecho, hombro y tríceps',[
 q('Press inclinado','Press inclinado en máquina',4,'8–12'),q('Press banca plano','Press de banca en máquina sentado',3,'6–10'),q('Aperturas','Aperturas en máquina Peck Deck o Contractora',3,'10–15'),q('Press pecho polea baja','Press de pecho en polea baja',3,'8–12'),q('Elevaciones laterales','Elevaciones laterales en máquina',4,'12–20'),q('Tríceps en polea','Extensión de tríceps en polea con cuerda',3,'8–12'),q('Extensión de tríceps sobre cabeza','Extensión de tríceps sobre la cabeza en polea con cuerda',3,'10–15')]),
 ('Día 3 — Miércoles — Espalda y bíceps',[
 q('Jalón al pecho','Jalón con agarre ancho',4,'6–10'),q('Remo polea baja','Remo sentado en polea baja',4,'8–12'),q('Remo bajo unilateral','Remo unilateral en máquina',3,'8–12'),q('Pullover cuerda','Pullover en polea con cuerda',3,'10–15'),q('Face pull','Face pull en polea con cuerda',4,'12–20'),q('Reverse fly','Aperturas inversas en máquina (Peck Deck invertido)',2,'12–20'),q('Curl bíceps','Curl alterno con mancuernas',3,'8–12'),q('Curl bíceps inclinado','Curl inclinado con mancuernas',3,'10–15')]),
 ('Día 4 — Jueves — Pierna B y extras',[
 q('Abductor (abre)','Abducción de cadera en máquina',3,'12–20'),q('Hip thrust','Hip thrust en máquina específica',4,'8–12'),q('Femoral sentado','Curl femoral sentado en máquina de discos',3,'10–15'),q('Peso muerto rumano','Peso muerto rumano con barra',3,'8–10'),q('Femoral tumbado','Curl de pierna tumbado en máquina de femoral',3,'10–15'),q('Lumbares con lastre','Hiperextensiones lumbares con lastre',2,'10–15'),q('Abdominales con rueda','Abdominales con rueda',3,'8–15'),q('Pallof press','Pallof press en polea',2,'10–15')]),
 ('Día 5 — Sábado — Pecho, espalda y hombro',[
 q('Press inclinado','Press inclinado en máquina',3,'6–10'),q('Aperturas','Aperturas en máquina Peck Deck o Contractora',3,'10–15'),q('Jalón unilateral','Jalón unilateral en polea',3,'8–12'),q('Remo con apoyo de pecho','Remo en máquina con apoyo de pecho',3,'8–12'),q('Face pull','Face pull en polea con cuerda',3,'10–15'),q('Elevaciones laterales','Elevaciones laterales en máquina',3,'10–15'),q('Bíceps','Bíceps (ejercicio por definir)',3,'15–20',notes='Elegir un ejercicio de bíceps; no se ha especificado cuál.'),q('Tríceps','Tríceps (ejercicio por definir)',3,'15–20',notes='Elegir un ejercicio de tríceps; no se ha especificado cuál.')])
],source_notes='RIR general recomendado 1–2 según la indicación de la rutina; selección exacta del ejercicio de bíceps y tríceps del Día 5 pendiente.')
byname['Rutina híbrida — 5 días']['proOnly']=True
# Other pre-built routines: preserve all their exercises and days; map each to canonical catalogue by curated decisions.
other_map={
'Jalón al pecho':'Jalón con agarre ancho','Press de pecho en máquina':'Press de banca en máquina sentado','Prensa':'Prensa de piernas inclinada a 45°',
'Curl femoral':'Curl de piernas sentado','Elevaciones laterales en polea':'Elevación lateral con cable a una mano','Curl en polea':'Curl de bíceps en polea baja con barra Z',
'Extensión de tríceps en polea':'Extensión de tríceps en polea con cuerda','Crunch en polea':'Abdominales con cuerda en polea alta',
'Remo sentado en polea':'Remo sentado en polea baja','Press de pecho en polea baja':'Press de pecho en polea baja',
'Hack squat':'Sentadilla Hack en máquina','Peso muerto rumano':'Peso muerto rumano con barra','Pájaros en máquina':'Pájaros en máquina',
'Curl martillo':'Curl alterno de martillo con mancuernas','Extensión de tríceps por encima de la cabeza en polea':'Extensión de tríceps sobre la cabeza en polea con cuerda',
'Plancha':'Plancha','Press inclinado con mancuernas':'Press banca inclinado con mancuernas',
'Aperturas en polea':'Aperturas en polea media','Remo unilateral en polea':'Remo unilateral sentado en polea baja',
'Pullover en polea':'Pullover en polea','Gemelos en máquina':'Elevación de gemelos de pie en máquina',
'Extensión de cuádriceps':'Extensión de piernas en máquina','Press de hombros en máquina':'Press de hombros en máquina',
'Face pull':'Face pull en polea con cuerda'
}
for key in ['Full Body de 2 días','Hipertrofia de 5 días','Push Pull Legs de 3 días']:
 for day in byname[key]['days']:
  for e in day['exercises']:
   e['catalogName']=other_map.get(e['name'],e['name'])
   # Avoid invalid placeholder references for old exercise table; preserve existing history-related IDs.
# Audit official routines before exporting
assert [len(x['days']) for x in orig]==[5,5,2,5,3,5]
assert [sum(len(y['exercises']) for y in x['days']) for x in orig]==[29,29,16,24,19,37]
# Rebuild from real Excel rows, retain 143 unique official names unchanged.
w=SpreadsheetFile.import_xlsx(Blob.load(str(DATA/'ejercicios.xlsx')))
sh=w.worksheets.get_item_at(0)
rows=sh.get_range('A1:J144').values
assert len(rows)==144
base=[]
for row in rows[1:]:
 rid,grp,name,img,page,video,review,fix,notes,warning=row
 assert name and grp
 base.append({'id':f'excel-{rid}','name':str(name),'group':str(grp),'equipment':'','image':str(fix or img or ''),'imageFinal':'','video':str(video or ''),'aliases':[],'instructions':'','source':'Simply Fitness: URL de imagen heredada; licencia de reutilización comercial sin verificar','status':str(review or 'SIN REVISAR'),'notes':str(notes or '')})
# User's naming is always authoritative. New entries supplement, not replace, the first 143.
extra={
'Pectorales':[
'Press inclinado en máquina','Press declinado en máquina','Press de pecho en polea baja','Press plano en multipower','Press inclinado en multipower','Press declinado en multipower','Aperturas en polea alta','Aperturas en polea media','Aperturas en polea baja','Aperturas declinadas con mancuernas','Press de pecho en máquina convergente','Press de pecho unilateral en máquina','Press de pecho en polea media','Fondos en paralelas con énfasis en pecho','Aperturas de pecho con banda elástica'],
'Espalda':['Pulldown en máquina','Pulldown unilateral en máquina','Remo sentado en polea baja','Remo sentado en polea con agarre ancho','Remo sentado en polea con agarre cerrado','Remo unilateral sentado en polea baja','Remo abierto en máquina','Remo cerrado en máquina','Remo unilateral en máquina','Remo alto en máquina (High Row)','Remo en máquina con apoyo de pecho','Remo en máquina T con agarre superior','Jalón unilateral en polea','Jalón unilateral en máquina','Dominadas asistidas en máquina','Dominadas neutras','Dominadas lastradas','Pullover en polea','Pullover en polea con cuerda','Hiperextensiones lumbares con lastre'],
'Hombros':['Pájaros en máquina','Aperturas inversas en máquina (Peck Deck invertido)','Elevaciones laterales en máquina','Elevaciones laterales en máquina de discos','Elevaciones laterales en polea bilateral','Press de hombros en máquina','Press de hombros en máquina con agarre frontal','Elevación frontal en máquina','Elevación frontal en polea con barra recta','Face pull en polea con cuerda','Press militar de pie con barra','Encogimientos de hombros en máquina','Encogimientos de hombros en multipower','Pájaros con mancuernas inclinado'],
'Bíceps':['Curl de bíceps en polea baja con barra Z','Curl de bíceps unilateral en polea baja','Curl de bíceps en máquina','Curl de bíceps en máquina de discos','Curl de predicador en máquina'],
'Tríceps':['Extensión de tríceps en polea alta con barra Z','Fondos de tríceps en máquina sentado','Fondos de tríceps en máquina de discos','Extensión de tríceps sobre la cabeza en polea con cuerda','Extensión de tríceps en máquina'],
'Cuádriceps':['Extensión de piernas en máquina','Sentadilla Hack en máquina','Prensa pendular de piernas','Prensa de piernas inclinada a 45°','Prensa de piernas horizontal','Prensa de piernas vertical','Zancadas caminando con mancuernas','Zancadas caminando con barra','Sentadilla pendular en máquina'],
'Femoral o isquiotibiales':['Curl femoral sentado en máquina de discos','Curl femoral sentado unilateral','Peso muerto rumano con barra','Peso muerto rumano con mancuernas','Curl femoral tumbado unilateral en máquina'],
'Glúteos':['Hip thrust en máquina específica','Patada de glúteo en máquina tumbada','Sentadilla búlgara con mancuernas','Hip thrust en multipower','Patada de glúteo en máquina de pie','Patada de glúteo con polea'],
'Aductores':['Aducción de cadera en máquina','Aducción de cadera en polea baja'],
'Abductores':['Abducción de cadera en máquina','Abducción de cadera en polea baja'],
'Gemelos':['Elevación de gemelos de pie en máquina','Elevación de gemelos en prensa','Elevación de gemelos en multipower'],
'Abdominales':['Abdominales con rueda','Pallof press en polea','Plancha lateral','Crunch en polea alta'],
'Antebrazos':['Curl de muñeca en polea','Curl inverso con barra Z']}
# RepDB verified IDs from public repo. Images are third-party URLs, conditionally displayed.
repdb={
'Press plano en multipower':'smith-machine-bench-press','Press inclinado en multipower':'smith-machine-incline-bench-press','Press declinado en multipower':'smith-machine-decline-bench-press',
'Press de pecho en polea baja':'cable-chest-press','Aperturas en polea media':'cable-fly','Fondos en paralelas con énfasis en pecho':'dips',
'Remo sentado en polea baja':'seated-cable-row','Remo sentado en polea con agarre ancho':'wide-grip-seated-cable-row','Remo unilateral sentado en polea baja':'one-arm-seated-cable-row',
'Remo en máquina con apoyo de pecho':'chest-supported-machine-row','Jalón unilateral en polea':'one-arm-lat-pulldown','Dominadas asistidas en máquina':'assisted-pull-ups','Dominadas neutras':'neutral-grip-pull-ups','Dominadas lastradas':'weighted-pull-up',
'Pullover en polea':'straight-arm-pulldown','Hiperextensiones lumbares con lastre':'back-extension',
'Pájaros en máquina':'machine-reverse-fly','Aperturas inversas en máquina (Peck Deck invertido)':'machine-reverse-fly',
'Elevaciones laterales en máquina de discos':'plate-loaded-lateral-raise','Press de hombros en máquina':'machine-shoulder-press',
'Elevación frontal en polea con barra recta':'straight-bar-cable-front-raise','Face pull en polea con cuerda':'face-pull','Press militar de pie con barra':'ohp',
'Encogimientos de hombros en multipower':'smith-machine-shrug','Pájaros con mancuernas inclinado':'dumbbell-reverse-fly',
'Curl de bíceps unilateral en polea baja':'cable-curl','Curl de bíceps en máquina':'machine-bicep-curl','Curl de predicador en máquina':'machine-preacher-curl',
'Fondos de tríceps en máquina sentado':'seated-dip-machine','Extensión de tríceps en máquina':'machine-triceps-extension',
'Extensión de tríceps sobre la cabeza en polea con cuerda':'cable-overhead-tricep-extension',
'Extensión de piernas en máquina':'leg-extension','Sentadilla Hack en máquina':'hack-squat','Prensa de piernas inclinada a 45°':'leg-press',
'Prensa de piernas horizontal':'horizontal-leg-press','Zancadas caminando con mancuernas':'walking-lunge',
'Curl femoral sentado en máquina de discos':'seated-leg-curl','Curl femoral sentado unilateral':'seated-leg-curl',
'Peso muerto rumano con barra':'romanian-deadlift','Peso muerto rumano con mancuernas':'dumbbell-romanian-deadlift',
'Hip thrust en máquina específica':'plate-loaded-glute-drive','Sentadilla búlgara con mancuernas':'bulgarian-split-squat','Hip thrust en multipower':'smith-machine-hip-thrust',
'Patada de glúteo con polea':'cable-kickback','Aducción de cadera en máquina':'hip-adduction','Abducción de cadera en máquina':'hip-abduction',
'Elevación de gemelos de pie en máquina':'standing-calf-raise','Elevación de gemelos en multipower':'smith-machine-calf-raise',
'Abdominales con rueda':'ab-wheel-rollout','Pallof press en polea':'cable-pallof-press','Plancha lateral':'side-plank',
'Prensa pendular de piernas':None,
}
# Manual aliases are not a substitute for the user-chosen canonical name.
aliases={
'Press de banca en máquina sentado':['Press plano en máquina'],
'Pájaros en máquina':['Máquina vuelo pájaro'],
'Aperturas inversas en máquina (Peck Deck invertido)':['Peck Deck invertido'],
'Remo sentado en polea con agarre ancho':['Remo abierto en polea'],
'Pullover en polea con cuerda':['Pullover cuerda'],
'Extensión de tríceps sobre la cabeza en polea con cuerda':['Extensión de tríceps sobre cabeza'],
'Curl de bíceps en polea baja con barra Z':['Curl de bíceps en polea con barra Z'],
}
def equip(n):
 z=n.casefold()
 if 'multipower' in z or 'smith' in z:return 'Máquina Smith / multipower'
 if 'mancuerna' in z:return 'Mancuernas'
 if 'polea' in z or 'cuerda' in z:return 'Polea'
 if 'máquina' in z or 'maquina' in z or 'prensa' in z or 'hack ' in z:return 'Máquina'
 if 'barra' in z:return 'Barra'
 if 'banda' in z:return 'Banda elástica'
 if 'rueda' in z:return 'Rueda abdominal'
 return 'Variable / propio peso'
idx={norm(e['name']):e for e in base}; additions=[]
for group,names in extra.items():
 for name in names:
  k=norm(name)
  if k in idx:continue
  rid=repdb.get(name);image=(f'https://raw.githubusercontent.com/RepDB/exercise-dataset/main/images/flat/{rid}-peak.webp' if rid else '')
  start=(f'https://raw.githubusercontent.com/RepDB/exercise-dataset/main/images/flat/{rid}-start.webp' if rid else '')
  eid=f'excel-{144+len(additions)}'
  record={'id':eid,'name':name,'group':group,'equipment':equip(name),'image':image,'imageFinal':start,
  'video':'','aliases':aliases.get(name,[]),'instructions':'','source':('RepDB (https://repdb.co), licencia gratuita con atribución; verificar correspondencia de imagen' if rid else 'Pendiente de imagen verificada'),
  'status':'PENDIENTE VERIFICACIÓN' if rid else 'SIN IMAGEN VERIFICADA','notes':''}
  idx[k]=record;additions.append(record)
# Some original records should have correct RepDB illustrations when original source URL conflicts with an exercise type.
flagged=['Press Militar','Press Militar con mancuernas','Remo en máquina','Sentadilla sumo con kettlebell']
for e in base:
 if e['name'] in flagged:
  e['image']='';e['status']='IMAGEN DESCARTADA POR POSIBLE CONFUSIÓN';e['notes']='La ilustración heredada podría representar un movimiento o equipamiento distinto. Requiere sustitución verificada.'
 if e['name']=='Curl de muñeca con barra sentado' or e['name']=='Extensión de muñeca con barra sentado':e['group']='Antebrazos'
 if e['name']=='Ejercicio Superman en cuadrupedia':e['group']='Abdominales'
# Guarantee every explicit canonical routine mapping resolves; for pending 'Bíceps'/'Tríceps' leave as user choice placeholders.
for r in orig:
 for d in r['days']:
  for e in d['exercises']:
   canonical=e.get('catalogName',e['name']);target=idx.get(norm(canonical))
   if not target and canonical not in ['Bíceps (ejercicio por definir)','Tríceps (ejercicio por definir)']:
    print('MISSING CANONICAL',canonical,'in',r['name'])
    # Fail here to avoid silently wrong mappings.
    raise ValueError(canonical)
   if target:
    e['referenceExerciseId']=target['id'];e['catalogName']=target['name']
   else:
    e['referenceExerciseId']='';e['catalogStatus']='pending'
# serialize official routines and fallback
(DATA/'routines.json').write_text(json.dumps(orig,ensure_ascii=False,indent=2))
all_records=base+additions
assert len(all_records)==len({norm(e['name']) for e in all_records})
(DATA/'exercises-fallback.json').write_text(json.dumps(all_records,ensure_ascii=False,indent=2))
# Create editable Excel only with GYM LOG selected items, not all RepDB dataset.
work=Workbook.create();sheet=work.worksheets.add('EJERCICIOS')
headers=['ID','Nº','Grupo muscular','Ejercicio (nombre original)','Equipamiento','Imagen inicial','Imagen final','Vídeo / GIF','Alias (separar con |)','Instrucciones','Fuente / licencia','Revisión','Notas']
vals=[headers]
for i,e in enumerate(all_records,1):vals.append([e['id'],i,e['group'],e['name'],e.get('equipment',''),e.get('image',''),e.get('imageFinal',''),e.get('video',''),' | '.join(e.get('aliases',[])),e.get('instructions',''),e.get('source',''),e.get('status',''),e.get('notes','')])
sheet.get_range_by_indexes(0,0,len(vals),len(headers)).values=vals
sheet.get_range('A1:M1').format={'fill':'#242424','font':{'bold':True,'color':'#FFCC00'},'row_height':29,'vertical_alignment':'center'}
sheet.freeze_panes.freeze_rows(1)
for col,width in [('A',15),('B',8),('C',23),('D',46),('E',22),('F',37),('G',37),('H',26),('I',40),('J',38),('K',43),('L',24),('M',40)]:sheet.get_range(f'{col}1:{col}{len(vals)}').format.column_width=width
sheet.get_range(f'A2:M{len(vals)}').format.row_height=22
sh2=work.worksheets.add('INSTRUCCIONES')
sh2.get_range('A1:B8').values=[['GYM LOG v1.14','Catálogo editable'],['Ejercicios originales',len(base)],['Ejercicios nuevos',len(additions)],['Total',len(all_records)],['Nombres','No renombrar los originales sin confirmar equivalencias.'],['Imágenes','Las fuentes externas requieren internet. No se incluye ningún vídeo sin licencia verificada.'],['Licencia RepDB','Atribución obligatoria; uso dentro de la app, no revender como base de datos.'],['Rutinas','Las plantillas están en data/routines.json; el historial del dispositivo se preserva.']]
sh2.get_range('A1:B1').format={'fill':'#242424','font':{'bold':True,'color':'#FFCC00'}}
sh2.get_range('A1:A8').format.column_width=28;sh2.get_range('B1:B8').format.column_width=100
out=DATA/'ejercicios.xlsx';SpreadsheetFile.export_xlsx(work).save(str(out))
# Small audit output used later to build test assertions
(ROOT/'data_audit.json').write_text(json.dumps({'old':len(base),'added':len(additions),'total':len(all_records),'templates':[{'name':r['name'],'days':len(r['days']),'slots':sum(len(d['exercises']) for d in r['days'])} for r in orig],'images_new':sum(bool(r['image']) for r in additions),'no_image_new':[r['name'] for r in additions if not r['image']]},ensure_ascii=False,indent=2))
print('RESULT', (ROOT/'data_audit.json').read_text()[:5000])
