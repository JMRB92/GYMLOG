from pathlib import Path
import re,json,base64
root=Path('/mnt/data/gymlog_v114_build')
s=(root/'index.html').read_text()
for name in ['favicon-32.png','apple-touch-icon.png','gym-log-logo.png','assets-gymlog247-qr.png','doblejota-logo.png','icon-192.png','icon-512.png','icon-512-maskable.png']:
 path=root/name
 data='data:image/png;base64,'+base64.b64encode(path.read_bytes()).decode()
 s=s.replace('"'+name+'"','"'+data+'"')
# Remove manifest reference in standalone preview; it has no external root.
s=re.sub(r'<link rel="manifest" href="manifest\.webmanifest">','',s)
cat=json.loads((root/'data/exercises-fallback.json').read_text())
routines=json.loads((root/'data/routines.json').read_text())
config=json.loads((root/'config/pro-config.json').read_text())
injected='window.__GYMLOG_CATALOG__='+json.dumps(cat,ensure_ascii=False,separators=(',',':'))+';window.__GYMLOG_ROUTINES__='+json.dumps(routines,ensure_ascii=False,separators=(',',':'))+';window.GYMLOG_PRO_PASSWORD='+json.dumps(config.get('password',''))+';'
s=s.replace('<script>\n(()=>{', '<script>'+injected+'</script>\n<script>\n(()=>{',1)
s=s.replace("if('serviceWorker' in navigator&&location.protocol!=='file:')","if(false&&'serviceWorker' in navigator&&location.protocol!=='file:')")
p=root/'GYM_LOG_v1.14_prueba.html'
p.write_text(s)
print(p,p.stat().st_size, 'embedded:',s.count('__GYMLOG_CATALOG__'))
