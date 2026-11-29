from pathlib import Path
import re,json,base64
root=Path(__file__).resolve().parent
s=(root/'index.html').read_text(encoding='utf-8')
for css in ['css/base.css','css/ui.css']:
 s=s.replace('<link rel="stylesheet" href="'+css+'">','<style>'+(root/css).read_text(encoding='utf-8')+'</style>')
s=s.replace('<script src="js/ui.js"></script>','<script data-module="ui">'+(root/'js/ui.js').read_text(encoding='utf-8')+'</script>')
s=s.replace('<script src="js/catalog.js"></script>','<script data-module="catalog">'+(root/'js/catalog.js').read_text(encoding='utf-8')+'</script>')
s=s.replace('<script src="js/training.js"></script>','<script data-module="training">'+(root/'js/training.js').read_text(encoding='utf-8')+'</script>')
s=s.replace('<script src="js/muscle.js"></script>','<script data-module="muscle">'+(root/'js/muscle.js').read_text(encoding='utf-8')+'</script>')
s=s.replace('<script src="js/stats.js"></script>','<script data-module="stats">'+(root/'js/stats.js').read_text(encoding='utf-8')+'</script>')
s=s.replace('<script src="js/planning.js"></script>','<script data-module="planning">'+(root/'js/planning.js').read_text(encoding='utf-8')+'</script>')
s=s.replace('<script src="js/calculators.js"></script>','<script data-module="calculators">'+(root/'js/calculators.js').read_text(encoding='utf-8')+'</script>')
s=s.replace('<script src="js/personal.js"></script>','<script data-module="personal">'+(root/'js/personal.js').read_text(encoding='utf-8')+'</script>')
s=s.replace('<script src="js/exchange.js"></script>','<script data-module="exchange">'+(root/'js/exchange.js').read_text(encoding='utf-8')+'</script>')
s=s.replace('<script src="js/coach.js"></script>','<script data-module="coach">'+(root/'js/coach.js').read_text(encoding='utf-8')+'</script>')
s=s.replace('<script src="js/privacy.js"></script>','<script data-module="privacy">'+(root/'js/privacy.js').read_text(encoding='utf-8')+'</script>')
for name in ['favicon-32.png','apple-touch-icon.png','gym-log-logo.png','assets-gymlog247-qr.png','doblejota-logo.png','icon-192.png','icon-512.png','icon-512-maskable.png']:
 path=root/name
 data='data:image/png;base64,'+base64.b64encode(path.read_bytes()).decode()
 s=s.replace('"'+name+'"','"'+data+'"')
# Remove manifest reference in standalone preview; it has no external root.
s=re.sub(r'<link rel="manifest" href="manifest\.webmanifest">','',s)
cat=json.loads((root/'data/exercises-fallback.json').read_text())
master=json.loads((root/'data/exercises-master.json').read_text())
routines=json.loads((root/'data/routines.json').read_text())
config=json.loads((root/'config/pro-config.json').read_text())

assets={p.relative_to(root).as_posix(): 'data:image/svg+xml;base64,'+base64.b64encode(p.read_bytes()).decode() for p in (root/'assets/exercises').glob('*.svg')}
injected='window.__GYMLOG_ASSETS__='+json.dumps(assets,ensure_ascii=False,separators=(',',':'))+';window.__GYMLOG_MASTER__='+json.dumps(master,ensure_ascii=False,separators=(',',':'))+';window.__GYMLOG_CATALOG__='+json.dumps(cat,ensure_ascii=False,separators=(',',':'))+';window.__GYMLOG_ROUTINES__='+json.dumps(routines,ensure_ascii=False,separators=(',',':'))+';window.GYMLOG_PRO_PASSWORD='+json.dumps(config.get('password',''))+';'
s=s.replace('<script>\n(()=>{', '<script>'+injected+'</script>\n<script>\n(()=>{',1)
s=s.replace("if('serviceWorker' in navigator&&location.protocol!=='file:')","if(false&&'serviceWorker' in navigator&&location.protocol!=='file:')")
p=root/'GYM_LOG_v2.0_alfa13_prueba.html'
p.write_text(s)
print(p,p.stat().st_size, 'embedded:',s.count('__GYMLOG_CATALOG__'))
