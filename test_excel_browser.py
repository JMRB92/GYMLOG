from playwright.sync_api import sync_playwright
from pathlib import Path
import json,base64
root=Path('/mnt/data/gymlog_v114_build')
s=(root/'index.html').read_text()
xl=base64.b64encode((root/'data/ejercicios.xlsx').read_bytes()).decode('ascii')
rt=json.dumps(json.load(open(root/'data/routines.json')),ensure_ascii=False)
fb=json.dumps(json.load(open(root/'data/exercises-fallback.json')),ensure_ascii=False)
shim=f'''<script>
window.fetch=async function(input){{let url=String(input);
if(url.includes('ejercicios.xlsx')){{const b=atob('{xl}');const arr=Uint8Array.from(b,c=>c.charCodeAt(0));return new Response(arr,{{status:200}})}}
if(url.includes('routines.json'))return new Response({json.dumps(rt,ensure_ascii=False)},{{status:200}});
if(url.includes('exercises-fallback.json'))return new Response({json.dumps(fb,ensure_ascii=False)},{{status:200}});
if(url.includes('pro-config.json'))return new Response('{{"password":"12345678"}}',{{status:200}});
return new Response('',{{status:404}})
}}
</script>'''
s=s.replace('<script>\n(()=>{',shim+'\n<script>\n(()=>{',1)
with sync_playwright() as px:
 browser=px.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-web-security'])
 page=browser.new_page(viewport={'width':1080,'height':900})
 errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('dialog',lambda d:d.accept())
 page.set_content(s,wait_until='domcontentloaded',timeout=120000)
 page.wait_for_timeout(1300)
 if page.locator('.modal-backdrop').count():
  buttons=page.locator('.modal-backdrop button')
  if buttons.count():buttons.first.click()
 page.locator('[data-page="library"]').first.click()
 report=page.locator('main').inner_text()[:160]
 print('CATALOG FROM REAL XLSX STATUS',report,'errors',errors)
 assert 'Excel externo actualizado · 235 ejercicios' in report, 'Browser XLSX failed or fell back; check parser'
 browser.close()
