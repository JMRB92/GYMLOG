# Exportador forense de GYM LOG (solo lectura)

## Estado

Esta herramienta está en una rama de revisión. No forma parte de producción hasta que el PR se revise y se autorice su integración. No la abras todavía desde GitHub Pages.

## Restricción crítica: Service Worker 3.007

El Service Worker de producción actual intercepta las navegaciones dentro de `/GYMLOG/` y, al resolver una navegación, puede escribir `index.html` en su caché. Por ello, abrir cualquier página auxiliar dentro de ese ámbito con el Service Worker activo podría modificar Cache Storage aunque el exportador no llame a Cache Storage.

La página auxiliar no registra ni desregistra Service Workers, pero no puede detectar de forma fiable si Chrome tiene activado el bypass de red. **No se debe abrir hasta disponer de un procedimiento verificable que active el bypass antes de la navegación.** No usar la ventana instalada de la PWA.

## Datos incluidos

- IndexedDB `gymlog-v2-production`, object store `records`: se leen todos los pares clave/valor existentes. Se informa expresamente de la presencia o ausencia de `current`, `backup-0`…`backup-4`, `before-release-v3`, `backupIndex` y `release-v3-checked`.
- `localStorage.gymlog_db`.
- `sessionStorage.gymlog_db`, cuando está disponible.

La base se consulta primero con `indexedDB.databases()`. Si el navegador no ofrece ese método, el proceso se detiene sin abrir la base. Si la base no existe, no se intenta abrirla. Se abre la versión ya inventariada y, ante un evento inesperado `upgradeneeded`, se aborta.

## Operaciones de almacenamiento permitidas

- IndexedDB: `databases()`, apertura de la base ya existente, transacción `readonly`, `getAllKeys()` y `getAll()`.
- Web Storage: `getItem('gymlog_db')`.
- SHA-256 mediante Web Crypto.

No se ejecutan `put`, `add`, `delete`, `clear`, `deleteDatabase`, `setItem`, migraciones, normalizaciones, restauraciones, registros de Service Worker ni llamadas a Cache Storage.

## Salidas

1. Paquete JSON con cada registro completo, su clave, revisión, fecha y SHA-256. Los valores especiales de structured clone se representan con etiquetas explícitas.
2. Informe JSON descriptivo con recuentos por tipo y diferencias de recuentos entre pares. No ordena, recomienda ni elige una copia.

El exportador compara el inventario de bases y los valores Web Storage antes y después de la lectura. Esto detecta cambios observados durante la operación, pero no puede descartar escrituras concurrentes realizadas por otra pestaña o proceso.

## Pruebas

`node --test tests/forensic-export.test.mjs`

Las pruebas usan IndexedDB simulado y verifican transacciones readonly, ausencia de apertura cuando la base no existe o no puede inventariarse, exportación de valores, hashes y diferencias descriptivas.


## Ruta Android sin ordenador (bookmarklet de solo lectura)

Se añade `tools/forensic-bookmarklet.js` como script clásico autónomo. Puede cargarse como subrecurso desde `raw.githubusercontent.com` dentro de una pestaña normal de Chrome que ya esté en el origen de GYM LOG. No hay que navegar a una ruta auxiliar dentro de `/GYMLOG/`, por lo que se evita el disparador de navegación del Service Worker descrito arriba. El script no accede a Cache Storage ni a la API de Service Worker.

Bookmarklet a guardar en Chrome (nombre sugerido: `GYMLOG-RECUPERAR`):

```javascript
javascript:(()=>{if(location.origin!=='https://jmrb92.github.io'||!location.pathname.startsWith('/GYMLOG/')){alert('Abre GYM LOG primero en esta pestaña');return}let s=document.createElement('script');s.src='https://raw.githubusercontent.com/JMRB92/GYMLOG/7e78af8649e6178315c30f023821ebb61c697a41/tools/forensic-bookmarklet.js';s.onload=()=>s.remove();s.onerror=()=>alert('No se pudo cargar el exportador. No se ha leído ni modificado el almacenamiento.');document.head.append(s)})();
```

Condición previa obligatoria: solo es seguro si ya existe una pestaña normal de Chrome, del perfil original, con GYM LOG cargada desde antes. No abras ahora la URL de GYM LOG en una pestaña nueva: el Service Worker 3.007 intercepta esa navegación y escribe en Cache Storage. Si no tienes una pestaña ya abierta, detente; con solo Android no hay una forma verificada de activar el bypass del Service Worker antes de abrirla. Si sí tienes esa pestaña ya abierta, crea un marcador de cualquier página, edítalo y sustituye su URL por el bookmarklet completo anterior; vuelve a la pestaña GYM LOG, toca la barra de direcciones, escribe `GYMLOG-RECUPERAR` y selecciona la sugerencia del marcador (no lo abras desde la lista de marcadores). Chrome Android ejecuta bookmarklets desde la sugerencia de autocompletado conservando el contexto de la página. No funciona desde la ventana standalone de la PWA porque no tiene barra de direcciones. La pestaña ya abierta y la PWA instalada comparten el almacenamiento del perfil Chrome en Android; no cambies de perfil.

El script exige origen/ruta correctos, `indexedDB.databases()` y Web Crypto; si falta cualquiera, se detiene antes de abrir la base. Lee todos los registros en transacción `readonly`, lee `gymlog_db` de local/session storage y descarga un paquete y un informe JSON. El script no modifica IndexedDB, Web Storage, Cache Storage ni Service Workers. La descarga crea archivos en Descargas, fuera del almacenamiento de GYM LOG. No cerrar ni borrar la pestaña ni los datos hasta confirmar que los dos archivos se han descargado.

Limitaciones: el script remoto necesita conexión a internet y que Chrome permita cargar scripts desde raw.githubusercontent.com. La política CSP del documento podría bloquearlo; en ese caso se detiene sin fallback inseguro. No abrir la página `tools/forensic-export.html` mientras el Service Worker siga activo.
