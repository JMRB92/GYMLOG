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
