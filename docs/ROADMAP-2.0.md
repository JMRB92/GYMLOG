# GYM LOG 2.0 — Seguimiento de desarrollo

Base: v1.15. Rama de desarrollo aislada; no publicar en main hasta completar pruebas.
[x] = completado y comprobado; [ ] = pendiente o en curso.

- [x] 01. Definición de requisitos
- [ ] 02. Auditoría del código v1.15 (en curso)
- [ ] 03. Corrección de errores existentes (en curso: primer incremento verificado)
- [ ] 04. Almacenamiento y protección de datos (en curso: guardado persistente protegido)
- [ ] 05. Migración segura del historial y rutinas
- [ ] 06. Modularización
- [ ] 07. Rediseño de interfaz
- [ ] 08. Catálogo único sin duplicados
- [ ] 09. Traducción y revisión de ejercicios
- [ ] 10. Imágenes autorizadas y enlaces públicos a LYFTA
- [ ] 11. Fichas técnicas y anatómicas
- [ ] 12. Registro avanzado
- [ ] 13. Técnicas avanzadas
- [ ] 14. RIR y RPE
- [ ] 15. Temporizador automático y flotante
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
