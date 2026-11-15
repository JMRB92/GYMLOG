from playwright.sync_api import sync_playwright
from pathlib import Path
import json
root=Path('/mnt/data/gymlog_v114_build');page_html=(root/'GYM_LOG_v1.14_prueba.html').read_text()
old=json.loads(Path('/mnt/data/GYM_LOG_v1.13_rutinas.json').read_text())
old[0]['active']=True
session={'id':'historic-session-001','routineId':old[0]['id'],'routineNameSnapshot':old[0]['name'],'status':'completed','completedAt':'2026-10-15T17:30:00.000Z','exercises':[{'id':'original-record','exerciseId':old[0]['days'][0]['exercises'][0]['exerciseId'],'exerciseNameSnapshot':'Máquina de aductores glúteos','sets':[{'weight':60,'reps':12,'completed':True}]}]}
db={'version':1,'library':[],'routines':old,'sessions':[session],'activeSession':None,'settings':{'unit':'kg'},'lastRoutine':old[0]['id'],'lastDay':old[0]['days'][0]['id']}
setup='''<script>window.__storage={};Object.defineProperty(window,'localStorage',{configurable:true,value:{getItem(k){return Object.prototype.hasOwnProperty.call(window.__storage,k)?window.__storage[k]:null},setItem(k,v){window.__storage[k]=String(v)},removeItem(k){delete window.__storage[k]}}});window.localStorage.setItem('gymlog_db',JSON.stringify('''+json.dumps(db,ensure_ascii=False)+'''));</script>'''
page_html=page_html.replace('<script>\n(()=>{',setup+'\n<script>\n(()=>{',1)
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 page=browser.new_page()
 errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content(page_html,timeout=90000,wait_until='domcontentloaded');page.wait_for_timeout(1200)
 result=page.evaluate('''() => {const d=JSON.parse(window.__storage.gymlog_db);return {routines:d.routines.map(r=>[r.name,r.days.length,r.active]),sessions:d.sessions,libraryCount:d.library.length,oldExerciseId:d.routines[0].days[0].exercises[0].exerciseId,canonicalId:d.routines[0].days[0].exercises[0].referenceExerciseId}}''')
 print('MIGRATION',result['routines'],'LIB',result['libraryCount'],'OLD',result['oldExerciseId'],'NEW',result['canonicalId'],'HISTORY',len(result['sessions']))
 assert len(result['sessions'])==1 and result['sessions'][0]['exercises'][0]['sets'][0]['weight']==60
 assert result['routines'][0][1]==5 and result['routines'][0][2] is True
 assert result['oldExerciseId']==old[0]['days'][0]['exercises'][0]['exerciseId']
 assert result['canonicalId'].startswith('excel-')
 assert result['libraryCount']==235 and errors==[]
 browser.close()
