"""Pruebas de interfaz de Estiramientos en un contexto Chromium aislado."""
import os
from playwright.sync_api import sync_playwright, expect

BASE=os.environ.get("GYMLOG_TEST_URL","http://127.0.0.1:8765/GYMLOG/")

with sync_playwright() as playwright:
    browser=playwright.chromium.launch(headless=True)
    context=browser.new_context(viewport={"width":390,"height":844},service_workers="allow")
    page=context.new_page()
    errors=[]
    page.on("pageerror",lambda error:errors.append(str(error)))
    page.goto(BASE)
    expect(page.locator('#nav [data-page="home"]')).to_be_visible(timeout=30000)
    # La privacidad se monta después de inicializar la navegación. Esperar al
    # diálogo real evita que la carrera deje un modal interceptando el siguiente clic.
    privacy_accept=page.locator('#privacyAccept')
    privacy_accept.wait_for(state="visible",timeout=30000)
    privacy_accept.click()
    expect(privacy_accept).to_have_count(0,timeout=10000)
    page.locator('#nav [data-page="stretching"]').click()
    expect(page.locator('.gl-stretch-card')).to_have_count(40,timeout=30000)

    # Fijar, guardar y comprobar persistencia/orden después de recargar.
    pin=page.locator('[data-stretch-pin="cuello-lateral"]')
    pin.click()
    expect(page.locator('[data-stretch-pin="cuello-lateral"]')).to_have_attribute('aria-pressed','true')
    page.reload(wait_until="domcontentloaded")
    # En una recarga limpia vuelve a mostrarse el aviso; cerrarlo explícitamente
    # antes de navegar mantiene la prueba determinista sin cambiar preferencias.
    privacy_accept=page.locator('#privacyAccept')
    privacy_accept.wait_for(state="visible",timeout=30000)
    privacy_accept.click()
    expect(privacy_accept).to_have_count(0,timeout=10000)
    page.locator('#nav [data-page="stretching"]').click()
    expect(page.locator('.gl-stretch-card').first.locator('strong')).to_have_text('Cuello lateral')
    expect(page.locator('[data-stretch-pin="cuello-lateral"]')).to_have_attribute('aria-pressed','true')

    # Ficha y aviso de seguridad permanente.
    page.locator('[data-stretch-open="cuello-lateral"]').first.click()
    expect(page.get_by_text('Tensión suave, sin dolor. Si duele, para.')).to_be_visible()
    expect(page.locator('.gl-stretch-detail-image')).to_have_count(1)
    expect(page.locator('.gl-stretch-detail-image')).to_have_attribute('src','assets/stretching/01_cuello_lateral.webp')
    expect(page.get_by_text('30 segundos por lado')).to_be_visible()

    # Temporizador unilateral: lado, pausa, reanudación y salto.
    page.locator('[data-stretch-start="cuello-lateral"]').click()
    expect(page.locator('[data-stretch-timer-card]')).to_be_visible()
    expect(page.locator('[data-stretch-timer-image]')).to_have_count(1)
    expect(page.locator('.gl-stretch-detail-image')).to_have_count(0)
    expect(page.locator('[data-stretch-timer-side]')).to_have_text('Izquierdo')
    expect(page.locator('[data-stretch-timer-digits]')).to_have_text('00:30')
    expect(page.locator('[data-stretch-timer-image]')).to_have_attribute('src','assets/stretching/01_cuello_lateral.webp')
    expect(page.locator('[data-stretch-progress]')).to_be_visible()
    expect(page.locator('[data-stretch-cancel]')).to_be_visible()
    page.locator('[data-stretch-pause]').click()
    expect(page.locator('[data-stretch-timer-status]')).to_have_text('En pausa')
    page.locator('[data-stretch-skip]').click()
    expect(page.locator('[data-stretch-timer-status]')).to_have_text('En curso')
    expect(page.locator('[data-stretch-timer-side]')).to_have_text('Derecho')
    expect(page.locator('[data-stretch-timer-digits]')).to_have_text('00:30')
    page.locator('[data-stretch-skip]').click()
    expect(page.locator('[data-stretch-timer-status]')).to_have_text('Estiramiento completado')
    page.locator('[data-stretch-cancel]').click()
    expect(page.locator('[data-stretch-timer-card]')).to_have_count(0)

    # Temporizador bilateral respeta los 45 segundos.
    page.locator('[data-stretch-back]').click()
    page.locator('[data-stretch-start="mariposa"]').click()
    expect(page.locator('[data-stretch-timer-digits]')).to_have_text('00:45')
    expect(page.locator('[data-stretch-timer-side]')).to_have_text('Ambos lados')
    page.locator('[data-stretch-skip]').click()
    expect(page.locator('[data-stretch-timer-status]')).to_have_text('Estiramiento completado')
    page.locator('[data-stretch-cancel]').click()
    expect(page.locator('[data-stretch-timer-card]')).to_have_count(0)

    # Rutina encadenada: progreso, tiempo restante y salto a la siguiente postura.
    page.locator('[data-stretch-tab="routines"]').click()
    page.locator('[data-stretch-routine="cooldown-leg"]').click()
    expect(page.get_by_text('Duración calculada:')).to_be_visible()
    page.locator('[data-stretch-routine-start="cooldown-leg"]').click()
    expect(page.locator('[data-stretch-timer-title]')).to_have_text('Flexor de cadera')
    expect(page.locator('[data-stretch-timer-progress]')).to_have_text('Postura 1 de 6 · Tiempo total restante 05:30')
    expect(page.locator('[data-stretch-timer-side]')).to_have_text('Izquierdo')
    page.locator('[data-stretch-skip]').click()
    expect(page.locator('[data-stretch-timer-progress]')).to_have_text('Postura 1 de 6 · Tiempo total restante 05:00')
    expect(page.locator('[data-stretch-timer-side]')).to_have_text('Derecho')
    page.locator('[data-stretch-skip]').click()
    expect(page.locator('[data-stretch-timer-progress]')).to_have_text('Postura 2 de 6 · Tiempo total restante 04:30')
    page.locator('[data-stretch-cancel]').click()
    expect(page.locator('[data-stretch-timer-card]')).to_have_count(0)

    stored=page.evaluate("""async()=>new Promise((resolve,reject)=>{
      const req=indexedDB.open('gymlog-v2-production');
      req.onerror=()=>reject(req.error);
      req.onsuccess=()=>{
        const db=req.result,tx=db.transaction('records','readonly');
        const get=tx.objectStore('records').get('current');
        get.onsuccess=()=>{try{const value=JSON.parse(get.result.raw);db.close();resolve({sessions:value.sessions||[],library:value.library||[]})}catch(error){db.close();reject(error)}};
        get.onerror=()=>{db.close();reject(get.error)};
      };
    })""")
    assert len(stored["sessions"])==0,"Los estiramientos no deben crear entrenamientos."
    assert not any(item.get("id","").startswith("stretch-") for item in stored["library"]),"No se duplican en la biblioteca de fuerza."

    page.locator('[data-stretch-tab="catalog"]').click()
    page.set_viewport_size({"width":1280,"height":900})
    desktop_columns=page.locator('.gl-stretch-grid').evaluate("(el)=>getComputedStyle(el).gridTemplateColumns.split(' ').length")
    assert desktop_columns>=3,desktop_columns
    page.set_viewport_size({"width":390,"height":844})
    mobile_columns=page.locator('.gl-stretch-grid').evaluate("(el)=>getComputedStyle(el).gridTemplateColumns.split(' ').length")
    assert mobile_columns==2,mobile_columns

    assert not errors,errors
    print("Estiramientos Chromium: 40 fichas, favoritos persistentes, aviso, temporizador y separación de fuerza: OK.")
    context.close()
    browser.close()
