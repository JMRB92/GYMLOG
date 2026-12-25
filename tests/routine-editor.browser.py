"""Regresión de navegador para edición, reordenamiento y persistencia de rutinas."""
import json, os
from playwright.sync_api import sync_playwright, expect

BASE=os.environ.get("GYMLOG_TEST_URL","http://127.0.0.1:8765/")
FIXTURE={
 "version":1,"library":[],
 "routines":[{
  "id":"test-routine","name":"Rutina reordenamiento","isTemplate":False,"active":True,
  "days":[{"id":"test-day","name":"Día 1","exercises":[
   {"id":"ex-a","exerciseId":"tamadu-73","name":"Press A","sets":3,"reps":"8–12","rest":90,"notes":"nota A","variant":"banco plano","metric":"reps"},
   {"id":"ex-b","exerciseId":"tamadu-75","name":"Press B","sets":4,"reps":"10","rest":120,"notes":"nota B","variant":"máquina B","metric":"reps","targetRir":2},
   {"id":"ex-c","exerciseId":"tamadu-81","name":"Remo C","sets":2,"reps":"12","rest":60,"notes":"nota C","variant":"unilateral","metric":"reps"}
  ]}]
 }],
 "sessions":[],"activeSession":None,
 "settings":{"unit":"kg","backupReminder":{"mode":"never","until":0}}
}

def seed_storage(page, fixture):
    page.evaluate("""fixture => new Promise((resolve,reject)=>{
      const req=indexedDB.open('gymlog-v2-production',1);
      req.onupgradeneeded=()=>req.result.createObjectStore('records');
      req.onerror=()=>reject(req.error);
      req.onsuccess=()=>{
        const db=req.result;
        if(!db.objectStoreNames.contains('records')){db.close();reject(Error('records store missing'));return;}
        const tx=db.transaction('records','readwrite');
        tx.objectStore('records').put({revision:0,raw:JSON.stringify(fixture),savedAt:new Date().toISOString()},'current');
        tx.oncomplete=()=>{db.close();resolve()};
        tx.onabort=()=>{db.close();reject(tx.error)};
      };
    })""", fixture)

def ready(page):
    try:
        page.wait_for_selector('#nav [data-page="home"]',timeout=30000)
    except Exception:
        print("ARRANQUE:",page.url,page.locator('body').inner_text()[:3000],flush=True)
        raise
    if page.locator('#privacyAccept').count():
        page.locator('#privacyAccept').click()

def state(page):
    return page.evaluate("""() => new Promise((resolve,reject)=>{
      const req=indexedDB.open('gymlog-v2-production');
      req.onerror=()=>reject(req.error);
      req.onsuccess=()=>{
        const db=req.result,tx=db.transaction('records','readonly');
        const read=tx.objectStore('records').get('current');
        tx.oncomplete=()=>{db.close();resolve(JSON.parse(read.result.raw))};
        tx.onabort=()=>reject(tx.error);
      };
    })""")

def open_editor(page):
    page.locator('#nav [data-page="routines"]').click()
    page.locator('[data-action="routine-edit"][data-id="test-routine"]').click()
    page.wait_for_selector('#daysEdit')

def names(page):
    return page.locator('#daysEdit [data-exercise-detail="template"]').evaluate_all(
        "nodes=>nodes.map(node=>node.dataset.exerciseName)"
    )

def verify_reorder(browser,viewport):
    context=browser.new_context(viewport=viewport,service_workers="block")
    page=context.new_page()
    errors=[]
    stage=["initial navigation"]
    page.on("pageerror",lambda error: errors.append(stage[0]+": pageerror: "+str(error)))
    page.on("console",lambda message: errors.append(stage[0]+': console: '+message.text) if message.type=='error' else None)
    page.on("dialog",lambda dialog: dialog.accept())
    page.goto(BASE+"manifest.webmanifest")
    stage[0]="seed IndexedDB before app boot"
    seed_storage(page,FIXTURE)
    stage[0]="first app navigation"
    page.goto(BASE)
    stage[0]="initial app ready"
    ready(page)
    stage[0]="open routine editor"
    open_editor(page)
    if viewport["width"] <= 600:
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"), viewport
        rows=page.locator('#daysEdit .routine-exercise-row')
        expect(rows).to_have_count(3)
        for index in range(rows.count()):
            geometry=rows.nth(index).evaluate("""el=>{
              const rect=s=>{const r=s.getBoundingClientRect();return {left:r.left,right:r.right}};
              return {width:innerWidth,scrollWidth:document.documentElement.scrollWidth,
                row:rect(el),info:rect(el.querySelector('.routine-exercise-info')),
                actions:rect(el.querySelector('.routine-exercise-actions')),
                display:getComputedStyle(el).display};
            }""")
            assert geometry["display"]=="grid",geometry
            assert geometry["scrollWidth"]<=geometry["width"]+1,geometry
            for key in ("info","actions"):
                assert geometry[key]["left"]>=geometry["row"]["left"]-1,(viewport,geometry)
                assert geometry[key]["right"]<=geometry["row"]["right"]+1,(viewport,geometry)
        page.locator('#daysEdit [data-day="0"][data-edit-ex="0"]').click()
        modal=page.locator('#routineExerciseModal')
        expect(modal).to_be_visible()
        assert page.evaluate("""()=>{
          const overlay=document.querySelector('#routineExerciseModal');
          const dialog=overlay.querySelector('.exercise-modal');
          const r=dialog.getBoundingClientRect();
          const grids=[...dialog.querySelectorAll('.fieldgrid')];
          return r.left>=0 && r.right<=innerWidth+1 &&
            grids.every(g=>{const cells=[...g.children];return cells.length<2||
              Math.abs(cells[0].getBoundingClientRect().left-cells[1].getBoundingClientRect().left)<1}) &&
            overlay.scrollWidth<=innerWidth+1;
        }"""),viewport
        expect(modal.locator('#routineExSave')).to_be_visible()
        modal.locator('#routineExCancel').click()
        expect(modal).to_have_count(0)
    expect(page.locator('#daysEdit [data-move-ex="0"][data-direction="-1"]')).to_be_disabled()
    expect(page.locator('#daysEdit [data-move-ex="2"][data-direction="1"]')).to_be_disabled()
    assert names(page)==["Press A","Press B","Remo C"]

    page.locator('#daysEdit [data-move-ex="1"][data-direction="-1"]').click()
    assert names(page)==["Press B","Press A","Remo C"]
    page.locator('#daysEdit [data-move-ex="0"][data-direction="1"]').click()
    assert names(page)==["Press A","Press B","Remo C"]
    page.locator('#daysEdit [data-move-ex="2"][data-direction="-1"]').click()
    assert names(page)==["Press A","Remo C","Press B"]
    page.locator('#daysEdit [data-move-ex="1"][data-direction="1"]').click()
    assert names(page)==["Press A","Press B","Remo C"]
    page.locator('#daysEdit [data-move-ex="0"][data-direction="1"]').click()
    assert names(page)==["Press B","Press A","Remo C"]
    expect(page.locator('#daysEdit [data-move-ex="0"][data-direction="-1"]')).to_be_disabled()
    expect(page.locator('#daysEdit [data-move-ex="2"][data-direction="1"]')).to_be_disabled()

    stage[0]="save routine"
    page.locator('#saveRoutine').click()
    page.wait_for_selector('[data-action="routine-edit"][data-id="test-routine"]')
    saved=state(page)
    routine=next(item for item in saved["routines"] if item["id"]=="test-routine")
    exercises=routine["days"][0]["exercises"]
    assert [item["id"] for item in exercises]==["ex-b","ex-a","ex-c"]
    original=FIXTURE["routines"][0]["days"][0]["exercises"][1]
    moved=exercises[0]
    for key in ["exerciseId","sets","reps","rest","notes","variant","metric","targetRir"]:
        assert moved.get(key)==original.get(key),(key,moved.get(key),original.get(key))

    stage[0]="reload after saved routine"
    page.reload()
    stage[0]="ready after reload"
    ready(page)
    stage[0]="reopen routine editor"
    open_editor(page)
    assert names(page)==["Press B","Press A","Remo C"]
    assert not errors,errors
    context.close()

def verify_doblej(browser,day_index,exercise_name,expected_sets):
    context=browser.new_context(viewport={"width":390,"height":844},service_workers="block")
    empty_fixture={**FIXTURE,"routines":[]}
    page=context.new_page()
    page.on("dialog",lambda dialog: dialog.accept())
    page.goto(BASE+"manifest.webmanifest")
    seed_storage(page,empty_fixture)
    page.goto(BASE)
    ready(page)
    page.locator('#nav [data-page="routines"]').click()
    page.locator('[data-action="choose-start"][data-id="v9qglsh2mw4twqx2"]').click()
    page.locator('[data-action="start-day"][data-routine="v9qglsh2mw4twqx2"]').nth(day_index).click()
    if page.locator('#adClose').count():
        page.locator('#adClose').click()
    expect(page.locator('[data-action="finish-session"]')).to_be_visible()
    active=state(page)["activeSession"]
    assert active and active["status"]=="active"
    exercise=next(item for item in active["exercises"] if item["name"]==exercise_name)
    assert len(exercise["sets"])==expected_sets,(exercise_name,exercise.get("sets"))
    context.close()

with sync_playwright() as playwright:
    browser=playwright.chromium.launch(headless=True)
    for width in (320,360,390,430,1280):
        verify_reorder(browser,{"width":width,"height":844 if width<600 else 900})
    verify_doblej(browser,0,"Máquina fondo tríceps",0)
    verify_doblej(browser,2,"Zancadas",1)
    browser.close()
print("Chromium: editor móvil 320/360/390/430 px, modal de parámetros, reordenar, límites, guardar, recargar, reabrir, persistencia y Doble J: OK.")
