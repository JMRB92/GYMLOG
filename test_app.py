from playwright.sync_api import sync_playwright
import json,os
with sync_playwright() as p:
  browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
  page=browser.new_page(viewport={'width':390,'height':844},device_scale_factor=1)
  errors=[]; page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('console',lambda e: print('CONSOLE',e.type,e.text[:300]) if e.type=='error' else None)
  page.on('dialog',lambda d:d.accept())
  page.goto('http://127.0.0.1:8765/',wait_until='domcontentloaded',timeout=30000)
  page.wait_for_timeout(4500)
  print('TITLE',page.title(),'ERRORS',errors[:15]);print('TEXT',page.locator('main').inner_text()[:450]);
  print('LIB LOADED',page.evaluate("JSON.parse(localStorage.getItem('gymlog_db')).library.length"))
  print('RUTINAS',page.evaluate("JSON.parse(localStorage.getItem('gymlog_db')).routines.map(r=>[r.name,r.days.length,r.days.reduce((n,d)=>n+d.exercises.length,0)])"))
  # close notice by click if modal exists
  if page.locator('.modal-backdrop').count():
   print('MODAL',page.locator('.modal-backdrop').inner_text()[:300]);
   for label in ['Aceptar','Continuar','No volver a mostrar más','Entendido']:
    el=page.locator('.modal-backdrop button').filter(has_text=label)
    if el.count():el.first.click();break
  page.locator('[data-page="calculators"]').first.click()
  page.locator('[data-calc-type="imc"]').click()
  for field,val in [('weight','82'),('height','177'),('age','34')]:page.locator(f'[data-calc-field="{field}"]').fill(val)
  print('IMC',page.locator('#calcResult').inner_text()[:700]);assert 'Sobrepeso' in page.locator('#calcResult').inner_text()
  page.locator('[data-calc-field="age"]').fill('17');print('IMC 17',page.locator('#calcResult').inner_text()[:250]);assert 'no mostramos' in page.locator('#calcResult').inner_text().lower()
  page.locator('[data-calc-field="age"]').fill('70');print('IMC 70',page.locator('#calcResult').inner_text()[:180])
  page.locator('[data-calc-type="tmb"]').click();print('TMB',page.locator('#calcResult').inner_text()[:300]);
  page.locator('[data-calc-type="get"]').click();print('GET',page.locator('#calcResult').inner_text()[:300]);
  page.locator('[data-page="library"]').first.click()
  print('LIB TXT',page.locator('main').inner_text()[:250]);print('LIB count',page.locator('[data-exercise-detail="catalog"]').count());
  page.locator('[data-page="routines"]').first.click();print('ROUTINES TXT',page.locator('main').inner_text()[:900]);
  page.screenshot(path='/mnt/data/gymlog_v114_build/smoke-mobile.png',full_page=False)
  print('FINISHED ERRORS',errors)
  browser.close()
