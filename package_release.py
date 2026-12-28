from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
import json,shutil,hashlib
root=Path('/mnt/data/gymlog_v114_build')
release=Path('/mnt/data')
files=[
'.github/workflows/deploy-pages.yml','.nojekyll','CHANGELOG.md','CONTRIBUTING.md',
'GYM_LOG_v1.14_prueba.html','LICENSE','README.md','SECURITY.md',
'apple-touch-icon.png','assets-gymlog247-qr.webp','config/pro-config.json',
'data/README.md','data/ejercicios.xlsx','data/exercises-fallback.json','data/routines.json',
'doblejota-logo.png','favicon-32.png','favicon.svg','gym-log-logo.webp',
'icon-192.png','icon-512-maskable.png','icon-512.png','index.html','manifest.webmanifest','sw.js']
for f in files:assert (root/f).exists(),f
p=release/'GYM_LOG_Web_v1.14_completa.zip'
with ZipFile(p,'w',compression=ZIP_DEFLATED,compresslevel=7) as z:
 for f in files:z.write(root/f,arcname=f)
for source,target in [
('GYM_LOG_v1.14_prueba.html','GYM_LOG_v1.14_prueba.html'),
('data/ejercicios.xlsx','GYM_LOG_v1.14_catalogo_ejercicios.xlsx'),
('data/routines.json','GYM_LOG_v1.14_rutinas.json')]:shutil.copy2(root/source,release/target)
with ZipFile(p) as z:
 assert z.testzip() is None
 names=z.namelist()
 assert 'index.html' in names and 'data/routines.json' in names and 'GYM_LOG_v1.14_prueba.html' in names
 assert not any('1.13' in n for n in names)
 print('ZIP',len(names),'files',p.stat().st_size,'bytes')
 for n in names: print('   ',n)
print('RELEASE FILES')
for n in [p.name,'GYM_LOG_v1.14_prueba.html','GYM_LOG_v1.14_catalogo_ejercicios.xlsx','GYM_LOG_v1.14_rutinas.json']:
 fp=release/n;print(n,fp.stat().st_size,'SHA256',hashlib.sha256(fp.read_bytes()).hexdigest()[:20])
