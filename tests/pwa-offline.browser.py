"""Prueba aislada de instalación del Service Worker y arranque offline de GYM LOG."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

BASE=os.environ.get("GYMLOG_TEST_URL","http://127.0.0.1:8765/GYMLOG/")
CACHE="gymlog-production-v3.015-protected-workout-refresh-r1-webp-qr"
FIXTURE={
 "version":1,"library":[],
 "routines":[{
  "id":"pwa-test-routine","name":"Rutina PWA","isTemplate":False,"active":True,
  "days":[{"id":"pwa-test-day","name":"Día 1","exercises":[{
   "id":"pwa-test-ex","exerciseId":"tamadu-73","name":"Press PWA",
   "sets":3,"reps":"8–12","rest":90,"notes":"","metric":"reps"
  }]}]
 }],
 "sessions":[],"activeSession":None,
 "settings":{"unit":"kg","backupReminder":{"mode":"never","until":0}}
}

ASSET_DIR=Path(__file__).resolve().parents[1]/"assets"/"stretching"
STRETCHING_IMAGES=sorted(ASSET_DIR.glob("*.webp")) if ASSET_DIR.is_dir() else []
assert len(STRETCHING_IMAGES)==40, f"Se requieren exactamente 40 WebP en {ASSET_DIR}; encontrados: {len(STRETCHING_IMAGES)}"

with sync_playwright() as playwright:
    browser=playwright.chromium.launch(headless=True)
    context=browser.new_context(viewport={"width":390,"height":844},service_workers="allow")
    context.set_offline(False)
    page=context.new_page()
    page_errors=[]
    console_messages=[]
    worker_messages=[]
    network={}
    page.on("pageerror",lambda error:page_errors.append(str(error)))
    page.on("console",lambda message:console_messages.append(f"{message.type}: {message.text}"))
    page.on("request",lambda request:network.__setitem__(request.url,"pending"))
    page.on("requestfinished",lambda request:network.__setitem__(request.url,"finished"))
    page.on("requestfailed",lambda request:network.__setitem__(request.url,"failed: "+str(request.failure)))
    def observe_worker(worker):
        worker.on("console",lambda message:worker_messages.append(f"{message.type}: {message.text}"))
        worker.on("pageerror",lambda error:worker_messages.append("pageerror: "+str(error)))
    context.on("serviceworker",observe_worker)

    # Arranque inicial en perfil nuevo y semilla de IndexedDB exclusiva de CI.
    page.goto(BASE)
    expect(page.locator('#nav [data-page="home"]')).to_be_visible(timeout=30000)
    # En un perfil nuevo, elegir "No volver a mostrar" guarda la preferencia
    # en el perfil efímero de CI y evita que el aviso reaparezca tras recargar.
    privacy_hide = page.locator("#privacyHide")
    privacy_hide.wait_for(state="visible", timeout=10000)
    privacy_hide.click()
    expect(page.locator(".modal-backdrop")).to_have_count(0)
    assert page.evaluate("localStorage.getItem('gymlog_privacy_hide')") == "1"
    page.evaluate("""fixture => new Promise((resolve,reject)=>{
      const req=indexedDB.open('gymlog-v2-production');
      req.onerror=()=>reject(req.error);
      req.onsuccess=()=>{
        const db=req.result;
        if(!db.objectStoreNames.contains('records')){db.close();reject(Error('records store missing'));return;}
        const tx=db.transaction('records','readwrite'),store=tx.objectStore('records');
        store.put({revision:2,raw:JSON.stringify(fixture),savedAt:new Date().toISOString()},'current');
        store.put(2,'backupIndex');
        store.put(true,'release-v3-checked');
        store.put({app:'GYMLOG',environment:'production',database:'gymlog-v2-production',identityVersion:1},'__gymlog_storage_identity__');
        tx.oncomplete=()=>{db.close();resolve()};
        tx.onabort=()=>{db.close();reject(tx.error)};
      };
    })""",FIXTURE)
    page.wait_for_function("navigator.serviceWorker.getRegistration().then(reg=>!!reg)",timeout=30000)
    diagnostic=page.evaluate("""async()=>{
      const supported="serviceWorker" in navigator;
      const before=supported?await navigator.serviceWorker.getRegistration():null;
      let reg=before,manualError=null;
      if(supported&&!reg){
        try{reg=await navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'})}
        catch(error){manualError=String(error)}
      }
      return {
        supported,autoRegistered:!!before,manualError,
        scope:reg?.scope||null,active:reg?.active?.state||null,
        waiting:reg?.waiting?.state||null,installing:reg?.installing?.state||null,
        secureContext:isSecureContext,online:navigator.onLine,href:location.href
      };
    }""")
    print("Service Worker diagnostic:",diagnostic)
    if not diagnostic["autoRegistered"]:
        print("Automatic registration was not visible after app load; browser console:",console_messages)
        print("Page errors:",page_errors)
    if not diagnostic["supported"] or diagnostic["manualError"] or not diagnostic["scope"]:
        print("Browser console:",console_messages)
        raise AssertionError(diagnostic)
    try:
        page.wait_for_function("""async()=>{
          const reg=await navigator.serviceWorker.getRegistration();
          return reg?.active?.state==="activated";
        }""",timeout=30000)
    except Exception:
        install_state=page.evaluate("""async cacheName=>{
          const reg=await navigator.serviceWorker.getRegistration();
          const names=await caches.keys();
          let entries=[];
          if(names.includes(cacheName))entries=(await (await caches.open(cacheName)).keys()).map(request=>new URL(request.url).pathname);
          return {active:reg?.active?.state||null,waiting:reg?.waiting?.state||null,installing:reg?.installing?.state||null,cacheNames:names,cacheEntries:entries};
        }""",CACHE)
        print("Service Worker install timeout diagnostics:",install_state)
        print("Service Worker console:",worker_messages)
        print("Page console:",console_messages)
        print("Pending/failed network requests:",{k:v for k,v in network.items() if v!="finished"})
        print("Page errors:",page_errors)
        raise
    registration=page.evaluate("""async()=>{
      const reg=await navigator.serviceWorker.getRegistration();
      return {scope:reg?.scope||null,active:reg?.active?.state||null,controller:!!navigator.serviceWorker.controller};
    }""")
    print("Service Worker active:",registration)
    # El primer documento puede preceder a la activación; una recarga garantiza el control.
    page.reload(wait_until="domcontentloaded",timeout=30000)
    page.wait_for_function("navigator.serviceWorker.controller !== null",timeout=30000)
    expect(page.locator(".modal-backdrop")).to_have_count(0)
    page.wait_for_function("""async cacheName=>{
      const names=await caches.keys();
      if(!names.includes(cacheName))return false;
      const cache=await caches.open(cacheName);
      const shell=await cache.match(new URL('./index.html',location.href).href);
      const merge=await cache.match(new URL('./js/concurrent-merge.js?v=1',location.href).href);
      const stretch=await cache.match(new URL('./js/stretching.js?v=3.015',location.href).href);
      const css=await cache.match(new URL('./css/ui.css?v=visual-fixes-3.015',location.href).href);
      const logo=await cache.match(new URL('./gym-log-logo.webp',location.href).href);
      const qr=await cache.match(new URL('./assets-gymlog247-qr.webp',location.href).href);
      const entries=await cache.keys();
      const deferred=entries.filter(request=>new URL(request.url).pathname.endsWith('.webp')&&!new URL(request.url).pathname.endsWith('/gym-log-logo.webp')&&!new URL(request.url).pathname.endsWith('/assets-gymlog247-qr.webp'));
      return !!(shell&&merge&&stretch&&css&&logo&&qr)&&deferred.length===0;
    }""",arg=CACHE,timeout=30000)

    # Si el ZIP ya se ha importado, comprobar que la visita a Estiramientos precarga
    # las 40 imágenes y que todas se sirven después desde caché sin conexión.
    failed_assets=[]
    for asset in STRETCHING_IMAGES:
        response=page.request.get(BASE.rstrip("/")+"/assets/stretching/"+asset.name)
        if not response.ok: failed_assets.append(f"{asset.name}: HTTP {response.status}")
    assert not failed_assets, "Imágenes WebP inaccesibles: "+", ".join(failed_assets)
    page.locator('#nav [data-page="stretching"]').click()
    page.wait_for_function("""async()=>{
      const cache=await caches.open('gymlog-illustrations-v1');
      const marker=await cache.match(new URL('./.stretch-images-ready',location.href).href);
      const images=(await cache.keys()).filter(request=>new URL(request.url).pathname.includes('/assets/stretching/')&&new URL(request.url).pathname.toLowerCase().endsWith('.webp'));
      return !!marker&&images.length===40;
    }""",timeout=90000)

    # Comprueba la cascada CSS efectiva, no solo la presencia de reglas en el archivo.
    for width in (320, 360, 390, 430):
        page.set_viewport_size({"width":width,"height":844})
        layout=page.evaluate("""()=>{
          const nav=document.querySelector('#nav');
          const buttons=[...nav.querySelectorAll('button[data-page]')];
          const nr=nav.getBoundingClientRect();
          return {
            count:buttons.length,
            display:getComputedStyle(nav).display,
            columns:getComputedStyle(nav).gridTemplateColumns.split(' ').length,
            clientWidth:nav.clientWidth,scrollWidth:nav.scrollWidth,
            inside:buttons.every(button=>{
              const r=button.getBoundingClientRect();
              return r.left>=nr.left-1&&r.right<=nr.right+1&&r.width>0;
            })
          };
        }""")
        assert layout["count"]==7, f"Se esperan siete botones a {width}px: {layout}"
        assert layout["display"]=="grid" and layout["columns"]==7, f"La cascada CSS no aplica siete columnas a {width}px: {layout}"
        assert layout["scrollWidth"]<=layout["clientWidth"]+1 and layout["inside"], f"Navegación desbordada a {width}px: {layout}"
    page.set_viewport_size({"width":390,"height":844})

    # Simula pérdida de conexión y recarga real a través del Service Worker.
    context.set_offline(True)
    page.reload(wait_until="domcontentloaded",timeout=30000)
    expect(page.locator('#nav [data-page="home"]')).to_be_visible(timeout=30000)
    assert page.evaluate("navigator.onLine") is False
    assert page.evaluate("!!navigator.serviceWorker.controller") is True
    assert page.title()=="GYM LOG 3.016",page.title()
    page.locator('#nav [data-page="stretching"]').click()
    page.wait_for_function("""async()=>{
      const images=[...document.querySelectorAll('.gl-stretch-card img')];
      if(images.length!==40)return false;
      images.forEach(image=>image.loading='eager');
      try{await Promise.all(images.map(image=>image.decode()));return images.every(image=>image.naturalWidth>0)}
      catch{return false}
    }""",timeout=60000)
    assert not page_errors,page_errors

    print("PWA Chromium: Service Worker, shell, módulo de Estiramientos y arranque offline correctos: OK.")
    context.close()
    browser.close()
