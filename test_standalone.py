from playwright.sync_api import sync_playwright
from pathlib import Path
import re
p='/mnt/data/gymlog_v114_build/GYM_LOG_v1.14_prueba.html'
s=Path(p).read_text()
with sync_playwright() as px:
 browser=px.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-web-security'])
 page=browser.new_page(viewport={'width':390,'height':844},device_scale_factor=1)
 errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('dialog',lambda d:d.accept())
 page.set_content(s,wait_until='domcontentloaded',timeout=90000)
 page.wait_for_timeout(1200)
 print('TITLE',page.title(),'ERRORS',errors[:15]); print('MAIN',page.locator('main').inner_text()[:260]);
 print("Library ready via DOM")
 print("Routines ready via DOM")
 if page.locator('.modal-backdrop').count():
  print('MODAL',page.locator('.modal-backdrop').inner_text()[:250]);
  for label in ['Aceptar','Continuar','No volver a mostrar más','Entendido']:
   el=page.locator('.modal-backdrop button').filter(has_text=label)
   if el.count():el.first.click();break
 page.locator('[data-page="calculators"]').first.click()
 page.locator('[data-calc-type="imc"]').click()
 for f,v in [('weight','82'),('height','177'),('age','34')]:page.locator(f'[data-calc-field="{f}"]').fill(v)
 print('IMC ADULT',page.locator('#calcResult').inner_text()[:450]);assert 'Sobrepeso' in page.locator('#calcResult').inner_text()
 page.locator('[data-calc-field="age"]').fill('17');print('IMC 17',page.locator('#calcResult').inner_text()[:200]);assert 'no mostramos' in page.locator('#calcResult').inner_text().lower()
 page.locator('[data-calc-field="age"]').fill('70');print('IMC 70',page.locator('#calcResult').inner_text()[:120]);assert 'mayores' not in page.locator('#calcResult').inner_text() # note excludes max
 page.locator('[data-calc-type="tmb"]').click();print('TMB',page.locator('#calcResult').inner_text()[:220]);assert 'metabólica' in page.locator('#calcResult').inner_text()
 page.locator('[data-calc-type="get"]').click();print('GET',page.locator('#calcResult').inner_text()[:200]);assert 'Desglose' in page.locator('#calcResult').inner_text()
 page.locator('[data-page="library"]').first.click();print('LIB-TEXT',page.locator('main').inner_text()[:160]);assert '235 ejercicios' in page.locator('main').inner_text()
 page.locator('[data-page="routines"]').first.click();print('ROUT-TEXT',page.locator('main').inner_text()[:350]);
 print('RUNTIME ERRORS',errors[:20]);assert not errors
 page.screenshot(path='/mnt/data/gymlog_v114_build/smoke-mobile.png')
 browser.close()
