"""Real Chromium responsiveness and save-latency measurements on an isolated synthetic profile."""
import json, os, time
from datetime import datetime, timedelta, timezone
from playwright.sync_api import sync_playwright, expect

BASE=os.environ.get("GYMLOG_TEST_URL","http://127.0.0.1:8765/GYMLOG/")

def fixture():
    now=datetime.now(timezone.utc)
    sessions=[]
    for i in range(60):
        completed=(now-timedelta(days=i)).isoformat(timespec="milliseconds").replace("+00:00","Z")
        exercises=[]
        for j in range(3):
            exercises.append({
                "id":f"perf-ex-{i}-{j}","exerciseId":"tamadu-73" if j%2==0 else "tamadu-75",
                "name":"Press de pecho" if j%2==0 else "Press inclinado","variant":"Máquina",
                "metric":"reps","sets":[
                    {"id":f"perf-set-{i}-{j}-0","completed":True,"weight":40+i%20,"reps":12,"type":"normal"},
                    {"id":f"perf-set-{i}-{j}-1","completed":True,"weight":42+i%20,"reps":10,"type":"normal"},
                    {"id":f"perf-set-{i}-{j}-2","completed":True,"weight":44+i%20,"reps":8,"type":"normal"}
                ]
            })
        sessions.append({
            "id":f"perf-session-{i}","status":"completed","routineId":"perf-routine","dayId":"perf-day-1","startedAt":completed,
            "completedAt":completed,"routineNameSnapshot":"Rutina de rendimiento",
            "dayNameSnapshot":"Día 1","weightUnit":"kg","exercises":exercises
        })
    return {
        "version":1,"library":[],"routines":[{"id":"perf-routine","name":"Rutina de rendimiento","active":True,"isTemplate":False,"days":[{"id":"perf-day-1","name":"Día 1","exercises":[{"id":"perf-plan-ex-1","exerciseId":"tamadu-73","name":"Press de pecho","sets":1,"reps":"8–12","rest":60,"notes":"","variant":"Máquina","metric":"reps"}]},{"id":"perf-day-2","name":"Día 2","exercises":[{"id":"perf-plan-ex-2","exerciseId":"tamadu-75","name":"Press inclinado","sets":1,"reps":"8–12","rest":60,"notes":"","variant":"Máquina","metric":"reps"}]}]}],"sessions":sessions,
        "activeSession":None,
        "settings":{"unit":"kg","backupReminder":{"mode":"never","until":0}}
    }

def sample(page,name):
    return page.evaluate("name=>window.__GYMLOG_PERF?.samples?.[name]||{count:0,totalMs:0,maxMs:0,lastMs:0}",name)

with sync_playwright() as p:
    browser=p.chromium.launch(headless=True)
    context=browser.new_context(viewport={"width":390,"height":844},service_workers="block")
    context.add_init_script("""
      window.__GYM_EVENT_TIMINGS=[];
      try{new PerformanceObserver(list=>window.__GYM_EVENT_TIMINGS.push(...list.getEntries().map(e=>({name:e.name,duration:e.duration,processingStart:e.processingStart,processingEnd:e.processingEnd})))).observe({type:'event',buffered:true,durationThreshold:16)}catch{}
    """)
    page=context.new_page()
    page.goto(BASE+"manifest.webmanifest")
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
    })""",fixture())
    page.goto(BASE)
    expect(page.locator('#nav [data-page="home"]')).to_be_visible(timeout=30000)
    if page.locator("#privacyHide").count() and page.locator("#privacyHide").is_visible():
        page.locator("#privacyHide").click()

    t=time.perf_counter()
    page.locator('#nav [data-page="library"]').click()
    expect(page.locator("#libSearch")).to_be_visible(timeout=15000)
    library_nav_ms=(time.perf_counter()-t)*1000
    full_before=sample(page,"render:full")["count"]
    old_filter=sample(page,"filter:libSearch")["count"]
    t=time.perf_counter()
    page.locator("#libSearch").fill("press")
    page.wait_for_function("(n)=>(window.__GYMLOG_PERF?.samples?.['filter:libSearch']?.count||0)>n",arg=old_filter,timeout=5000)
    library_search_ms=(time.perf_counter()-t)*1000
    full_after=sample(page,"render:full")["count"]
    library_filter=sample(page,"filter:libSearch")
    library_panel=sample(page,"render:library-results")
    assert full_after==full_before, f"Library search triggered full render: {full_before}->{full_after}"
    assert library_panel["count"]>0, "Library results panel timing missing"

    page.locator('#nav [data-page="progress"]').click()
    page.locator('#main .gl-progress-tabs [data-prog-tab="strength"]').click()
    expect(page.locator("#glProgressSearch")).to_be_visible(timeout=15000)
    full_before=sample(page,"render:full")["count"]
    old_filter=sample(page,"filter:glProgressSearch")["count"]
    t=time.perf_counter()
    page.locator("#glProgressSearch").fill("press")
    page.wait_for_function("(n)=>(window.__GYMLOG_PERF?.samples?.['filter:glProgressSearch']?.count||0)>n",arg=old_filter,timeout=8000)
    progress_search_ms=(time.perf_counter()-t)*1000
    full_after=sample(page,"render:full")["count"]
    progress_filter=sample(page,"filter:glProgressSearch")
    progress_panel=sample(page,"render:progress-strength-panel")
    assert full_after==full_before, f"Progress search triggered full render: {full_before}->{full_after}"
    assert progress_panel["count"]>0, "Progress panel timing missing"

    t=time.perf_counter()
    page.locator('#glProgressStrengthPanel [data-prog-metric="rm"]').click()
    expect(page.locator('#glProgressStrengthPanel [data-prog-metric="rm"]')).to_have_attribute("aria-pressed","true")
    metric_button_ms=(time.perf_counter()-t)*1000

    page.locator('#nav [data-page="home"]').click()
    next_day=page.locator('[data-action="start-day"][data-fast-start="true"]')
    expect(next_day).to_be_visible(timeout=15000)
    expect(next_day).to_contain_text('Empezar siguiente día')
    expect(page.locator('.gl-next-workout')).to_contain_text('Día 2')
    t=time.perf_counter()
    next_day.click()
    weight=page.locator('[data-set-field="weight"]').first
    expect(weight).to_be_visible(timeout=15000)
    next_day_start_ms=(time.perf_counter()-t)*1000
    assert not page.locator('#adClose').is_visible(), 'Empezar siguiente día no debe bloquearse con la pantalla promocional'
    old_save=sample(page,"save")["count"]
    weight.fill("52.5")
    weight.press("Tab")
    page.wait_for_function("(n)=>(window.__GYMLOG_PERF?.samples?.save?.count||0)>n",arg=old_save,timeout=10000)
    save_metric=sample(page,"save")
    stored=page.evaluate("""async()=>{
      const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('gymlog-v2-production');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
      const value=await new Promise((resolve,reject)=>{
        const tx=db.transaction('records','readonly'),req=tx.objectStore('records').get('current');
        tx.oncomplete=()=>resolve(req.result);tx.onerror=()=>reject(tx.error);
      });
      db.close();const state=JSON.parse(value.raw);return {weight:state.activeSession.exercises[0].sets[0].weight,day:state.activeSession.dayNameSnapshot,sessionCount:state.sessions.length};
    }""")
    assert float(stored['weight'])==52.5, f"IndexedDB did not persist edited weight: {stored}"
    assert stored['day']=='Día 2', f"The next scheduled day was not selected: {stored}"
    assert stored['sessionCount']==60, f"Starting the next day duplicated or removed history: {stored}"

    metrics={
      "library_navigation_ms":round(library_nav_ms,1),
      "library_search_total_ms":round(library_search_ms,1),
      "library_filter_callback_ms":round(library_filter["lastMs"],2),
      "library_panel_render_ms":round(library_panel["lastMs"],2),
      "progress_search_total_ms":round(progress_search_ms,1),
      "progress_filter_callback_ms":round(progress_filter["lastMs"],2),
      "progress_panel_render_ms":round(progress_panel["lastMs"],2),
      "metric_button_response_ms":round(metric_button_ms,1),
      "next_workout_start_ms":round(next_day_start_ms,1),
      "indexeddb_save_ms":round(save_metric["lastMs"],2),
      "click_event_entries_over_16ms":len(page.evaluate("window.__GYM_EVENT_TIMINGS") or []),
      "full_render_count":sample(page,"render:full")["count"]
    }
    print("GYM LOG Chromium performance metrics:",json.dumps(metrics,ensure_ascii=False,sort_keys=True))
    assert library_search_ms<2500 and progress_search_ms<3000 and metric_button_ms<2000 and next_day_start_ms<2500 and save_metric["lastMs"]<2500, metrics
    assert not page.locator("#saveProblemBanner").count(), "Storage warning appeared during isolated save"
    context.close()
    browser.close()
