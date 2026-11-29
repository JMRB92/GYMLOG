# GYM LOG 2.0 — Seguimiento de desarrollo

Base: v1.15. Rama de desarrollo aislada; no publicar en main hasta completar pruebas.
[x] = completado y comprobado; [ ] = pendiente o en curso.

- [x] 01. Definición de requisitos
- [ ] 02. Auditoría del código v1.15 (en curso)
- [ ] 03. Corrección de errores existentes (en curso: primer incremento verificado)
- [ ] 04. Almacenamiento y protección de datos (en curso: IndexedDB, copias y papelera implementados; faltan pruebas reales)
- [ ] 05. Migración segura del historial y rutinas (implementada; pruebas simuladas superadas, navegador real pendiente)
- [ ] 06. Modularización
- [ ] 07. Rediseño de interfaz
- [ ] 08. Catálogo único sin duplicados
- [ ] 09. Traducción y revisión de ejercicios
- [ ] 10. Imágenes autorizadas y enlaces públicos a LYFTA
- [ ] 11. Fichas técnicas y anatómicas
- [ ] 12. Registro avanzado
- [ ] 13. Técnicas avanzadas
- [ ] 14. RIR y RPE
- [ ] 15. Temporizador automático y flotante (persistencia implementada, flotante pendiente)
- [ ] 16. Cardio y movilidad
- [ ] 17. Mapa muscular
- [ ] 18. Estadísticas avanzadas
- [ ] 19. Récords
- [ ] 20. Resúmenes compartibles
- [ ] 21. Calendario y planificación
- [ ] 22. Rutinas oficiales
- [ ] 23. Generador de rutinas
- [ ] 24. Sobrecarga progresiva
- [ ] 25. 20 calculadoras deportivas
- [ ] 26. Peso y medidas
- [ ] 27. Fotografías
- [ ] 28. Logros, objetivos y rachas
- [ ] 29. Academy
- [ ] 30. Importación de otras aplicaciones
- [ ] 31. Exportación CSV, XLSX y PDF
- [ ] 32. Modo PRO
- [ ] 33. Coach local PRO
- [ ] 34. Intercambio de rutinas y progreso por WhatsApp
- [ ] 35. Offline y PWA
- [ ] 36. Auditoría legal y privacidad
- [ ] 37. Pruebas y correcciones integrales
- [ ] 38. ZIP y HTML autónomo de prueba

## Requisitos transversales
Todo en castellano. GitHub Pages; sin cuentas, nube, telemetría ni comunidad. Mantener historial, rutinas personalizadas, ejercicios propios, ajustes y compatibilidad con archivos antiguos. Recursos propios o licenciados y enlaces externos legítimos; nunca copiar masivamente un catálogo protegido. Coach mediante archivos versionados y no sincronización remota. No publicar cambios hasta verificar migración, regresiones y funcionamiento offline.

## Auditoría inicial (estática)
- writeStored puede informar éxito aunque solo guarde en memoria temporal.
- load puede sustituir datos ilegibles por una base vacía.
- remove-set puede eliminar series completadas.
- Temporizador no persiste al recargar.
- Reordenar sesión puede alterar rutina original.
- Importación por nombre puede asociar ejercicios o rutinas incorrectamente.
- Sin papelera.
- PRO local no constituye protección criptográfica anticopia.
- Pruebas antiguas usan rutas absolutas y versiones previas.
- Calculadoras actuales: GET, TMB, IMC.
- Pendiente ejecución de pruebas de regresión; no se ha verificado todavía ninguna mejora de código.

## 2.0 alfa 1 — primer incremento
- [x] Guardado del historial exclusivamente en almacenamiento persistente, sin falso éxito por memoria temporal.
- [x] Bloqueo ante JSON dañado o estructura incompleta, sin reemplazar los datos originales.
- [x] Recuperación de datos legados en sessionStorage cuando no hay copia persistente.
- [x] Detección de cambios externos de la copia persistente antes de guardar (no equivale a bloqueo transaccional entre pestañas).
- [x] Impedir borrar la última serie completada y detectar ejercicios con series completadas antes de borrar o sustituir.
- [x] Reordenar sesión sin alterar la rutina.
- [ ] Prueba de recuperación visual, importación fallida y restablecimiento en navegador real: código modificado, pendiente de verificar.
- [ ] IndexedDB, migración transaccional, papelera, persistencia del temporizador y pruebas de regresión completas.

Pruebas: 14 comprobaciones automatizadas de sintaxis y lógica con almacenamiento simulado, repetidas sobre la versión recuperada de GitHub. Archivo: tests/storage-safety.mjs. No se ha ejecutado Playwright ni probado en dispositivos físicos. Main permanece sin modificar. El porcentaje de tareas maestras completas se mantiene en 1/38.

## 2.0 alfa 2 — segundo incremento
- [x] Lógica de revisión transaccional y rechazo de escrituras obsoletas (23 pruebas con IndexedDB simulado en conjunto).
- [x] Lógica de migración de LocalStorage a IndexedDB conservando historial, rutinas y sesión activa, sin borrar origen.
- [x] Lógica de aborto ante cuota agotada y reintento.
- [x] Lógica de cinco copias internas rotatorias y copia previa a operaciones delicadas.
- [x] Lógica de papelera y restauración de sesiones y rutinas sin duplicación.
- [x] Lógica de recuperación de temporizador activo, pausado y expirado.
- [x] Regresión de protección de series y orden independiente de la sesión.
- [ ] Pruebas reales de IndexedDB, migración, papelera, descarga, importación y temporizador en Chromium/WebKit/Firefox. No hay acceso de descarga del repositorio desde el contenedor (fallo DNS); las pruebas de esta entrega son de lógica con almacenamiento simulado, no Playwright.
- [ ] Compatibilidad de la edición HTML autónoma con IndexedDB/file://; no generar la edición final hasta validar.
- [ ] Mejorar la detección de conflictos de importación, persistencia de preferencias PRO y rollback de todas las acciones; revisar actualización PWA y migración ante cambios de origen.
- [ ] Temporizador flotante y avisos compatibles con dispositivo.

La aplicación de desarrollo utiliza IndexedDB como fuente principal; la copia anterior en LocalStorage permanece intacta. Las revisiones se almacenan en una única colección de estado en esta fase, pendiente de modularizar y separar entidades. Los botones de copia interna permiten descargar archivos compatibles con importación, pendiente de prueba visual. No se ha modificado main ni publicado una entrega. Se han repetido las 23 comprobaciones sobre el código recuperado de GitHub (tests/storage-safety.mjs). No se tacha ningún nuevo punto maestro hasta validar el flujo completo: 1/38.
