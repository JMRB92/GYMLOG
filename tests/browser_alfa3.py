"""Pruebas de navegador de la rama 2.0. Ejecutar desde la raíz con servidor HTTP."""
import json, os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
BASE=os.environ.get("GYMLOG_TEST_URL","http://127.0.0.1:8765/")
FIXTURE={"version":1,"library":[{"id":"test-ex","name":"Press de prueba","group":"Pecho","isCustom":True}],"routines":[{"id":"test-r","name":"Rutina de prueba","isTemplate":False,"active":True,"days":[{"id":"d1","name":"Día de prueba","exercises":[]}]}],"sessions":[{"id":"test-s","status":"completed","completedAt":"2026-10-15T17:30:00.000Z","routineNameSnapshot":"Rutina de prueba","dayNameSnapshot":"Día de prueba","exercises":[{"id":"test-e","exerciseId":"test-ex","exerciseNameSnapshot":"Press de prueba","sets":[{"weight":60,"reps":12,"completed":True}]}]}],"activeSession":None,"settings":{"unit":"kg","backupReminder":{"mode":"never","until":0}}}
def ready(page):
    page.wait_for_selector('#nav [data-page="home"]',timeout=30000)
    if page.locator('#privacyAccept').count(): page.locator('#privacyAccept').click()
def state(page):
    return page.evaluate("""() => new Promise((resolve,reject)=>{
      const req=indexedDB.open('gymlog-v2',1);req.onerror=()=>reject(req.error);req.onsuccess=()=>{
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
    page.locator('#nav [data-page="library"]').click()
    page.locator('#libSearch').fill('barbell bench press')
    expect(page.locator('[data-exercise-id="excel-1"]').first).to_be_visible()
    page.locator('[data-exercise-id="excel-1"]').first.click()
    expect(page.locator('#exerciseDetailBackdrop')).to_contain_text('Músculos principales')
    page.locator('#exerciseDetailClose').click()
    assert len([x for x in state(page)['library'] if x.get('isExcel') and not x.get('legacyOnly')])==247
    assert not errors,errors
    ctx.close()
    # Datos dañados: recuperación sin destruir LocalStorage ni crear estado vacío.
    ctx=browser.new_context(service_workers="block")
    ctx.add_init_script("localStorage.setItem('gymlog_db','{corrupto');")
    page=ctx.new_page();page.goto(BASE)
    expect(page.locator('#recoverDownload')).to_be_visible(timeout=30000)
    assert page.evaluate("localStorage.getItem('gymlog_db')")=="{corrupto"
    ctx.close()
    browser.close()
print("OK: arranque, navegación, migración real, tema, papelera, temporizador, datos dañados")
