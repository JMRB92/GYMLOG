"""Regresión de navegador para edición, reordenamiento y persistencia de rutinas."""
import json, os, copy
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

def state_record(page):
    return page.evaluate("""() => new Promise((resolve,reject)=>{
      const req=indexedDB.open('gymlog-v2-production');
      req.onerror=()=>reject(req.error);
      req.onsuccess=()=>{
        const db=req.result,tx=db.transaction('records','readonly');
        const read=tx.objectStore('records').get('current');
        tx.oncomplete=()=>{db.close();resolve(read.result)};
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

def verify_day_reorder(browser,viewport):
    context=browser.new_context(viewport=viewport,service_workers="block")
    fixture=copy.deepcopy(FIXTURE)
    routine=fixture["routines"][0]
    routine["days"][0]["id"]="day-one"
    routine["days"][0]["name"]="Día 1"
    routine["days"][0]["exercises"][0]["notes"]="Conservar nota del día uno"
    routine["days"].append({
        "id":"day-two","name":"Día 2",
        "exercises":[{
            "id":"day-two-ex","exerciseId":"tamadu-75","name":"Press Día 2",
            "sets":4,"reps":"10","rest":120,"notes":"Conservar nota del día dos",
            "variant":"máquina","metric":"reps","targetRir":2
        }]
    })
    page=boot_with_fixture(context,fixture)
    open_editor(page)
    names=page.locator('#daysEdit [data-dayname]').evaluate_all("nodes=>nodes.map(node=>node.value)")
    assert names==["Día 1","Día 2"],names
    page.locator('#daysEdit [data-move-day="1"][data-direction="-1"]').click()
    names=page.locator('#daysEdit [data-dayname]').evaluate_all("nodes=>nodes.map(node=>node.value)")
    assert names==["Día 2","Día 1"],names
    page.locator('#saveRoutine').click()
    page.wait_for_selector('[data-action="routine-edit"][data-id="test-routine"]')
    saved=state(page)
    days=next(item for item in saved["routines"] if item["id"]=="test-routine")["days"]
    assert [day["id"] for day in days]==["day-two","day-one"],[day["id"] for day in days]
    assert days[0]["exercises"][0]["notes"]=="Conservar nota del día dos"
    assert days[0]["exercises"][0]["targetRir"]==2
    assert days[1]["exercises"][0]["notes"]=="Conservar nota del día uno"
    context.close()


def verify_muscle_filter_and_picker_pagination(browser):
    context=browser.new_context(viewport={"width":390,"height":844},service_workers="block")
    page=boot_with_fixture(context,FIXTURE)
    page.locator('#nav [data-page="library"]').click()
    page.wait_for_selector('#libMuscleSelect')
    page.wait_for_selector('.tamadu-body [data-muscle="1"]')
    selector=page.locator('#libMuscleSelect')
    selector.select_option("1")
    assert selector.input_value()=="1"
    assert page.locator('.tamadu-body [data-muscle="1"]').get_attribute("aria-pressed")=="true"
    # El SVG contiene zonas anatómicas superpuestas; usar su interacción de teclado accesible
    # evita confundir un elemento cubierto con un fallo del binding del mapa.
    muscle=page.locator('.tamadu-body [data-muscle="2"]')
    muscle.focus()
    muscle.press("Enter")
    assert page.locator('#libMuscleSelect').input_value()=="2"
    assert page.locator('.tamadu-body [data-muscle="2"]').get_attribute("aria-pressed")=="true"

    open_editor(page)
    page.locator('#daysEdit [data-add-ex="0"]').click()
    page.wait_for_selector('#pickList [data-pick]')
    assert page.locator('#pickList [data-pick]').count()<=24
    assert page.locator('#pickPager [data-pick-page="1"]').count()==1
    page.locator('#pickPager [data-pick-page="1"]').click()
    assert page.locator('#pickPager span').inner_text().startswith('2 /')
    assert page.locator('#pickList [data-pick]').count()<=24
    page.locator('#pickCancel').click()

    page.locator('#daysEdit [data-replace-ex="0"]').click()
    page.wait_for_selector('#pickList [data-pick]')
    assert page.locator('#pickList [data-pick]').count()<=24
    assert page.locator('#pickPager [data-pick-page="1"]').count()==1
    page.locator('#pickPager [data-pick-page="1"]').click()
    assert page.locator('#pickPager span').inner_text().startswith('2 /')
    assert page.locator('#pickList [data-pick]').count()<=24
    page.locator('#pickCancel').click()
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
    if day_index==2:
        os.makedirs("/tmp/gymlog-visual-review",exist_ok=True)
        page.evaluate("window.scrollTo(0,0)")
        page.screenshot(path="/tmp/gymlog-visual-review/01-entrenamiento-movil.png")
    active=state(page)["activeSession"]
    assert active and active["status"]=="active"
    exercise=next(item for item in active["exercises"] if item["name"]==exercise_name)
    assert len(exercise["sets"])==expected_sets,(exercise_name,exercise.get("sets"))
    context.close()


def open_editor_id(page,routine_id):
    page.locator('#nav [data-page="routines"]').click()
    page.locator(f'[data-action="routine-edit"][data-id="{routine_id}"]').click()
    page.wait_for_selector('#daysEdit')

def edit_note(page,exercise_index,note):
    page.locator(f'#daysEdit [data-day="0"][data-edit-ex="{exercise_index}"]').click()
    modal=page.locator('#routineExerciseModal')
    expect(modal).to_be_visible()
    modal.locator('#routineExNotes').fill(note)
    modal.locator('#routineExSave').click()

def save_editor(page,routine_id):
    page.locator('#saveRoutine').click()
    page.wait_for_selector(f'[data-action="routine-edit"][data-id="{routine_id}"]')

def make_concurrent_fixture(two_routines=False):
    first=copy.deepcopy(FIXTURE["routines"][0])
    first.update({"id":"routine-a" if two_routines else "test-routine","name":"Rutina A"})
    first["days"][0]["id"]="routine-a-day"
    for index,exercise in enumerate(first["days"][0]["exercises"]):
        exercise["id"]=f"routine-a-ex-{index}"
    routines=[first]
    if two_routines:
        second=copy.deepcopy(FIXTURE["routines"][0])
        second.update({"id":"routine-b","name":"Rutina B"})
        second["days"][0]["id"]="routine-b-day"
        for index,exercise in enumerate(second["days"][0]["exercises"]):
            exercise["id"]=f"routine-b-ex-{index}"
        routines.append(second)
    return {**FIXTURE,"routines":routines}

def boot_with_fixture(context,fixture):
    first=context.new_page()
    first.goto(BASE+"manifest.webmanifest")
    seed_storage(first,fixture)
    first.goto(BASE)
    ready(first)
    first.wait_for_timeout(900)
    return first

def verify_concurrent_tabs(browser):
    # Dos pestañas editan rutinas diferentes: los dos cambios deben quedar guardados.
    context=browser.new_context(viewport={"width":1280,"height":900},service_workers="block")
    fixture=make_concurrent_fixture(two_routines=True)
    first=boot_with_fixture(context,fixture)
    second=context.new_page()
    second.goto(BASE);ready(second);second.wait_for_timeout(500)
    dialogs=[]
    first.on("dialog",lambda dialog:(dialogs.append(dialog.message),dialog.accept()))
    second.on("dialog",lambda dialog:(dialogs.append(dialog.message),dialog.accept()))
    open_editor_id(first,"routine-a");open_editor_id(second,"routine-b")
    edit_note(first,0,"Cambio guardado desde pestaña A")
    edit_note(second,0,"Cambio guardado desde pestaña B")
    save_editor(first,"routine-a")
    save_editor(second,"routine-b")
    saved=state(first)
    a=next(r for r in saved["routines"] if r["id"]=="routine-a")
    b=next(r for r in saved["routines"] if r["id"]=="routine-b")
    assert a["days"][0]["exercises"][0]["notes"]=="Cambio guardado desde pestaña A"
    assert b["days"][0]["exercises"][0]["notes"]=="Cambio guardado desde pestaña B"
    assert dialogs==[],dialogs
    context.close()

    # Dos pestañas editan ejercicios distintos de la misma rutina: se fusionan por subregistro.
    context=browser.new_context(viewport={"width":1280,"height":900},service_workers="block")
    fixture=make_concurrent_fixture()
    first=boot_with_fixture(context,fixture)
    second=context.new_page();second.goto(BASE);ready(second)
    dialogs=[]
    first.on("dialog",lambda dialog:(dialogs.append(dialog.message),dialog.accept()))
    second.on("dialog",lambda dialog:(dialogs.append(dialog.message),dialog.accept()))
    open_editor_id(first,"test-routine");open_editor_id(second,"test-routine")
    edit_note(first,0,"Nota ejercicio uno")
    edit_note(second,1,"Nota ejercicio dos")
    save_editor(first,"test-routine")
    save_editor(second,"test-routine")
    saved=state(first)
    routine=next(r for r in saved["routines"] if r["id"]=="test-routine")
    notes=[exercise["notes"] for exercise in routine["days"][0]["exercises"]]
    assert notes[:2]==["Nota ejercicio uno","Nota ejercicio dos"],notes
    assert dialogs==[],dialogs
    context.close()

    # Mismo campo de la misma rutina: no se sobrescribe la primera versión y se ofrece descargar la local.
    context=browser.new_context(viewport={"width":1280,"height":900},service_workers="block")
    fixture=make_concurrent_fixture()
    first=boot_with_fixture(context,fixture)
    second=context.new_page();second.goto(BASE);ready(second)
    dialogs=[]
    first.on("dialog",lambda dialog:(dialogs.append(dialog.message),dialog.accept()))
    second.on("dialog",lambda dialog:(dialogs.append(dialog.message),dialog.accept()))
    open_editor_id(first,"test-routine");open_editor_id(second,"test-routine")
    edit_note(first,0,"Valor pestaña A")
    edit_note(second,0,"Valor pestaña B")
    before_second=state_record(second)
    save_editor(first,"test-routine")
    after_first=state_record(first)
    second.locator('#saveRoutine').click()
    # Wait for the real save failure UI; a fixed sleep can race IndexedDB/Chromium.
    second.wait_for_selector('#saveProblemBanner',timeout=10000)
    after_second=state_record(first)
    banner_count=second.locator('#saveProblemBanner button').count()
    print("CONCURRENCY CONFLICT DEBUG",{"before_second_revision":before_second["revision"],"after_first_revision":after_first["revision"],"after_second_revision":after_second["revision"],"dialogs":dialogs,"banner":banner_count},flush=True)
    assert after_first["revision"]==before_second["revision"]+1,(before_second["revision"],after_first["revision"])
    assert after_second["revision"]==after_first["revision"],(after_first["revision"],after_second["revision"])
    assert banner_count==1 or any("cambios simultáneos incompatibles" in message.lower() for message in dialogs),(dialogs,banner_count)
    saved=state(first)
    routine=next(r for r in saved["routines"] if r["id"]=="test-routine")
    assert routine["days"][0]["exercises"][0]["notes"]=="Valor pestaña A"
    context.close()
    print("Concurrencia IndexedDB: rutinas independientes y cambios de ejercicios distintos fusionados; conflicto del mismo campo bloqueado sin sobrescritura: OK.")

with sync_playwright() as playwright:
    browser=playwright.chromium.launch(headless=True)
    for width in (320,360,390,430,1280):
        verify_reorder(browser,{"width":width,"height":844 if width<600 else 900})
    verify_day_reorder(browser,{"width":390,"height":844})
    verify_day_reorder(browser,{"width":1280,"height":900})
    verify_muscle_filter_and_picker_pagination(browser)
    verify_doblej(browser,0,"Máquina fondo tríceps",0)
    verify_doblej(browser,2,"Zancadas",1)
    verify_concurrent_tabs(browser)
    browser.close()
print("Chromium: editor móvil 320/360/390/430 px, modal, reordenar, guardar, persistencia, mapa muscular sincronizado, selectores paginados y Doble J: OK.")
