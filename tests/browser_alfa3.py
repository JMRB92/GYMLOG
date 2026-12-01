"""Pruebas de navegador de la rama 2.0. Ejecutar desde la raíz con servidor HTTP."""
import json, os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
BASE=os.environ.get("GYMLOG_TEST_URL","http://127.0.0.1:8765/")
FIXTURE={"version":1,"library":[{"id":"test-ex","name":"Press de prueba","group":"Pecho","isCustom":True}],"routines":[{"id":"test-r","name":"Rutina de prueba","isTemplate":False,"active":True,"days":[{"id":"d1","name":"Día de prueba","exercises":[]}]}],"sessions":[{"id":"test-s","status":"completed","completedAt":"2026-10-15T17:30:00.000Z","routineNameSnapshot":"Rutina de prueba","dayNameSnapshot":"Día de prueba","exercises":[{"id":"test-e","exerciseId":"test-ex","exerciseNameSnapshot":"Press de prueba","sets":[{"weight":60,"reps":12,"completed":True}]}]}],"activeSession":None,"settings":{"unit":"kg","backupReminder":{"mode":"never","until":0}}}
def open_disclosures(page, locator):
    locator.evaluate("""el=>{for(let p=el.parentElement;p;p=p.parentElement){if(p.tagName==='DETAILS'&&!p.open)p.open=true}}""")

def ready(page):
    try:
        page.wait_for_selector('#nav [data-page="home"]',timeout=30000)
    except Exception:
        print("ARRANQUE:",page.locator('#main').inner_text()[:2500],flush=True)
        raise
    if page.locator('#privacyAccept').count(): page.locator('#privacyAccept').click()
def state(page):
    return page.evaluate("""() => new Promise((resolve,reject)=>{
      const req=indexedDB.open('gymlog-v2-production',1);req.onerror=()=>reject(req.error);req.onsuccess=()=>{
       const db=req.result;const tx=db.transaction('records','readonly');const read=tx.objectStore('records').get('current');tx.oncomplete=()=>{db.close();resolve(JSON.parse(read.result.raw))};tx.onabort=()=>reject(tx.error)
      }
    })""")
def settled(page):
    page.wait_for_function("!document.body.inert")
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True)
    ctx=browser.new_context(viewport={"width":390,"height":844},service_workers="block",accept_downloads=True)
    ctx.add_init_script("if(localStorage.getItem('gymlog_db')===null)localStorage.setItem('gymlog_db',"+json.dumps(json.dumps(FIXTURE))+");")
    page=ctx.new_page();errors=[];page.on("pageerror",lambda e: errors.append(str(e)));page.on("dialog",lambda d:d.accept())
    page.goto(BASE);ready(page)
    assert state(page)["sessions"][0]["exercises"][0]["sets"][0]["weight"]==60
    assert json.loads(page.evaluate("localStorage.getItem('gymlog_db')"))["sessions"][0]["id"]=="test-s"
    expect(page.locator('#nav button')).to_have_count(5)
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
    for destination in ["routines","library","progress","more","home"]:
        page.locator('#nav [data-page="'+destination+'"]').click()
        expect(page.locator('#nav [data-page="'+destination+'"]')).to_have_attribute("aria-current","page")
    page.locator('#nav [data-page="more"]').click();page.locator('[data-go="calculators"]').click()
    expect(page.locator('#main')).to_contain_text("Calculadoras")
    # Alfa 13: tres calculadoras heredadas, tres fórmulas y cambio de unidades.
    page.locator('#calcWeight').fill('80');page.locator('#calcHeight').fill('200');page.locator('#calcAge').fill('40')
    page.locator('#calcActivity').select_option('1.55')
    expect(page.locator('.calc-number')).to_have_text('2875 kcal/día')
    page.locator('[data-calc-type="tmb"]').click()
    expect(page.locator('.calc-number')).to_have_text('1855 kcal/día')
    page.locator('#calcFormula').select_option('harris')
    expect(page.locator('.calc-number')).to_have_text('1893 kcal/día')
    page.locator('#calcFormula').select_option('katch');page.locator('#calcFat').fill('20')
    expect(page.locator('.calc-number')).to_have_text('1752 kcal/día')
    page.locator('[data-calc-type="imc"]').click()
    expect(page.locator('.calc-number')).to_have_text('20,0')
    page.locator('#calcAge').fill('15')
    expect(page.locator('#calcResult')).to_contain_text('percentiles')
    page.locator('#calcAge').fill('40');page.locator('#calcUnit').select_option('imperial')
    expect(page.locator('.calc-number')).to_have_text('20,0')

    page.locator('#nav [data-page="more"]').click();page.locator('[data-go="settings"]').click()
    page.locator('#themeSelect').select_option("dark");page.locator('[data-action="save-settings"]').click();settled(page)
    expect(page.locator('html')).to_have_attribute("data-theme","dark")
    page.reload();ready(page);expect(page.locator('html')).to_have_attribute("data-theme","dark")
    page.locator('#nav [data-page="more"]').click();page.locator('[data-go="history"]').click()
    page.locator('[data-action="delete-session"][data-id="test-s"]').click();settled(page)
    assert not state(page)["sessions"]
    page.locator('#nav [data-page="more"]').click();page.locator('[data-go="settings"]').click()
    page.locator('[data-action="trash-restore"][data-id="test-s"]').click();settled(page)
    assert state(page)["sessions"][0]["id"]=="test-s"
    page.locator('#nav [data-page="more"]').click();page.locator('[data-go="timer"]').click()
    page.evaluate("""()=>{window.__soundStarts=0;const proto=window.AudioScheduledSourceNode?.prototype;if(proto){const start=proto.start;proto.start=function(...args){window.__soundStarts++;return start.apply(this,args)}}}""")
    page.locator('[data-action="test-rest-sound"]').click()
    page.wait_for_function("window.__soundStarts>=2")
    page.locator('[data-action="timer-toggle"]').click();settled(page)
    assert state(page)["restTimer"]["running"] is True
    page.reload();ready(page)
    assert state(page)["restTimer"]["running"] is True
    expect(page.locator('#floatingTimer')).to_be_visible()
    old_end=state(page)['restTimer']['end']
    page.locator('#floatingTimerAdd').click();settled(page)
    assert abs(state(page)['restTimer']['end']-old_end-15000)<1000
    page.locator('#floatingTimerToggle').click();settled(page)
    assert state(page)['restTimer']['running'] is False
    page.locator('#floatingTimerClose').click()
    expect(page.locator('#floatingTimer')).to_be_hidden()
    page.locator('#nav [data-page="library"]').click()
    page.wait_for_selector('.tamadu-body [data-muscle="4"]',timeout=20000)
    figures=page.locator('.tamadu-figure svg')
    assert figures.count()==2
    front,back=figures.nth(0).bounding_box(),figures.nth(1).bounding_box()
    assert front['height']<=161 and back['height']<=161
    assert abs(front['y']-back['y'])<5 and back['x']>front['x']
    page.locator('.tamadu-body [data-muscle="4"] polygon').first.click()
    expect(page.locator('#libMuscle')).to_have_value('4')
    page.locator('[data-action="lib-reset"]').first.click()
    filters=page.locator('.gl-library-controls .gl-compact-menu').first
    if not filters.evaluate('el => el.open'): filters.locator(':scope > summary').click()
    menu=page.locator('#libEquipmentMenu')
    if not menu.evaluate('el => el.open'): menu.locator('summary').click()
    expect(page.locator('#libEquipmentMenu')).to_have_attribute('open','')
    page.locator('[data-lib-equipment="Barra"]').click()
    assert page.locator('.gl-library-card').count()>0
    page.locator('[data-action="lib-reset"]').first.click()
    source=json.loads(Path('data/tamadu/exercises.json').read_text(encoding='utf-8'))['exercises']
    expected_ids={'tamadu-'+str(x['id']) for x in source}
    actual_ids={x['id'] for x in state(page)['library']}
    assert expected_ids <= actual_ids, sorted(expected_ids-actual_ids)
    assert 'test-ex' in actual_ids
    assert state(page)['sessions'][0]['exercises'][0]['exerciseId']=='test-ex'
    page.locator('[data-action="lib-next"]').first.click()
    expect(page.locator('.gl-library-pager').first).to_contain_text('2 /')
    page.locator('#libSearch').fill('zzzz-no-existe')
    page.locator('[data-action="lib-reset"]').first.click()
    page.locator('#libSearch').fill('Press de banca')
    page.locator('[data-exercise-id="tamadu-73"]').first.click()
    expect(page.locator('#exerciseDetailBackdrop')).to_contain_text('Músculos principales')
    page.locator('#exerciseDetailClose').click()
    templates={r.get('sourceTemplateId',r['id']):r for r in state(page)['routines'] if r.get('isTemplate')}
    definitions=json.loads(Path('data/routines.json').read_text(encoding='utf-8'))
    assert len(templates)==len(definitions)==12
    def slots(r): return [(d['id'],[(e['id'],e['exerciseId'],e['sets'],e['reps'],e['rest']) for e in d['exercises']]) for d in r['days']]
    for r in definitions: assert slots(templates[r['id']])==slots(r), r['name']
    assert not errors,errors
    ctx.close()
    # Registro avanzado: migrar sesión activa, registrar dropset y conservar datos tras recargar.
    ctx=browser.new_context(service_workers="block",accept_downloads=True)
    advanced=json.loads(json.dumps(FIXTURE))
    advanced["activeSession"]={"id":"advanced","routineId":"test-r","routineNameSnapshot":"Prueba avanzada","dayId":"d1","dayNameSnapshot":"Día de prueba","status":"active","startedAt":"2026-10-15T17:00:00.000Z","exercises":[{"id":"adv-a","exerciseId":"excel-1","name":"Press","exerciseNameSnapshot":"Press","sets":[{"id":"as1","weight":60,"reps":10,"completed":False}],"rest":120,"metric":"reps"},{"id":"adv-b","exerciseId":"excel-54","name":"Curl","exerciseNameSnapshot":"Curl","sets":[{"id":"bs1","weight":20,"reps":12,"completed":False}],"rest":120,"metric":"reps"}]}
    ctx.add_init_script("if(localStorage.getItem('gymlog_db')===null)localStorage.setItem('gymlog_db',"+json.dumps(json.dumps(advanced))+");")
    p2=ctx.new_page();p2.on("dialog",lambda d:d.accept());p2.goto(BASE);ready(p2);p2.locator('#quickResume').click()
    open_disclosures(p2, p2.locator('[data-action="group-superset"][data-ex="adv-a"]').first)
    p2.locator('[data-action="group-superset"][data-ex="adv-a"]').first.click();settled(p2)
    assert state(p2)['activeSession']['exercises'][0]['supersetId']==state(p2)['activeSession']['exercises'][1]['supersetId']
    open_disclosures(p2, p2.locator('[data-action="edit-set-tech"][data-ex="adv-a"]'))
    p2.locator('[data-action="edit-set-tech"][data-ex="adv-a"]').click()
    p2.locator('#setTechType').select_option('drop');p2.locator('#setTechRir').fill('1');p2.locator('#setTechRpe').fill('9')
    p2.locator('.drop-weight').fill('40');p2.locator('.drop-reps').fill('8');p2.locator('#setTechSave').click();settled(p2)
    assert state(p2)['activeSession']['exercises'][0]['sets'][0]['drops']==[{'weight':40,'reps':8}]
    p2.locator('[data-action="toggle-set"][data-ex="adv-a"]').click();settled(p2)
    assert not state(p2)['restTimer']['running']
    p2.locator('[data-action="toggle-set"][data-ex="adv-b"]').click();settled(p2)
    assert state(p2)['restTimer']['running']
    p2.reload();ready(p2);p2.locator('#quickResume').click()
    assert state(p2)['activeSession']['exercises'][0]['sets'][0]['rir']==1
    assert state(p2)['activeSession']['exercises'][0]['sets'][0]['completed']
    p2.locator('[data-action="finish-session"]').click();settled(p2)
    saved=[s for s in state(p2)['sessions'] if s['id']=='advanced'][0]
    assert saved['exercises'][0]['sets'][0]['drops'][0]['weight']==40
    assert any(s['id']=='test-s' for s in state(p2)['sessions'])
    ctx.close()
    # Alfa 7: técnicas adicionales, cardio, movilidad y mapa en navegador.
    ctx=browser.new_context(service_workers="block")
    fresh=json.loads(json.dumps(FIXTURE))
    fresh["activeSession"]={"id":"alfa7","routineId":"test-r","routineNameSnapshot":"Alfa 7","dayId":"d1","dayNameSnapshot":"Día de prueba","status":"active","startedAt":"2026-10-15T17:00:00.000Z","exercises":[]}
    for i,exercise in enumerate(["tamadu-75","excel-54","excel-75","excel-69","gl-cardio-001","gl-mob-001"]):
        fresh["activeSession"]["exercises"].append({"id":"a7-"+str(i),"exerciseId":exercise,"name":exercise,"exerciseNameSnapshot":exercise,"sets":[{"id":"s-"+str(i),"weight":60 if i<4 else "","reps":35 if i<4 else "","duration":600 if i>=4 else "","distance":2 if i==4 else "","completed":False}],"targetRir":2,"targetRpe":8,"rest":120,"metric":"cardio" if i==4 else "duration" if i==5 else "reps"})
    ctx.add_init_script("if(localStorage.getItem('gymlog_db')===null)localStorage.setItem('gymlog_db',"+json.dumps(json.dumps(fresh))+");")
    p7=ctx.new_page();p7.on("dialog",lambda d:d.accept());p7.goto(BASE);ready(p7);p7.locator('#quickResume').click()
    expect(p7.locator('[data-session-exercise="a7-0"]')).to_contain_text('RIR objetivo 2')
    open_disclosures(p7, p7.locator('[data-action="group-superset"][data-ex="a7-0"][data-count="4"]'))
    p7.locator('[data-action="group-superset"][data-ex="a7-0"][data-count="4"]').click();settled(p7)
    assert len(set(e['supersetId'] for e in state(p7)['activeSession']['exercises'][:4]))==1
    p7.locator('[data-action="toggle-set"][data-ex="a7-1"]').click();settled(p7)
    assert not state(p7)['activeSession']['exercises'][1]['sets'][0]['completed']
    for i,typ in enumerate(['restpause','cluster','negative','unilateral']):
        ex="a7-"+str(i)
        open_disclosures(p7, p7.locator('[data-action="edit-set-tech"][data-ex="'+ex+'"]'))
        p7.locator('[data-action="edit-set-tech"][data-ex="'+ex+'"]').click()
        p7.locator('#setTechType').select_option(typ)
        if i<2: p7.locator('#techBlocks').fill('3:20,2:20')
        elif i==2: p7.locator('#techEccentric').fill('5')
        else: p7.locator('#techSide').select_option('left')
        p7.locator('#setTechSave').click();settled(p7)
        assert state(p7)['activeSession']['exercises'][i]['sets'][0]['type']==typ
        if i<2:
            p7.locator('[data-action="block-rest"][data-ex="'+ex+'"]').first.click();settled(p7)
            assert state(p7)['restTimer']['running'] and 0<state(p7)['restTimer']['remaining']<=20
        p7.locator('[data-action="toggle-set"][data-ex="'+ex+'"]').click();settled(p7)
    assert state(p7)['restTimer']['running']
    expect(p7.locator('[data-session-exercise="a7-4"]')).to_contain_text('Distancia (km)')
    p7.locator('[data-ex="a7-4"][data-set-field="incline"]').fill('5.5')
    p7.locator('[data-ex="a7-4"][data-set-field="incline"]').press('Tab');settled(p7)
    assert state(p7)['activeSession']['exercises'][4]['sets'][0]['incline']==5.5
    p7.locator('[data-action="toggle-set"][data-ex="a7-4"]').click();settled(p7)
    p7.locator('[data-action="toggle-set"][data-ex="a7-5"]').click();settled(p7)
    p7.locator('[data-action="finish-session"]').click();settled(p7)
    saved=[s for s in state(p7)['sessions'] if s['id']=='alfa7'][0]
    assert saved['exercises'][4]['sets'][0]['distance']==2 and saved['exercises'][5]['sets'][0]['duration']==600
    p7.locator('#nav [data-page="progress"]').click()
    p7.locator('[data-prog-tab="strength"]').first.click()
    p7.locator('[data-go="progress-detail"]').click()
    p7.locator('[data-progress-ex="tamadu-75|"]').click()
    expect(p7.locator('#progressChart')).to_contain_text('35')
    assert p7.locator('#progressChart svg circle').evaluate_all("(nodes)=>nodes.every(n=>Number(n.getAttribute('cy'))>=18 && Number(n.getAttribute('cy'))<=218)")
    p7.locator('#nav [data-page="progress"]').click()
    p7.locator('[data-prog-tab="muscles"]').first.click()
    p7.locator('[data-go="muscle"]').click()
    expect(p7.locator('#main')).to_contain_text('Mapa muscular')
    p7.locator('#muscleZone').select_option('pecho')
    expect(p7.locator('#main')).to_contain_text('Directas: 1')
    p7.locator('[data-muscle-zone="triceps"]').first.click()
    expect(p7.locator('#muscleZone')).to_have_value('triceps')
    p7.locator('#muscleDays').select_option('30')
    expect(p7.locator('#muscleDays')).to_have_value('30')
    ctx.close()
    # Alfa 8: estadísticas, récords, agenda y resumen descargable.
    ctx=browser.new_context(service_workers="block",accept_downloads=True)
    data8=json.loads(json.dumps(FIXTURE))
    data8["sessions"][0]["weightUnit"]="kg"
    data8["sessions"][0]["completedAt"]="2026-11-28T12:00:00.000Z"
    data8["sessions"][0]["exercises"][0]["sets"][0]["weight"]=60
    ctx.add_init_script("if(localStorage.getItem('gymlog_db')===null)localStorage.setItem('gymlog_db',"+json.dumps(json.dumps(data8))+");")
    p8=ctx.new_page();p8.on("dialog",lambda d:d.accept());p8.goto(BASE);ready(p8)
    p8.locator('#nav [data-page="progress"]').click()
    p8.locator('[data-go="stats"]').click()
    p8.locator('#statsDays').select_option('365')
    expect(p8.locator('#main')).to_contain_text('Comparación con el periodo anterior')
    for metric in ['volumeKg','volumeLb','sessions','assistedSets','cardioSeconds','mobilitySeconds','work']:
        p8.locator('#statsMetric').select_option(metric)
        assert p8.locator('#main svg').count()==1
    expect(p8.locator('#main')).to_contain_text('720 kg × rep')
    p8.locator('#nav [data-page="progress"]').click()
    p8.locator('[data-prog-tab="records"]').first.click()
    p8.locator('[data-go="records"]').click()
    expect(p8.locator('#main')).to_contain_text('Mayor carga: 60 × 12')
    p8.locator('[data-action="view-session"][data-id="test-s"]').click()
    expect(p8.locator('.gl-report')).to_contain_text('720 kg')
    p8.evaluate("Object.defineProperty(navigator,'share',{value:undefined,configurable:true})")
    with p8.expect_download() as downloaded:
        p8.locator('[data-action="share-session"]').click()
    assert '720 kg' in Path(downloaded.value.path()).read_text()
    p8.locator('#nav [data-page="home"]').click()
    p8.locator('[data-go="planner"]').click()
    p8.locator('#planRoutine').select_option('test-r')
    p8.locator('#planDate').fill('2026-12-01')
    p8.locator('#planDay').select_option('d1')
    p8.locator('[data-action="add-plan"]').click();settled(p8)
    assert state(p8)['plans'][0]['date']=='2026-12-01'
    p8.reload();ready(p8)
    p8.locator('[data-go="planner"]').click()
    expect(p8.locator('#main')).to_contain_text('2026-12-01')
    p8.locator('[data-action="delete-plan"]').click();settled(p8)
    assert not state(p8)['plans']
    assert state(p8)['sessions'][0]['id']=='test-s'
    ctx.close()
    # Alfa 9: generador, calculadoras, calendario y PNG local.
    ctx=browser.new_context(service_workers="block",accept_downloads=True)
    data9=json.loads(json.dumps(FIXTURE))
    data9["sessions"][0]["weightUnit"]="kg"
    ctx.add_init_script("if(localStorage.getItem('gymlog_db')===null)localStorage.setItem('gymlog_db',"+json.dumps(json.dumps(data9))+");")
    p9=ctx.new_page();p9.on("dialog",lambda d:d.accept());p9.goto(BASE);ready(p9)
    assert len([r for r in state(p9)['routines'] if r.get('isTemplate')])==12
    p9.locator('#nav [data-page="routines"]').click()
    p9.locator('[data-go="generator"]').click()
    p9.locator('#genDays').select_option('4')
    p9.locator('#progWeight').fill('60');p9.locator('#progReps').fill('12');p9.locator('#progRir').fill('2')
    p9.locator('[data-action="suggest-progression"]').click()
    expect(p9.locator('#progResult')).to_contain_text('62.5')
    p9.locator('#progMin').fill('5');p9.locator('#progMax').fill('8');p9.locator('#progReps').fill('8')
    p9.locator('[data-action="suggest-progression"]').click()
    expect(p9.locator('#progResult')).to_contain_text('62.5')
    p9.locator('#genMinutes').fill('30')
    p9.locator('#genExclude').select_option('tamadu-73')
    p9.locator('[data-action="generate-routine"]').click();settled(p9)
    assert all(x['exerciseId']!='tamadu-73' for d in next(r for r in state(p9)['routines'] if r['name']=='Rutina generada')['days'] for x in d['exercises'])
    assert len(next(r for r in state(p9)['routines'] if r['name']=='Rutina generada')['days'])==4
    p9.locator('#nav [data-page="more"]').click()
    p9.locator('[data-go="calculators"]').click()
    p9.locator('[data-go="sport-calcs"]').click()
    assert p9.locator('[data-action="sport-calc"]').count()==17
    p9.locator('[data-action="sport-calc"][data-id="1rm"]').click()
    expect(p9.locator('#sc-result-1rm')).to_contain_text('76 kg')
    p9.locator('#nav [data-page="home"]').click()
    p9.locator('[data-go="planner"]').click()
    p9.locator('[data-action="plan-month"][data-offset="1"]').click()
    assert p9.locator('[data-action="plan-pick"]').count()==42
    p9.locator('[data-action="plan-pick"]').nth(15).click()
    assert p9.locator('#planDate').input_value()==p9.locator('[data-action="plan-pick"]').nth(15).get_attribute('data-date')
    p9.locator('#nav [data-page="progress"]').click()
    p9.locator('[data-prog-tab="records"]').first.click()
    p9.locator('[data-go="records"]').click()
    p9.locator('[data-action="view-session"][data-id="test-s"]').click()
    with p9.expect_download() as downloaded:
        p9.locator('[data-action="share-image"]').click()
    assert Path(downloaded.value.path()).read_bytes()[:8]==bytes.fromhex('89504e470d0a1a0a')
    ctx.close()
    # Alfa 10: datos personales, imagen comprimida local y racha.
    ctx=browser.new_context(service_workers="block",accept_downloads=True)
    goal_fixture=json.loads(json.dumps(FIXTURE))
    goal_fixture['sessions'][0]['weightUnit']='kg'
    ctx.add_init_script("if(localStorage.getItem('gymlog_db')===null)localStorage.setItem('gymlog_db',"+json.dumps(json.dumps(goal_fixture))+");")
    p10=ctx.new_page();accept10=lambda d:d.accept();p10.on("dialog",accept10);p10.goto(BASE);ready(p10)
    p10.locator('#nav [data-page="more"]').click();p10.locator('[data-go="body"]').click()
    p10.locator('#body-weight').fill('82');p10.locator('#body-waist').fill('90')
    p10.locator('[data-action="body-add"]').click();settled(p10)
    assert state(p10)['measurements'][0]['values']=={'weight':82,'waist':90}
    image=p10.evaluate("()=>{const c=document.createElement('canvas');c.width=64;c.height=64;return c.toDataURL('image/png').split(',')[1]}")
    import base64
    p10.locator('#photoFile').set_input_files({'name':'test.png','mimeType':'image/png','buffer':base64.b64decode(image)})
    p10.locator('[data-action="photo-add"]').click()
    expect(p10.locator('[data-action="photo-delete"]')).to_be_visible();settled(p10)
    assert state(p10)['photos'][0]['data'].startswith('data:image/jpeg;base64,')
    p10.reload();ready(p10);p10.locator('#nav [data-page="more"]').click();p10.locator('[data-go="body"]').click()
    assert len(state(p10)['photos'])==1 and len(state(p10)['measurements'])==1
    expect(p10.locator('#bodyMetric')).to_be_visible()
    p10.locator('#bodyMetric').select_option('waist')
    expect(p10.locator('#main')).to_contain_text('90 (Cintura (cm))')
    p10.locator('#photoFile').set_input_files({'name':'test2.png','mimeType':'image/png','buffer':base64.b64decode(image)})
    p10.locator('#photoView').select_option('side')
    p10.locator('[data-action="photo-add"]').click()
    expect(p10.locator('[data-action="photo-delete"]')).to_have_count(2)
    p10.locator('#photoA').select_option(state(p10)['photos'][0]['id'])
    p10.locator('#photoB').select_option(state(p10)['photos'][1]['id'])
    assert p10.locator('#photoA').input_value()!=p10.locator('#photoB').input_value()
    p10.locator('#nav [data-page="more"]').click();p10.locator('[data-go="settings"]').click()
    with p10.expect_download() as downloaded:
        p10.locator('[data-action="backup"]').click()
    backup=Path(downloaded.value.path()).read_bytes()
    p10.locator('#nav [data-page="more"]').click();p10.locator('[data-go="body"]').click()
    p10.locator('[data-action="photo-delete"]').first.click();settled(p10)
    assert len(state(p10)['photos'])==1
    p10.locator('#nav [data-page="more"]').click();p10.locator('[data-go="settings"]').click()
    p10.locator('#restoreFile').set_input_files({'name':'backup.json','mimeType':'application/json','buffer':backup})
    expect(p10.locator('#main')).to_contain_text('Tu entrenamiento')
    assert len(state(p10)['photos'])==2 and len(state(p10)['measurements'])==1
    p10.locator('#nav [data-page="more"]').click();p10.locator('[data-go="body"]').click()
    measure_id=state(p10)['measurements'][0]['id']
    p10.locator('[data-action="body-edit"]').click()
    assert p10.locator('#body-weight').input_value()=='82'
    p10.locator('#body-weight').fill('80');p10.locator('#body-fat').fill('20');p10.locator('#body-shoulders').fill('110')
    p10.locator('[data-action="body-add"]').click();settled(p10)
    assert len(state(p10)['measurements'])==1 and state(p10)['measurements'][0]['id']==measure_id
    assert state(p10)['measurements'][0]['values']['weight']==80
    expect(p10.locator('#main')).to_contain_text('Masa libre de grasa estimada: 64 kg')
    p10.locator('#bodyMetric').select_option('fat')
    expect(p10.locator('#main')).to_contain_text('20 (Grasa corporal registrada (%))')
    p10.locator('#bodyMetric').select_option('lean')
    expect(p10.locator('#main')).to_contain_text('64 (Masa libre de grasa estimada (kg))')
    p10.locator('#bodyWeightGoal').fill('78')
    p10.locator('[data-action="body-goal-save"]').click();settled(p10)
    assert state(p10)['settings']['bodyWeightGoal']==78
    expect(p10.locator('#main')).to_contain_text('Diferencia respecto al objetivo: 2 kg')
    # Copia cifrada: lectura real, contraseña errónea y recuperación de foto.
    p10.locator('#nav [data-page="more"]').click();p10.locator('[data-go="settings"]').click()
    def password_dialog(dialog):
        if dialog.type=='prompt': dialog.accept('clave de prueba larga 2026')
        else: dialog.accept()
    p10.remove_listener("dialog",accept10)
    p10.on("dialog",password_dialog)
    with p10.expect_download() as downloaded:
        p10.locator('[data-action="backup-private"]').click()
    encrypted=Path(downloaded.value.path()).read_bytes()
    obj=json.loads(encrypted)
    assert obj['format']=='gymlog-encrypted' and 'photos' not in obj and 'data:image' not in encrypted.decode()
    with p10.expect_download() as downloaded:
        p10.locator('[data-action="backup-no-photos"]').click()
    plain=json.loads(Path(downloaded.value.path()).read_bytes())
    assert 'photos' not in plain and len(plain['measurements'])==1 and len(plain['sessions'])==1
    p10.locator('#nav [data-page="more"]').click();p10.locator('[data-go="body"]').click()
    p10.locator('[data-action="photo-delete"]').first.click();settled(p10)
    assert len(state(p10)['photos'])==1
    p10.locator('#nav [data-page="more"]').click();p10.locator('[data-go="settings"]').click()
    p10.locator('#restoreFile').set_input_files({'name':'cifrado.gymlog','mimeType':'application/json','buffer':encrypted})
    expect(p10.locator('#main')).to_contain_text('Tu entrenamiento')
    assert len(state(p10)['photos'])==2 and len(state(p10)['sessions'])==1
    p10.locator('#nav [data-page="more"]').click();p10.locator('[data-go="settings"]').click()
    p10.locator('[data-action="redact-internal-photos"]').click()
    p10.wait_for_function("""async()=>{const db=await new Promise(r=>{const q=indexedDB.open('gymlog-v2-production',1);q.onsuccess=()=>r(q.result)});const rows=await Promise.all(Array.from({length:5},(_,i)=>new Promise(r=>{const q=db.transaction('records').objectStore('records').get('backup-'+i);q.onsuccess=()=>r(q.result)})));db.close();return rows.filter(Boolean).length>0&&rows.filter(Boolean).every(x=>!(JSON.parse(x.raw).photos||[]).length)}""")
    assert len(state(p10)['photos'])==2 and len(state(p10)['sessions'])==1
    p10.locator('#nav [data-page="more"]').click();p10.locator('[data-go="exchange"]').click()
    for scope,word in [('routines','Rutina'),('statistics','Series de fuerza'),('measurements','Masa libre de grasa'),('records','Ejercicio')]:
        p10.locator('#exportScope').select_option(scope)
        for action in ['export-csv','export-xlsx','export-pdf']:
            with p10.expect_download() as downloaded:
                p10.locator('[data-action="'+action+'"]').click()
            content=Path(downloaded.value.path()).read_bytes()
            if action=='export-csv': assert word in content.decode('utf-8-sig')
            elif action=='export-xlsx':
                from openpyxl import load_workbook
                from io import BytesIO
                wb=load_workbook(BytesIO(content),read_only=True)
                assert word in str(list(wb.active.values));wb.close()
            else:
                from pypdf import PdfReader
                from io import BytesIO
                assert word in ''.join(x.extract_text() for x in PdfReader(BytesIO(content)).pages)



    p10.locator('#nav [data-page="more"]').click();p10.locator('[data-go="goals"]').click();p10.locator('#weeklyGoal').fill('4')
    p10.locator('[data-action="goal-save"]').click();settled(p10)
    p10.locator('#goalExercise').select_option(index=1)
    p10.locator('#goalLoad').fill('50')
    p10.locator('[data-action="performance-goal-save"]').click();settled(p10)
    expect(p10.locator('#main')).to_contain_text('Objetivo alcanzado')
    assert state(p10)['settings']['performanceGoal']['weight']==50
    p10.reload();ready(p10)
    p10.locator('#nav [data-page="more"]').click();p10.locator('[data-go="goals"]').click()
    expect(p10.locator('#main')).to_contain_text('Objetivo alcanzado')
    assert state(p10)['settings']['weeklyGoal']==4
    p10.locator('#nav [data-page="more"]').click();p10.locator('[data-go="academy"]').click()
    assert p10.locator('#main details').count()==10
    p10.locator('#nav [data-page="home"]').click();p10.locator('[data-go="planner"]').click()
    p10.locator('#planDate').fill('2026-12-03');p10.locator('[data-action="add-rest"]').click();settled(p10)
    assert state(p10)['plans'][0]['kind']=='rest'
    p10.locator('#planDate').fill('2026-12-04');p10.locator('[data-action="move-plan"]').click();settled(p10)
    p10.locator('#planRoutine').select_option('test-r')
    p10.locator('#planDate').fill('2026-12-05');p10.locator('[data-action="add-plan"]').click();settled(p10)
    plan=next(x for x in state(p10)['plans'] if x['date']=='2026-12-05')
    p10.locator('#planDate').fill('2026-12-06')
    p10.locator('[data-action="edit-plan"][data-id="'+plan['id']+'"]').click();settled(p10)
    assert next(x for x in state(p10)['plans'] if x['id']==plan['id'])['date']=='2026-12-06'
    p10.locator('[data-action="delete-plan"][data-id="'+plan['id']+'"]').click();settled(p10)
    assert state(p10)['plans'][0]['date']=='2026-12-04'
    assert state(p10)['sessions'][0]['id']=='test-s'
    ctx.close()
    # Alfa 11: exportaciones reales, importación idempotente y Coach entre contextos.
    import zipfile, xml.etree.ElementTree as ET
    ctx=browser.new_context(service_workers="block",accept_downloads=True)
    fx=json.loads(json.dumps(FIXTURE))
    fx["routines"][0]["days"][0]["exercises"]=[{"id":"test-ex-slot","exerciseId":"test-ex","name":"Press de prueba","sets":1,"reps":"8–12","metric":"reps","rest":120}]
    ctx.add_init_script("if(localStorage.getItem('gymlog_db')===null)localStorage.setItem('gymlog_db',"+json.dumps(json.dumps(fx))+");localStorage.setItem('gymlog_pro_active','1');")
    trainer=ctx.new_page();trainer.on("dialog",lambda d:d.accept());trainer.goto(BASE);ready(trainer)
    trainer.locator('#nav [data-page="more"]').click();trainer.locator('[data-go="exchange"]').click()
    for action,suffix in [('export-csv','.csv'),('export-xlsx','.xlsx'),('export-pdf','.pdf')]:
        with trainer.expect_download() as downloaded:
            trainer.locator('[data-action="'+action+'"]').click()
        f=downloaded.value.path()
        assert downloaded.value.suggested_filename.endswith(suffix)
        if suffix=='.csv': assert 'Press de prueba' in Path(f).read_text(encoding='utf-8-sig')
        elif suffix=='.xlsx':
            with zipfile.ZipFile(f) as z:
                assert z.testzip() is None
                sheet=ET.fromstring(z.read('xl/worksheets/sheet1.xml'))
                assert 'Press de prueba' in ''.join(sheet.itertext())
        else:
            from pypdf import PdfReader
            pdf=PdfReader(f)
            assert 'GYM LOG' in ''.join(p.extract_text() for p in pdf.pages)
        if suffix=='.xlsx':
            from openpyxl import load_workbook
            from io import BytesIO
            wb=load_workbook(BytesIO(Path(f).read_bytes()),read_only=True)
            assert any('Press de prueba' in row for row in wb.active.values)
            wb.close()
    csv='title,start_time,end_time,exercise_title,set_index,set_type,weight_kg,reps,distance_km,duration_seconds,rpe\nImportado,"5 Jan 2026, 17:00","5 Jan 2026, 18:00",Press,0,normal,60,10,,,8'
    for i in range(2):
        trainer.locator('#externalCsv').set_input_files({'name':'hevy.csv','mimeType':'text/csv','buffer':csv.encode()})
        trainer.locator('[data-action="import-csv"]').click()
        trainer.wait_for_function("() => !document.body.inert")
        expect(trainer.locator('#externalCsv')).to_be_visible()
        trainer.wait_for_timeout(250)
        assert len(state(trainer)['sessions'])==2
    trainer.locator('#nav [data-page="more"]').click();trainer.locator('[data-go="settings"]').click()
    trainer.locator('#proPassword').fill(json.loads(Path('config/pro-config.json').read_text())['password'])
    trainer.locator('[data-action="pro-apply"]').click()
    trainer.locator('#nav [data-page="more"]').click();trainer.locator('[data-go="coach"]').click()
    trainer.locator('#nav [data-page="routines"]').click()
    open_disclosures(trainer, trainer.locator('[data-action="routine-edit"][data-id="test-r"]'))
    trainer.locator('[data-action="routine-edit"][data-id="test-r"]').click()
    trainer.locator('[data-edit-ex]').first.click()
    trainer.locator('#routineExRir').fill('0');trainer.locator('#routineExRpe').fill('10')
    trainer.locator('#routineExSave').click();trainer.locator('#saveRoutine').click();settled(trainer)
    routine=next(x for x in state(trainer)['routines'] if x['id']=='test-r')
    assert routine['days'][0]['exercises'][0]['targetRir']==0 and routine['days'][0]['exercises'][0]['targetRpe']==10
    trainer.locator('#nav [data-page="more"]').click();trainer.locator('[data-go="coach"]').click()
    trainer.locator('#coachAlias').fill('Atleta A');trainer.locator('[data-action="coach-add-athlete"]').click();settled(trainer)
    trainer.locator('#coachSourceRoutine').select_option('test-r')
    trainer.evaluate("Object.defineProperty(navigator,'canShare',{value:()=>false,configurable:true})")
    with trainer.expect_download() as assigned:
        trainer.locator('[data-action="coach-assign"]').click()
    plan=json.loads(Path(assigned.value.path()).read_text())
    assert plan['format']=='gymroutine' and 'photos' not in plan
    athlete_ctx=browser.new_context(service_workers="block",accept_downloads=True)
    athlete_ctx.add_init_script("localStorage.setItem('gymlog_privacy_hide','1')")
    athlete=athlete_ctx.new_page();athlete.on("dialog",lambda d:d.accept());athlete.goto(BASE);ready(athlete)
    athlete.locator('#nav [data-page="more"]').click();athlete.locator('[data-go="coach"]').click()
    assert athlete.locator('#coachAlias').count()==0
    athlete.locator('#coachRoutineFile').set_input_files({'name':'plan.gymroutine','mimeType':'application/json','buffer':json.dumps(plan).encode()})
    athlete.locator('[data-action="coach-import-routine"]').click()
    expect(athlete.locator('#coachReceived option')).to_have_count(1)
    r=next(r for r in state(athlete)['routines'] if r.get('coachAssignment'))
    assert r['coachAssignment']['id']==plan['assignmentId']
    # Entrenamiento real del deportista sin PRO, exportación desde su propio historial.
    athlete.locator('#nav [data-page="routines"]').click()
    athlete.locator('[data-action="choose-start"][data-id="'+r['id']+'"]').click()
    athlete.locator('[data-action="start-day"][data-routine="'+r['id']+'"]').click()
    athlete.locator('#adClose').click()
    expect(athlete.locator('[data-action="finish-session"]')).to_be_visible()
    expect(athlete.locator('#main')).to_contain_text('RIR objetivo 0')
    expect(athlete.locator('#main')).to_contain_text('RPE objetivo 10')
    athlete.locator('[data-action="toggle-set"]').click();settled(athlete)
    assert not state(athlete)['activeSession']['exercises'][0]['sets'][0]['completed']
    athlete.locator('[data-set-field="weight"]').fill('60');athlete.locator('[data-set-field="weight"]').press('Tab');settled(athlete)
    athlete.locator('[data-set-field="reps"]').fill('10');athlete.locator('[data-set-field="reps"]').press('Tab');settled(athlete)
    open_disclosures(athlete, athlete.locator('[data-action="edit-set-tech"]'))
    athlete.locator('[data-action="edit-set-tech"]').click()
    athlete.locator('#setTechRir').fill('2');athlete.locator('#setTechRpe').fill('8');athlete.locator('#setTechSave').click();settled(athlete)
    athlete.locator('[data-action="toggle-set"]').click();settled(athlete)
    athlete.locator('[data-action="finish-session"]').click();settled(athlete)
    if athlete.locator('#backupReminderClose').count(): athlete.locator('#backupReminderClose').click()
    assert state(athlete)['sessions'][0]['coachAssignmentId']==plan['assignmentId']
    athlete.locator('#nav [data-page="more"]').click();athlete.locator('[data-go="coach"]').click()
    athlete.evaluate("Object.defineProperty(navigator,'canShare',{value:()=>false,configurable:true})")
    with athlete.expect_download() as downloaded:
        athlete.locator('[data-action="coach-export-progress"]').click()
    progress=json.loads(Path(downloaded.value.path()).read_text())
    assert len(progress['sessions'])==1 and progress['sessions'][0]['exercises'][0]['sets'][0]['weight']==60
    assert 'photos' not in progress and 'measurements' not in progress
    assert progress['sessions'][0]['exercises'][0]['sets'][0]['rir']==2 and progress['sessions'][0]['exercises'][0]['sets'][0]['rpe']==8
    for i in range(2):
        trainer.locator('#coachProgressFile').set_input_files({'name':'progreso.gymprogress','mimeType':'application/json','buffer':json.dumps(progress).encode()})
        trainer.locator('[data-action="coach-import-progress"]').click()
        expect(trainer.locator('#main')).to_contain_text('1 sesiones recibidas')
        trainer.wait_for_timeout(250)
        assert len(state(trainer)['coachReports'])==1
    trainer.locator('#nav [data-page="more"]').click();trainer.locator('[data-go="exchange"]').click()
    trainer.locator('#exportScope').select_option('coach')
    for action in ['export-csv','export-xlsx','export-pdf']:
        with trainer.expect_download() as downloaded:
            trainer.locator('[data-action="'+action+'"]').click()
        content=Path(downloaded.value.path()).read_bytes()
        if action=='export-csv': assert 'Series de fuerza' in content.decode('utf-8-sig')
        elif action=='export-xlsx':
            wb=load_workbook(BytesIO(content),read_only=True);assert 'Series de fuerza' in str(list(wb.active.values));wb.close()
        else: assert 'Series de fuerza' in ''.join(x.extract_text() for x in PdfReader(BytesIO(content)).pages)
    assert len(state(trainer)['sessions'])==2
    trainer.locator('#nav [data-page="more"]').click();trainer.locator('[data-go="settings"]').click()
    trainer.locator('[data-action="pro-clear"]').click()
    trainer.locator('#nav [data-page="more"]').click();trainer.locator('[data-go="coach"]').click()
    assert trainer.locator('#coachAlias').count()==0
    assert len(state(trainer)['coachReports'])==1 and len(state(trainer)['athletes'])==1
    trainer.locator('#nav [data-page="more"]').click();trainer.locator('[data-go="settings"]').click()
    trainer.locator('#proPassword').fill(json.loads(Path('config/pro-config.json').read_text())['password'])
    trainer.locator('[data-action="pro-apply"]').click()
    trainer.locator('#nav [data-page="more"]').click();trainer.locator('[data-go="coach"]').click()
    expect(trainer.locator('#main')).to_contain_text('1 sesiones recibidas')
    athlete_ctx.close();ctx.close()
    # Arranque offline real desde la caché instalada.
    offline_ctx=browser.new_context(service_workers="allow")
    off=offline_ctx.new_page();off.goto(BASE);ready(off)
    off.evaluate("navigator.serviceWorker.ready")
    off.wait_for_function("navigator.serviceWorker.controller !== null",timeout=30000)
    manifest=off.evaluate("async()=>await (await fetch(document.querySelector('link[rel=manifest]').href)).json()")
    assert manifest["display"]=="standalone" and manifest["start_url"]=="./"
    for icon in manifest["icons"]:
        assert off.evaluate("async url=>{const img=new Image();img.src=url;await img.decode();return img.naturalWidth+'x'+img.naturalHeight}",icon["src"])==icon["sizes"]
    offline_ctx.set_offline(True)
    off.reload();ready(off)
    off.locator('#nav [data-page="more"]').click();off.locator('[data-go="academy"]').click()
    assert off.locator('#main details').count()==10
    off.locator('#nav [data-page="more"]').click();off.locator('[data-go="exchange"]').click()
    expect(off.locator('#main')).to_contain_text('Importar historial Hevy / Strong')
    offline_ctx.close()
    # Alfa 13: entrenamiento libre y retrospectivo sin añadir rutinas.
    ctx=browser.new_context(service_workers="block")
    ctx.add_init_script("if(localStorage.getItem('gymlog_db')===null)localStorage.setItem('gymlog_db',"+json.dumps(json.dumps(FIXTURE))+");")
    p13=ctx.new_page();p13.on("dialog",lambda d:d.accept());p13.goto(BASE);ready(p13)
    routines_before=len(state(p13)['routines'])
    p13.locator('[data-action="free-workout"]').click();settled(p13)
    assert state(p13)['activeSession']['routineId'] is None
    p13.reload();ready(p13)
    expect(p13.locator('#quickResume')).to_be_visible()
    p13.locator('[data-action="discard-session"]').click();settled(p13)
    p13.locator('[data-action="past-workout"]').click()
    p13.locator('#pastDate').fill('2026-11-20T15:00')
    p13.locator('[data-action="start-past"]').click();settled(p13)
    assert state(p13)['activeSession']['retrospectiveAt'].startswith('2026-11-20')
    assert state(p13)['activeSession']['startedAt'] is None
    p13.locator('[data-action="add-session-ex"]').click()
    p13.locator('#pickSearch').fill('Press de banca')
    p13.locator('[data-pick="tamadu-73"]').click();settled(p13)
    p13.locator('[data-set-field="weight"]').first.fill('50');p13.locator('[data-set-field="weight"]').first.press('Tab');settled(p13)
    p13.locator('[data-set-field="reps"]').first.fill('8');p13.locator('[data-set-field="reps"]').first.press('Tab');settled(p13)
    p13.locator('[data-action="toggle-set"]').first.click();settled(p13)
    p13.locator('[data-action="finish-session"]').click();settled(p13)
    saved=next(x for x in state(p13)['sessions'] if x.get('retrospectiveAt'))
    assert saved['completedAt']==saved['retrospectiveAt'] and saved['startedAt'] is None
    assert saved['exercises'][0]['sets'][0]['reps']==8 and saved['exercises'][0]['sets'][0]['completed']
    assert len(state(p13)['routines'])==routines_before and len(state(p13)['sessions'])==2
    if p13.locator('#backupReminderClose').count(): p13.locator('#backupReminderClose').click()
    p13.locator('[data-action="view-session"][data-id="'+saved['id']+'"]').click()
    p13.locator('[data-action="edit-history-set"]').first.click()
    p13.locator('#hist-reps').fill('99');p13.locator('#historyEditCancel').click()
    assert next(x for x in state(p13)['sessions'] if x['id']==saved['id'])==saved
    p13.locator('[data-action="edit-history-set"]').first.click()
    p13.locator('#hist-reps').fill('0');p13.locator('#historyEditSave').click()
    expect(p13.locator('#historyEditError')).not_to_be_empty()
    p13.locator('#hist-reps').fill('9');p13.locator('#hist-assistance').fill('12.5');p13.locator('#historyEditSave').click();settled(p13)
    # La copia anterior a la edición se lee realmente de IndexedDB.
    copies=p13.evaluate("""async()=>{const db=await new Promise(r=>{const q=indexedDB.open('gymlog-v2-production',1);q.onsuccess=()=>r(q.result)});const rows=await Promise.all(Array.from({length:5},(_,i)=>new Promise(r=>{const q=db.transaction('records').objectStore('records').get('backup-'+i);q.onsuccess=()=>r(q.result)})));db.close();return rows.filter(Boolean).map(x=>JSON.parse(x.raw))}""")
    assert any(saved in c['sessions'] for c in copies)
    p13.locator('[data-action="edit-history-meta"]').click()
    p13.locator('#histName').fill('Sesión corregida')
    p13.locator('#histDate').fill('2026-11-20T16:00')
    p13.locator('#histMetaSave').click();settled(p13)
    corrected=next(x for x in state(p13)['sessions'] if x['id']==saved['id'])
    assert corrected['routineNameSnapshot']=='Sesión corregida'
    assert corrected['completedAt']==corrected['retrospectiveAt']
    assert corrected['exercises'][0]['sets'][0]['reps']==9
    assert corrected['exercises'][0]['sets'][0]['assistance']==12.5
    with p13.expect_download() as individual:
        p13.locator('[data-action="session-pdf"]').click()
    from pypdf import PdfReader
    assert 'GYM LOG' in ''.join(x.extract_text() for x in PdfReader(individual.value.path()).pages)
    p13.reload();ready(p13)
    assert next(x for x in state(p13)['sessions'] if x['id']==saved['id'])['exercises'][0]['sets'][0]['reps']==9
    p13.locator('#nav [data-page="more"]').click();p13.locator('[data-go="settings"]').click()
    p13.locator('#restSound').uncheck();p13.locator('[data-action="save-settings"]').click();settled(p13)
    assert state(p13)['settings']['restSound'] is False
    # Restauración real de la copia anterior mediante el importador, sin perder las otras sesiones.
    original_copy=next(c for c in copies if saved in c['sessions'])
    original_copy['format']='gymlog-backup'
    ctx.close()
    recovery_ctx=browser.new_context(service_workers="block")
    recovery_ctx.add_init_script("if(localStorage.getItem('gymlog_db')===null)localStorage.setItem('gymlog_db',"+json.dumps(json.dumps(FIXTURE))+");")
    recovered=recovery_ctx.new_page();recovered.on("dialog",lambda d:d.accept());recovered.goto(BASE);ready(recovered)
    recovered.locator('#nav [data-page="more"]').click();recovered.locator('[data-go="settings"]').click()
    recovered.locator('#restoreFile').set_input_files({'name':'historica.json','mimeType':'application/json','buffer':json.dumps(original_copy).encode()})
    recovered.wait_for_function("""async id=>{const db=await new Promise(r=>{const q=indexedDB.open('gymlog-v2-production',1);q.onsuccess=()=>r(q.result)});const row=await new Promise(r=>{const q=db.transaction('records').objectStore('records').get('current');q.onsuccess=()=>r(q.result)});db.close();return JSON.parse(row.raw).sessions.some(s=>s.id===id)}""",arg=saved['id'])
    assert next(x for x in state(recovered)['sessions'] if x['id']==saved['id'])==saved
    assert any(x['id']=='test-s' for x in state(recovered)['sessions'])
    # Conflicto real de revisión durante edición histórica.
    stale=recovery_ctx.new_page();stale.on("dialog",lambda d:d.accept());stale.goto(BASE);ready(stale)
    stale.locator('#nav [data-page="more"]').click();stale.locator('[data-go="history"]').click()
    stale.locator('[data-action="view-session"][data-id="'+saved['id']+'"]').click()
    stale.locator('[data-action="edit-history-set"]').first.click()
    stale.locator('#hist-reps').fill('77')
    # La otra pestaña ha avanzado la revisión al abrirse: provocar una escritura adicional sin cambiar historial.
    stale.evaluate("""async()=>{const db=await new Promise(r=>{const q=indexedDB.open('gymlog-v2-production',1);q.onsuccess=()=>r(q.result)});await new Promise((resolve,reject)=>{const tx=db.transaction('records','readwrite'),store=tx.objectStore('records'),q=store.get('current');q.onsuccess=()=>store.put({...q.result,revision:q.result.revision+1},'current');tx.oncomplete=resolve;tx.onabort=reject});db.close()}""")
    before_conflict=state(stale)['sessions']
    stale.locator('#historyEditSave').click();settled(stale)
    expect(stale.locator('#historyEditError')).to_contain_text('El historial original se conserva')
    assert state(stale)['sessions']==before_conflict
    stale.locator('#historyEditCancel').click()
    expect(stale.locator('#main')).not_to_contain_text('77')
    recovery_ctx.close()
    # Alfa 17: sustitución permanente desde navegador, con historial intacto y recarga.
    ctx=browser.new_context(service_workers="block")
    sample=json.loads(json.dumps(FIXTURE))
    sample['routines'][0]['days'][0]['exercises']=[{'id':'slot17','exerciseId':'test-ex','name':'Press de prueba','sets':2,'reps':'8–12','rest':90,'metric':'reps'}]
    ctx.add_init_script("if(localStorage.getItem('gymlog_db')===null)localStorage.setItem('gymlog_db',"+json.dumps(json.dumps(sample))+");")
    p17=ctx.new_page();p17.on("dialog",lambda d:d.accept());p17.goto(BASE);ready(p17)
    historical=state(p17)['sessions']
    p17.locator('#nav [data-page="routines"]').click()
    open_disclosures(p17, p17.locator('[data-action="routine-edit"][data-id="test-r"]'))
    p17.locator('[data-action="routine-edit"][data-id="test-r"]').click()
    p17.locator('[data-edit-ex]').first.click()
    p17.locator('#routineExTechnique').select_option('cluster')
    p17.locator('#planBlocks').fill('3:20,2:15')
    p17.locator('#routineExSave').click();p17.locator('#saveRoutine').click();settled(p17)
    p17.locator('#nav [data-page="routines"]').click()
    p17.locator('[data-action="choose-start"][data-id="test-r"]').click()
    p17.locator('[data-action="start-day"][data-routine="test-r"]').click()
    p17.locator('#adClose').click();settled(p17)
    expect(p17.locator('#main')).to_contain_text('Técnica prevista: Cluster')
    open_disclosures(p17, p17.locator('[data-action="session-replace-ex"]').first)
    p17.locator('[data-action="session-replace-ex"]').first.click()
    p17.locator('#replacePermanent').check()
    p17.locator('#replaceSearch').fill('Press de banca')
    p17.locator('[data-replace-id="tamadu-73"]').click();settled(p17)
    data17=state(p17)
    assert data17['sessions']==historical
    assert next(r for r in data17['routines'] if r['id']=='test-r')['days'][0]['exercises'][0]['exerciseId']=='tamadu-73'
    assert data17['activeSession']['exercises'][0]['rest']==90
    assert data17['activeSession']['exercises'][0]['techniquePlan']['blocks']==[{'reps':3,'pause':20},{'reps':2,'pause':15}]
    assert not data17['activeSession']['exercises'][0]['sets'][0].get('completed')
    assert not data17['activeSession']['exercises'][0]['sets'][0].get('type')
    p17.reload();ready(p17)
    assert state(p17)['sessions']==historical
    assert state(p17)['activeSession']['exercises'][0]['exerciseId']=='tamadu-73'
    p17.locator('#quickResume').click()
    open_disclosures(p17, p17.locator('[data-action="edit-set-tech"]').first)
    p17.locator('[data-action="edit-set-tech"]').first.click()
    p17.locator('#applyTechPlan').click()
    expect(p17.locator('#setTechType')).to_have_value('cluster')
    expect(p17.locator('#techBlocks')).to_have_value('3:20,2:15')
    p17.locator('#setTechCancel').click()
    assert not state(p17)['activeSession']['exercises'][0]['sets'][0].get('type')
    f=p17.locator('[data-set-field="reps"]').first
    f.fill('8');f.press('Tab');settled(p17)
    open_disclosures(p17, p17.locator('[data-action="edit-set-tech"]').first)
    p17.locator('[data-action="edit-set-tech"]').first.click()
    p17.locator('#applyTechPlan').click()
    p17.locator('#setTechSave').click();settled(p17)
    assert state(p17)['activeSession']['exercises'][0]['sets'][0]['blocks']==[{'reps':3,'pause':20},{'reps':2,'pause':15}]
    p17.locator('[data-action="toggle-set"]').first.click();settled(p17)
    assert state(p17)['activeSession']['exercises'][0]['sets'][0]['completed']
    ctx.close()
    # Alfa 20: agrupación planificada y modalidad de actividad desde navegador.
    ctx=browser.new_context(service_workers="block")
    sample=json.loads(json.dumps(FIXTURE))
    sample['routines'][0]['days'][0]['exercises']=[{'id':'g'+str(i),'exerciseId':'test-ex','name':'Press de prueba','sets':2,'reps':'8–12','rest':90,'metric':'reps'} for i in range(3)]+[{'id':'card20','exerciseId':'test-ex','name':'Cardio de prueba','sets':1,'reps':'60 s','rest':90,'metric':'cardio'},{'id':'mob20','exerciseId':'test-ex','name':'Movilidad de prueba','sets':1,'reps':'60 s','rest':90,'metric':'duration'}]
    ctx.add_init_script("if(localStorage.getItem('gymlog_db')===null)localStorage.setItem('gymlog_db',"+json.dumps(json.dumps(sample))+");")
    p20=ctx.new_page();p20.on("dialog",lambda d:d.accept());p20.goto(BASE);ready(p20)
    p20.locator('#nav [data-page="routines"]').click()
    open_disclosures(p20, p20.locator('[data-action="routine-edit"][data-id="test-r"]'))
    p20.locator('[data-action="routine-edit"][data-id="test-r"]').click()
    p20.locator('[data-plan-group="0"][data-count="3"]').click()
    expect(p20.locator('[data-unplan-group]')).to_have_count(3)
    p20.locator('#saveRoutine').click();settled(p20)
    assert all(x.get('supersetId') for x in next(r for r in state(p20)['routines'] if r['id']=='test-r')['days'][0]['exercises'][:3])
    p20.locator('#nav [data-page="routines"]').click()
    p20.locator('[data-action="choose-start"][data-id="test-r"]').click()
    p20.locator('[data-action="start-day"][data-routine="test-r"]').click()
    p20.locator('#adClose').click();settled(p20)
    es=state(p20)['activeSession']['exercises']
    assert es[0]['supersetId']==es[1]['supersetId']==es[2]['supersetId']
    for eid in ['g0','g1','g2']:
        f=p20.locator('[data-set-field="reps"][data-ex="'+eid+'"]').first
        f.fill('8');f.press('Tab');settled(p20)
    f=p20.locator('[data-set-field="assistance"][data-ex="g0"]').first
    open_disclosures(p20,f)
    f.fill('10');f.press('Tab');settled(p20)
    p20.locator('[data-action="toggle-set"][data-ex="g1"]').first.click();settled(p20)
    assert not state(p20)['activeSession']['exercises'][1]['sets'][0]['completed']
    for eid in ['g0','g1','g2']:
        p20.locator('[data-action="toggle-set"][data-ex="'+eid+'"]').first.click();settled(p20)
    assert all(x['sets'][0]['completed'] for x in state(p20)['activeSession']['exercises'][:3])
    assert state(p20)['activeSession']['exercises'][0]['sets'][0]['assistance']==10
    for eid,mode in [('card20','Bicicleta'),('mob20','Equilibrio')]:
        p20.locator('[data-action="session-mode"][data-ex="'+eid+'"]').click()
        p20.locator('#sessionMode').select_option(mode)
        p20.locator('#sessionModeSave').click();settled(p20)
        field=p20.locator('[data-set-field="duration"][data-ex="'+eid+'"]')
        field.fill('60');field.press('Tab');settled(p20)
        p20.locator('[data-action="toggle-set"][data-ex="'+eid+'"]').click();settled(p20)
    p20.reload();ready(p20)
    es=state(p20)['activeSession']['exercises']
    assert es[3]['activityMode']=='Bicicleta' and es[4]['activityMode']=='Equilibrio'
    assert es[3]['sets'][0]['completed'] and es[4]['sets'][0]['completed']
    ctx.close()
    # Datos dañados: recuperación sin destruir LocalStorage ni crear estado vacío.
    ctx=browser.new_context(service_workers="block")
    ctx.add_init_script("localStorage.setItem('gymlog_db','{corrupto');")
    page=ctx.new_page();page.goto(BASE)
    expect(page.locator('#recoverDownload')).to_be_visible(timeout=30000)
    assert page.evaluate("localStorage.getItem('gymlog_db')")=="{corrupto"
    ctx.close()
    # Sesión activa migrada y conflicto entre dos pestañas reales del mismo origen.
    ctx=browser.new_context(service_workers="block",accept_downloads=True)
    active=json.loads(json.dumps(FIXTURE))
    active["activeSession"]={"id":"test-active","routineId":"test-r","routineNameSnapshot":"Rutina de prueba","dayId":"d1","dayNameSnapshot":"Día de prueba","status":"active","startedAt":"2026-10-15T17:00:00.000Z","exercises":[{"id":"test-active-ex","exerciseId":"test-ex","name":"Press de prueba","exerciseNameSnapshot":"Press de prueba","sets":[{"id":"active-set","weight":55,"reps":9,"completed":True}],"rest":120,"metric":"reps"}]}
    ctx.add_init_script("if(localStorage.getItem('gymlog_db')===null)localStorage.setItem('gymlog_db',"+json.dumps(json.dumps(active))+");")
    first=ctx.new_page();first.on("dialog",lambda d:d.accept());first.goto(BASE);ready(first)
    assert state(first)["activeSession"]["exercises"][0]["sets"][0]["weight"]==55
    expect(first.locator('#quickResume')).to_be_visible()
    second=ctx.new_page();second.on("dialog",lambda d:d.accept());second.goto(BASE);ready(second)
    assert state(second)["activeSession"]["id"]=="test-active"
    first.locator('#nav [data-page="more"]').click();first.locator('[data-go="settings"]').click()
    first.locator('#themeSelect').select_option("dark");first.locator('[data-action="save-settings"]').click();settled(first)
    expect(first.locator('#saveProblemBanner')).to_be_visible()
    assert state(second)["settings"].get("theme")!="dark"
    with first.expect_download() as downloaded:
        first.locator('#saveProblemBanner button').click()
    recovery=json.loads(Path(downloaded.value.path()).read_text())
    assert recovery["format"]=="gymlog-backup" and recovery["activeSession"]["id"]=="test-active"
    assert recovery["activeSession"]["exercises"][0]["sets"][0]["reps"]==9
    ctx.close()
    browser.close()
print("OK: arranque, navegación, migración real, tema, papelera, temporizador, datos dañados")
