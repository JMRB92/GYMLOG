"""Capturas visuales aisladas de los tres editores principales de GYM LOG."""
import json, os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

BASE=os.environ.get("GYMLOG_TEST_URL","http://127.0.0.1:8765/GYMLOG/")
OUT=Path("/tmp/gymlog-visual-review")
OUT.mkdir(parents=True,exist_ok=True)

ROUTINE_FIXTURE={
 "version":1,"library":[],
 "routines":[{
  "id":"visual-routine","name":"Rutina visual de prueba","isTemplate":False,"active":True,
  "days":[{"id":"visual-day","name":"Día 1","exercises":[
   {"id":"visual-ex-a","exerciseId":"tamadu-73","name":"Press de pecho","sets":3,"reps":"8–12","rest":90,"notes":"Controlar la bajada","variant":"Banco plano","metric":"reps"},
   {"id":"visual-ex-b","exerciseId":"tamadu-75","name":"Press inclinado","sets":3,"reps":"10","rest":90,"notes":"","variant":"Máquina","metric":"reps"},
   {"id":"visual-ex-c","exerciseId":"tamadu-81","name":"Remo sentado","sets":3,"reps":"12","rest":90,"notes":"","variant":"Polea","metric":"reps"}
  ]}]
 }],
 "sessions":[],"activeSession":None,
 "settings":{"unit":"kg","backupReminder":{"mode":"never","until":0}}
}

PROGRESS_FIXTURE={
 "version":1,"library":[],"routines":[],"activeSession":None,
 "sessions":[
  {"id":"visual-session-1","status":"completed","startedAt":"2026-12-10T17:00:00.000Z","completedAt":"2026-12-10T18:00:00.000Z","routineNameSnapshot":"Rutina torso","dayNameSnapshot":"Día 1","weightUnit":"kg","exercises":[{"id":"visual-e1","exerciseId":"tamadu-73","name":"Press de pecho","sets":[{"id":"visual-s1","completed":True,"weight":40,"reps":12,"type":"normal"}]}]},
  {"id":"visual-session-2","status":"completed","startedAt":"2026-12-17T17:00:00.000Z","completedAt":"2026-12-17T18:00:00.000Z","routineNameSnapshot":"Rutina torso","dayNameSnapshot":"Día 1","weightUnit":"kg","exercises":[{"id":"visual-e1","exerciseId":"tamadu-73","name":"Press de pecho","sets":[{"id":"visual-s2","completed":True,"weight":45,"reps":10,"type":"normal"}]}]}
 ],
 "settings":{"unit":"kg","backupReminder":{"mode":"never","until":0}}
}

def seed(page,fixture):
 page.evaluate("""fixture=>new Promise((resolve,reject)=>{
  const req=indexedDB.open('gymlog-v2-production',1);
  req.onupgradeneeded=()=>req.result.createObjectStore('records');
  req.onerror=()=>reject(req.error);
  req.onsuccess=()=>{
   const db=req.result,tx=db.transaction('records','readwrite');
   tx.objectStore('records').put({revision:0,raw:JSON.stringify(fixture),savedAt:new Date().toISOString()},'current');
   tx.oncomplete=()=>{db.close();resolve()};
   tx.onabort=()=>{db.close();reject(tx.error)};
  };
 })""",fixture)

def new_page(browser):
 context=browser.new_context(viewport={"width":390,"height":844},device_scale_factor=1,service_workers="block")
 page=context.new_page()
 page.on("dialog",lambda dialog:dialog.accept())
 page.goto(BASE+"manifest.webmanifest")
 return context,page

def ready(page):
 page.goto(BASE)
 expect(page.locator('#nav [data-page="home"]')).to_be_visible(timeout=30000)
 if page.locator('#privacyAccept').count():page.locator('#privacyAccept').click()
 if page.locator('#adClose').count():page.locator('#adClose').click()

with sync_playwright() as playwright:
 browser=playwright.chromium.launch(headless=True)
 try:
  # Editor de entrenamiento activo.
  context,page=new_page(browser)
  seed(page,{"version":1,"library":[],"routines":[],"sessions":[],"activeSession":None,"settings":{"unit":"kg","backupReminder":{"mode":"never","until":0}}})
  ready(page)
  page.locator('#nav [data-page="routines"]').click()
  page.locator('[data-action="choose-start"][data-id="v9qglsh2mw4twqx2"]').click()
  page.locator('[data-action="start-day"][data-routine="v9qglsh2mw4twqx2"]').first.click()
  if page.locator('#adClose').count():page.locator('#adClose').click()
  try:
   expect(page.locator('[data-action="finish-session"]')).to_be_visible(timeout=30000)
  except Exception:
   print("VISUAL TRAINING DEBUG:",page.url,page.locator('#main').inner_text()[:2500],flush=True)
   raise
  page.screenshot(path=str(OUT/"01-entrenamiento-movil.png"),full_page=True)
  context.close()

  # Editor de rutinas.
  context,page=new_page(browser)
  seed(page,ROUTINE_FIXTURE)
  ready(page)
  page.locator('#nav [data-page="routines"]').click()
  page.locator('[data-action="routine-edit"][data-id="visual-routine"]').click()
  expect(page.locator('#daysEdit')).to_be_visible(timeout=15000)
  page.screenshot(path=str(OUT/"02-rutinas-movil.png"),full_page=True)
  context.close()

  # Panel Progreso con dos registros de ejemplo aislados.
  context,page=new_page(browser)
  seed(page,PROGRESS_FIXTURE)
  ready(page)
  page.locator('#nav [data-page="progress"]').click()
  expect(page.locator('[data-prog-days]')).to_have_count(4,timeout=15000)
  page.screenshot(path=str(OUT/"03-progreso-movil.png"),full_page=True)
  context.close()

  print("Capturas visuales aisladas generadas:",*[str(p) for p in sorted(OUT.glob("*.png"))],sep="\n")
 finally:
  browser.close()
