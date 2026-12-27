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
    page.locator('#nav [data-page="stretching"]').click()
    expect(page.locator('.gl-stretch-card')).to_have_count(40,timeout=30000)

    # Fijar, guardar y comprobar persistencia/orden después de recargar.
    pin=page.locator('[data-stretch-pin="cuello-lateral"]')
    pin.click()
    expect(page.locator('[data-stretch-pin="cuello-lateral"]')).to_have_attribute('aria-pressed','true')
    page.reload(wait_until="domcontentloaded")
    page.locator('#nav [data-page="stretching"]').click()
    expect(page.locator('.gl-stretch-card').first().locator('strong')).to_have_text('Cuello lateral')
    expect(page.locator('[data-stretch-pin="cuello-lateral"]')).to_have_attribute('aria-pressed','true')

    # Ficha y aviso de seguridad permanente.
    page.locator('[data-stretch-open="cuello-lateral"]').first.click()
    expect(page.get_by_text('Tensión suave, sin dolor. Si duele, para.')).to_be_visible()
    expect(page.get_by_text('30 segundos por lado')).to_be_visible()

    # Temporizador unilateral: lado, pausa, reanudación y salto.
    page.locator('[data-stretch-start="cuello-lateral"]').click()
    expect(page.locator('[data-stretch-timer-card]')).to_be_visible()
    expect(page.locator('[data-stretch-timer-side]')).to_have_text('Izquierdo')
    expect(page.locator('[data-stretch-timer-digits]')).to_have_text('00:30')
    page.locator('[data-stretch-pause]').click()
    expect(page.locator('[data-stretch-timer-status]')).to_have_text('En pausa')
    page.locator('[data-stretch-pause]').click()
    expect(page.locator('[data-stretch-timer-status]')).to_have_text('En curso')
    page.locator('[data-stretch-skip]').click()
    expect(page.locator('[data-stretch-timer-status]')).to_have_text('Postura saltada')

    # Temporizador bilateral respeta los 45 segundos.
    page.locator('[data-stretch-back]').click()
    page.locator('[data-stretch-start="mariposa"]').click()
    expect(page.locator('[data-stretch-timer-digits]')).to_have_text('00:45')
    expect(page.locator('[data-stretch-timer-side]')).to_have_text('Ambos lados')

    assert not errors,errors
    print("Estiramientos Chromium: 40 fichas, favoritos persistentes, aviso de seguridad y temporizador: OK.")
    context.close()
    browser.close()
