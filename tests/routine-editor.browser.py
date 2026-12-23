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
      const req=indexedDB.open('gymlog-v2-production',1);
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
    context.add_init_script("localStorage.setItem('gymlog_db',"+json.dumps(json.dumps(FIXTURE))+");")
    page=context.new_page()
    errors=[]
    page.on("pageerror",lambda error: errors.append(str(error)))
    page.on("console",lambda message: errors.append('console: '+message.text) if message.type=='error' else None)
    page.on("dialog",lambda dialog: dialog.accept())
    page.goto(BASE)
    ready(page)
    open_editor(page)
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

    page.reload()
    ready(page)
    open_editor(page)
    assert names(page)==["Press B","Press A","Remo C"]
    assert not errors,errors
    context.close()

def verify_doblej(browser,day_index,exercise_name,expected_sets):
    context=browser.new_context(viewport={"width":390,"height":844},service_workers="block")
    empty_fixture={**FIXTURE,"routines":[]}
    context.add_init_script("localStorage.setItem('gymlog_db',"+json.dumps(json.dumps(empty_fixture))+");")
    page=context.new_page()
    page.on("dialog",lambda dialog: dialog.accept())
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
    verify_reorder(browser,{"width":390,"height":844})
    verify_reorder(browser,{"width":1280,"height":900})
    verify_doblej(browser,0,"Máquina fondo tríceps",0)
    verify_doblej(browser,2,"Zancadas",1)
    browser.close()
print("Chromium: reordenar arriba/abajo, límites, guardar, recargar, reabrir y persistencia en móvil/escritorio; Doble J sets=0 con reps vacías/no vacías: OK.")
