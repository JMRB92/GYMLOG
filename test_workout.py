from playwright.sync_api import sync_playwright
from pathlib import Path
s=Path('/mnt/data/gymlog_v114_build/GYM_LOG_v1.14_prueba.html').read_text()
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 page=browser.new_page(viewport={'width':410,'height':850})
 errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('dialog',lambda d:d.accept())
 page.set_content(s,wait_until='domcontentloaded',timeout=90000);page.wait_for_timeout(600)
 if page.locator('.modal-backdrop').count():
  btn=page.locator('.modal-backdrop button'); print('Privacy buttons',btn.all_text_contents());btn.first.click()
 page.locator('[data-page="routines"]').first.click()
 btn=page.locator('button[data-action="choose-start"]').first
 btn.click()
 print('Day page',page.locator('main').inner_text()[:350]);
 page.locator('[data-action="start-day"]').first.click()
 page.wait_for_timeout(300)
 print('Modals',page.locator('[role="dialog"]').count());
 for e in page.locator('[role="dialog"]').all_text_contents():print('Modal txt',e[:250])
 # close advertisement with obvious X, verify app transition
 for selector in ['#adClose','[data-action="close-ad"]','.ad-close','.modal-backdrop button']:
  found=page.locator(selector)
  if found.count():
   print('Trying ad close',selector,found.first.inner_text()[:70]);found.first.click();break
 page.wait_for_timeout(400)
 print('Workout after ad',page.locator('main').inner_text()[:500]);
 # If modal start ad remains, inspect
 print('Modals remaining',page.locator('[role="dialog"]').count())
 if page.locator('[data-action="finish-session"]').count():
  print('finish present')
  page.locator('[data-action="finish-session"]').click()
  page.wait_for_timeout(350)
  print('history after finish',page.locator('main').inner_text()[:250]);
 else: print('no finish, all body',page.locator('body').inner_text()[:1200])
 assert errors==[],errors
 browser.close()
