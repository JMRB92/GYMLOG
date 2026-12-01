# GYM LOG 2.0 — Seguimiento de desarrollo

Base: v1.15. Rama de desarrollo aislada; no publicar en main hasta completar pruebas.
[x] = completado y comprobado; [ ] = pendiente o en curso.

- [x] 01. Definición de requisitos
- [ ] 02. Auditoría del código v1.15 (en curso)
- [ ] 03. Corrección de errores existentes (Alfa 12: series vacías, orden inverso de rondas, conflictos de importación, validación de estructura; quedan auditorías)
- [ ] 04. Almacenamiento y protección de datos — Copia cifrada AES-256-GCM/PBKDF2, copia sin fotos y restauración en Chromium verificadas; cifrado de base local y migración exhaustiva pendientes.
- [ ] 05. Migración segura del historial — Se conserva la migración existente y todas las regresiones. Faltan copias reales de todas las versiones, pruebas de sustitución y referencias ambiguas.
- [ ] 06. Modularización (CSS, interfaz, catálogo y motor de series separados; resto pendiente)
- [ ] 07. Rediseño de interfaz (en curso: navegación, portada y temas implementados)
- [ ] 08. Catálogo único sin duplicados (350 seleccionables, 3 archivados; 14 pares ambiguos conservados hasta obtener evidencia)
- [ ] 09. Traducción y revisión de ejercicios (353 fichas iniciales redactadas; validación lingüística y de variantes pendiente)
- [ ] 10. Imágenes autorizadas y enlaces públicos a LYFTA (15 esquemas declarados propios; carga remota bloqueada, autorización y revisión visual pendientes)
- [ ] 11. Fichas técnicas y anatómicas (350 fichas iniciales, 12 ampliadas con errores frecuentes y alternativas; revisión independiente pendiente)
- [ ] 12. Registro avanzado — Entrenamiento libre reanudable y registro retrospectivo con series reales verificados; faltan edición de historial y sustitución permanente con aceptación completa.
- [ ] 13. Técnicas avanzadas (descansos internos y orden inverso de rondas verificados; faltan planificación y pruebas adicionales)
- [x] 14. RIR y RPE: valores reales y objetivo de rutina, límites, fallo, persistencia y transferencia Coach verificados en Chromium y lógica.
- [ ] 15. Temporizador automático y flotante — Validación de segundos enteros 1–3600 y rollback en cambios; avisos sonoros y otros navegadores pendientes.
- [ ] 16. Cardio y movilidad — Validación de duración positiva entera, distancia, resistencia, inclinación y técnicas compatibles; faltan más modalidades, asistencia y edición.
- [ ] 17. Mapa muscular (recuento, frecuencia y fecha última por periodo; esquema pendiente de refinamiento)
- [ ] 18. Estadísticas avanzadas (gráfica temporal diaria y unidades separadas; faltan más gráficas y casos límite)
- [ ] 19. Récords (avisos tras guardado, mejora respecto a marca previa y unidad conocida; pruebas de lógica superadas; faltan marcas adicionales y prueba de aviso real)
- [ ] 20. Resúmenes compartibles (TXT y PNG verificados; PDF y periodos pendientes)
- [ ] 21. Calendario y planificación (agenda, navegación, descansos y cambios de fecha verificados; faltan estados parciales y edición avanzada)
- [ ] 22. Rutinas oficiales (12 plantillas, todas las 218 referencias comprobadas; revisión deportiva y ampliación pendientes)
- [ ] 23. Generador de rutinas (objetivo, equipo y experiencia iniciales; faltan restricciones, prioridades y más configuraciones)
- [ ] 24. Sobrecarga progresiva (sugerencias desde historial comparable; faltan rangos personalizados, análisis de varias sesiones y prueba de interfaz)
- [ ] 25. 20 calculadoras deportivas — 20 disponibles; las 17 nuevas tienen pruebas numéricas y las 3 heredadas se han verificado por interfaz, incluidos tres modelos TMB, edad y unidades. Falta baremo poblacional fiable de fuerza y revisión completa de referencias.
- [x] 26. Peso y medidas: 12 campos opcionales, edición y borrado, gráfica temporal, masa libre de grasa estimada, objetivo y media semanal; recuperación de copia y navegador verificados.
- [ ] 27. Fotografías de evolución — Comparación y recuperación probadas; copias cifradas y sin fotos verificadas; limpieza de fotos en copias internas verificada. Base local sin cifrar y copias descargadas no modificables.
- [ ] 28. Logros, objetivos y rachas (objetivo semanal, racha sin penalizar descansos y logros por sesiones; falta ampliar objetivos)
- [ ] 29. Academy (10 artículos iniciales propios; revisión bibliográfica y ampliación pendientes)
- [ ] 30. Importación de otras aplicaciones — Hevy/Strong inicial, detección de conflictos y regresión superadas; faltan archivos externos reales variados y resolución manual.
- [x] 31. Exportación CSV, Excel y PDF — CSV, Excel XLSX y PDF de entrenamientos, rutinas, estadísticas, medidas, récords e informes individuales Coach; 18 combinaciones de ámbito/formato comprobadas mediante descargas, contenido y lectores independientes; privacidad de fotos e informes verificada en lógica.
- [ ] 32. Modo PRO (desactivación y reactivación con datos intactos en Chromium; distribución definitiva de funciones pendiente)
- [ ] 33. Coach local PRO (informes con conflictos rechazados, flujo de ida y vuelta verificado; cifrado, comparativas, edición y archivo pendientes)
- [ ] 34. Intercambio de rutinas y progreso por WhatsApp (archivos .gymroutine/.gymprogress y descarga alternativa verificadas; compartir directamente en dispositivo real pendiente)
- [ ] 35. Offline y PWA (caché versionada sin activación forzada, arranque offline real en Chromium; actualización entre versiones, instalación y otros navegadores pendientes)
- [ ] 36. Auditoría legal y privacidad — Cifrado opcional de archivos y exportación selectiva con confirmaciones; pendiente auditoría de red, cifrado en reposo, medios y LYFTA.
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

## 2.0 alfa 3 — interfaz y validación
- [x] Corrección del selector de navegación que trataba un único elemento como lista (verificación estática).
- [x] Separación de CSS base, CSS de interfaz y componentes JS de presentación.
- [x] Cinco destinos de navegación; acceso a historial, calculadoras, temporizador y ajustes conservado (pruebas de lógica y marcado).
- [x] Resumen semanal calculado a partir de sesiones completadas, sin valores ficticios (pruebas de lógica).
- [x] Preferencias de tema claro, oscuro y automático (validación de valores; persistencia y aspecto visual pendientes de prueba de navegador).
- [x] Manifiesto y caché actualizados para los nuevos recursos; generador HTML ajustado a las rutas relativas y recursos separados (prueba de integración pendiente).
- [x] 23 pruebas de almacenamiento simuladas y cinco de lógica/estructura de interfaz superadas sobre archivos recuperados del repositorio.
- [x] Validación de integración Chromium en GitHub Actions: arranque, navegación, migración de datos de prueba, conservación de copia legada, tema y persistencia, papelera/restauración, temporizador persistente y datos corruptos. Ejecución exitosa https://github.com/JMRB92/GYMLOG/actions/runs/46261835989 sobre 34b049d1aa93e587c30cfcffb44626c01719b350; registro confirma 23 pruebas de almacenamiento, cinco de interfaz y script browser_alfa3.py.
- [ ] Ampliar casos reales de cuota, importación de copias, conflictos simultáneos, sesión activa durante migración, versiones históricas, Firefox/WebKit y dispositivos. La descarga directa y navegación local del contenedor están bloqueadas; CI permitió validar Chromium.
- [ ] Completar modularización de negocio, temas de todas las pantallas, revisión visual y accesibilidad, pruebas de PWA y regresión en navegador. No publicar.

Estado: 1/38 tareas maestras verificadas; 7 en desarrollo/validación (02,03,04,05,06,07,15), 30 sin iniciar. No se cierran aún los módulos completos. Main intacta.

## Alfa 4 — catálogo maestro inicial
- [x] Verificación de lógica: 247 registros, 235 IDs antiguos, 12 nuevos, 30 fichas iniciales y 95 posiciones oficiales. Siete pruebas de catálogo superadas; 35 comprobaciones en total (23 almacenamiento + 5 interfaz + 7 catálogo). CI de la primera integración del catálogo: https://github.com/JMRB92/GYMLOG/actions/runs/46267176723 .
- [ ] Resolver individualmente los 20 pares candidatos de duplicidad; no se ha fusionado ningún registro ambiguo.
- [ ] Revisar licencias y correspondencia gráfica; se conservan 7 recursos declarados propios y no se muestran imágenes externas oficiales pendientes de autorización.
- [ ] Enlaces públicos a LYFTA y revisión técnica del catálogo restante.

- [x] Temporizador flotante, pausa, ampliación de 15 segundos, persistencia y acceso desde otras pantallas; integración Chromium superada. El buscador inglés y la ficha anatómica inicial también pasan. Ejecución: https://github.com/JMRB92/GYMLOG/actions/runs/46267295380 .
- [ ] Completar avisos sonoros compatibles, cierre del panel, pruebas móviles reales y gestión de descanso en técnicas avanzadas.

- [x] Prueba Chromium ampliada con sesión activa legada, conflicto real entre dos pestañas y descarga de cambios no guardados superada: https://github.com/JMRB92/GYMLOG/actions/runs/46267417848 .

Estado maestro Alfa 4: 1/38 verificadas; 11 en desarrollo/validación (02–11, 15); 26 pendientes. No se ha publicado ni modificado main.

## Alfa 5 — revisión técnica y equivalencias
- [x] Validación de estructura y lógica: 276 registros, 273 seleccionables, tres alias archivados sin eliminar IDs históricos; 20 pares revisados (3 equivalencias de nombre, 3 variantes distintas, 14 ambiguas).
- [x] Validación automatizada de cobertura: 109 fichas técnicas iniciales, 95 posiciones de las tres rutinas cubiertas por 53 referencias únicas. Pendiente revisión técnica independiente.
- [ ] Ocho URLs públicas LYFTA localizadas; registro de revisión no activo por condiciones de enlace y verificación visual pendiente. Sin copiar material externo.
- [x] Ocultación del panel flotante: prueba Chromium superada en ejecución https://github.com/JMRB92/GYMLOG/actions/runs/46268254440 . Protección de referencias de papelera implementada; cobertura de casos límite pendiente.
- [ ] Ampliación a 350, ilustraciones propias nuevas, fuentes técnicas, revisión de variantes y compatibilidad restante.

- [x] 29 nuevas variantes propias; 39 pruebas de lógica superadas (23 almacenamiento, 5 interfaz, 11 catálogo). Dos SVG nuevos propios; cargado y revisión visual aún pendientes de confirmación de CI y revisión humana.

- [ ] Validar en Chromium carga de SVG original y búsqueda de alias archivado; generador autónomo pendiente de prueba. Estado maestro: 1/38 verificadas, 11 en curso, 26 pendientes. No se publica main.

- [x] Regresión Chromium de Alfa 5 con los 276 registros superada: https://github.com/JMRB92/GYMLOG/actions/runs/46268468953 .
La prueba adicional de carga de SVG y alias archivado queda in_progress al cierre; no contabilizar como superada. https://github.com/JMRB92/GYMLOG/actions/runs/46268555122

## Alfa 6 — motor de entrenamiento inicial
- [x] Confirmada ejecución anterior de carga SVG y alias archivado: https://github.com/JMRB92/GYMLOG/actions/runs/46268555122 .
- [x] Motor de series independiente: 11 pruebas unitarias superadas. Chromium comprueba configuración de dropset, RIR/RPE, superserie, descanso tras ambos ejercicios, recuperación de sesión y guardado histórico. https://github.com/JMRB92/GYMLOG/actions/runs/46269540087 .
- [x] Persistencia histórica de técnicas verificada. Lógica de recuento separado de calentamiento y reducciones de dropset superada.
- [ ] Validación visual de las gráficas y eje dinámico; más pruebas de copia de series y calentamiento en navegador.
- [ ] Completar técnicas restantes, objetivos de esfuerzo, descansos especiales, pruebas de errores y revisiones de catálogo.

- [x] Lote Alfa 6: 35 ejercicios nuevos y 39 fichas antiguas ampliadas; 311 registros / 308 seleccionables / 183 fichas iniciales. Sin eliminar IDs ni añadir material externo. 50 pruebas de lógica y regresión Chromium superadas: https://github.com/JMRB92/GYMLOG/actions/runs/46269790797 .

Estado maestro Alfa 6: 1/38 verificadas, 16 en desarrollo/validación (02–15, 18, 36), 21 pendientes. Los 14 pares ambiguos permanecen separados. Enlaces LYFTA desactivados, nueve ilustraciones propias declaradas. Faltan 42 ejercicios seleccionables para el objetivo de 350, revisión técnica independiente, nuevas técnicas (triseries, gigantes, rest-pause, cluster, negativas, unilateral), objetivos RIR/RPE, reglas de secuencia de superseries, validación de gráficas, otros navegadores y dispositivos físicos. No se publica main.

## Alfa 7 — catálogo
- [x] Objetivo numérico de 350 ejercicios seleccionables alcanzado (353 registros, 3 archivados), 225 fichas iniciales y 235 IDs antiguos conservados. CI catálogo superada: https://github.com/JMRB92/GYMLOG/actions/runs/46270407230 . Revisión técnica independiente y duplicados ambiguos pendientes.

- [x] Lógica de rest-pause, cluster, negativas, unilateral, triserie y gigante de 4, objetivos de esfuerzo y orden de rondas comprobada. La prueba Chromium de la ejecución 46270838119 pasó el registro de técnicas, secuencia y persistencia de cardio/movilidad antes de fallar en un clic SVG.

- [x] Registro básico de duración, distancia, resistencia e inclinación; lógica de métricas y persistencia de duración/distancia/inclinación comprobadas. Pendientes pruebas completas del selector de rutina, ritmo, velocidad y estadísticas.

- [x] Lógica de mapa muscular por periodo, series directas e indirectas y desconocidas comprobada; interfaz en validación.

- [x] Dos esquemas SVG originales adicionales incorporados y registrados; validación de catálogo y correspondencia de rutas superada. Revisión visual y carga individual pendientes.

- [x] Regresión intermedia con técnicas, cardio y mapa: https://github.com/JMRB92/GYMLOG/actions/runs/46270711357 . 57 comprobaciones de lógica (23 almacenamiento, 5 interfaz, 11 catálogo, 16 entrenamiento, 2 mapa). El primer CI falló por selector de superserie duplicado; corregido en la ejecución siguiente.
- [x] Regresión de escala gráfica, lógica de triseries y flujos de técnicas/cardio/mapa de Alfa 7 superada en Chromium.

- [x] Corrección del clic en SVG bilateral verificada en Chromium: https://github.com/JMRB92/GYMLOG/actions/runs/46271030874 .

Resultado Alfa 7: 58/58 comprobaciones de lógica ejecutadas sobre el código de la rama (23 almacenamiento, 5 interfaz, 11 catálogo, 17 entrenamiento, 2 mapa). Última integración Chromium: in_progress — https://github.com/JMRB92/GYMLOG/actions/runs/46271030874 . 353 registros, 350 seleccionables, 225 fichas iniciales (222 seleccionables y 3 archivadas); 128 fichas seleccionables pendientes. 11 ilustraciones declaradas propias. Objetivos de planificación implementados, edición completa de rutina pendiente de pruebas. Rest-pause/cluster guardan bloques, su agregación estadística y temporizador interno pendientes; faltan más pruebas de series negativas/unilaterales y gráficos. 14 pares ambiguos y autorización LYFTA pendientes. Estado maestro: 1/38 verificadas, 18 en desarrollo/validación (02–18 y 36), 19 pendientes; main intacta.

## Alfa 8
- [x] Validación final Alfa 7 superada: https://github.com/JMRB92/GYMLOG/actions/runs/46271030874 .
- [x] Seis pruebas de lógica de estadísticas, récords, comparación, resumen y agenda superadas; regresión anterior en Chromium: https://github.com/JMRB92/GYMLOG/actions/runs/46271521902 . Flujos de usuario nuevos sujetos a validación ampliada.

- [x] Alfa 8: 40 fichas históricas ampliadas, total 265, de ellas 262 seleccionables. Sin modificar IDs ni añadir medios externos. Regresión superada: https://github.com/JMRB92/GYMLOG/actions/runs/46271628561 .

- [x] Lógica de frecuencia y última fecha muscular superada.
- [ ] Validación ampliada de mapa, temporizador manual por bloque, bloqueo de cambio de unidad durante sesión activa, agenda y resumen. Implementados; no cerrar hasta verificar cada flujo.

- [x] Integración Chromium ampliada: estadísticas, récords, descarga TXT y persistencia/eliminación de agenda verificadas: https://github.com/JMRB92/GYMLOG/actions/runs/46271725325 . Pruebas específicas de botón de pausa y edición de rutina aún pendientes.

Estado Alfa 8: 65/65 comprobaciones de lógica ejecutadas sobre el código remoto (23 almacenamiento, 5 interfaz, 11 catálogo, 17 entrenamiento, 3 mapa, 6 estadísticas). 350 seleccionables, 265 fichas técnicas iniciales (262 seleccionables; faltan 88), 11 ilustraciones declaradas propias, 235 IDs antiguos y 95 posiciones oficiales conservados. Estado maestro 1/38 verificadas, 21 en curso (02–21 y 36), 16 pendientes. Las estadísticas nuevas separan unidades históricas desconocidas, kg y lb; quedan pendientes la gráfica antigua y la precarga de pesos tras cambio de unidad, además de edición completa de rutinas/agenda, ritmo/velocidad, imágenes compartibles, récords adicionales, revisión técnica independiente, otros navegadores y autorización LYFTA. No se publica main.

## Alfa 9
- [x] 88 fichas iniciales restantes redactadas y validadas estructuralmente: 353 registros, 350 seleccionables, tres archivados; 235 IDs legados conservados. Regresión https://github.com/JMRB92/GYMLOG/actions/runs/46272526230 .
- [x] Cuatro rutinas oficiales nuevas en el fichero, conservando las tres anteriores; 155 posiciones totales, 95 históricas. Pruebas de referencias y lógica superadas. Revisión deportiva y de la interfaz pendiente de cierre maestro.
- [x] 14 calculadoras adicionales con 15 pruebas numéricas y de validación; regresión https://github.com/JMRB92/GYMLOG/actions/runs/46272664048 .
- [x] Lógica de precarga con unidades conocidas, avisos de mejora, ritmo/velocidad y mes bisiesto; pruebas superadas en la ejecución anterior.
- [ ] Validar correcciones adicionales de unidades en detalle/copia y ritmo con distancia parcial; comprobar aviso real, temporizador interno y edición de rutina.
- [x] Prueba integral Alfa 9 de generador, progresión, calculadoras, calendario y firma PNG superada: https://github.com/JMRB92/GYMLOG/actions/runs/46272850419 .
- [ ] Completar tres calculadoras restantes (nivel de fuerza con referencias, comparación de ejercicios y estimación de grasa), estadísticas temporales, calendario completo, progresión desde historial, revisión anatómica independiente y autorización LYFTA. Sin publicación.

Estado: 85 pruebas de lógica superadas en CI de 46272664048 (23 almacenamiento, 5 interfaz, 11 catálogo, 17 entrenamiento, 3 mapa, 9 estadísticas, 2 planificación, 15 calculadoras). Maestro 1/38 verificadas, 25 en curso (02–25 y 36), 12 pendientes. No tachar módulos completos mientras falten criterios de aceptación. 11 ilustraciones propias declaradas y 14 pares ambiguos permanecen pendientes.

## Alfa 10
- [x] Cierre de la regresión pendiente Alfa 9, incluida firma PNG: https://github.com/JMRB92/GYMLOG/actions/runs/46272903762 .
- [x] Añadidas tres herramientas: fuerza relativa frente a objetivo personal (no baremo poblacional), comparación aritmética (no equivalencias), grasa estimada Deurenberg (PMID 2043597). 20 herramientas disponibles; 17 nuevas con 19 pruebas de calculadoras. Falta validar exhaustivamente las tres heredadas.
- [x] Tres rutinas oficiales nuevas (mancuernas, calistenia y TRX). Total 10 rutinas y 200 posiciones, 95 originales conservadas. Generador con equipo, objetivo y experiencia, sugerencia histórica con unidad y variante coincidentes: lógica y regresión superadas https://github.com/JMRB92/GYMLOG/actions/runs/46276446008 .
- [x] Medidas, foto comprimida local y recuperación tras recarga, objetivo semanal, cinco artículos Academy, descanso y cambio de fecha comprobados en Chromium: https://github.com/JMRB92/GYMLOG/actions/runs/46276558766 .
- [x] Lógica de gráfica temporal diaria y estados de agenda comprobada.
- [ ] Validación de importación personal y avisos al descargar copias con fotografías. Cambio fa908ed80f64c3f766fbc6b0773449c5c903f1c4; CI completed / success — https://api.github.com/repos/JMRB92/GYMLOG/actions/runs/46276632524. Falta prueba específica de importación y recuperación de fotos.
- [ ] Comparación visual de fotos, cifrado opcional, gráficas de medidas, ampliar Academy, revisar fuentes, eliminar fotos también de copias según elección explícita, ampliar objetivos y estadísticas, validar progresión en pantalla y los temporizadores pendientes.

Estado maestro Alfa 10: 1/38 verificadas, 29 en curso (02–29 y 36), 8 pendientes. 97 pruebas de lógica (23 almacenamiento + 74 Node), CI Chromium superada en 46276558766. El límite inicial es 30 fotos comprimidas en la base local; copias completas e internas pueden incluirlas, sin cifrar. No se toca main. Pendientes 14 pares ambiguos, revisión anatómica, autorización LYFTA y pruebas multinavegador.

## Alfa 11
- [x] Cierre de la regresión de Alfa 10: https://github.com/JMRB92/GYMLOG/actions/runs/46276714618 .
- [x] Adaptadores CSV iniciales Hevy/Strong, unidades explícitas Strong, validación de filas y deduplicación; Hevy importado dos veces en Chromium sin duplicar la sesión. Strong probado con fixture sintético. No se reconstruyen automáticamente dropsets externos; se conserva el tipo original. Fuentes: https://help.hevyapp.com/hc/en-us/articles/43708290987415-Exporting-Your-Data-from-Hevy y https://github.com/smyrick/sugarwod-to-hevy/blob/main/docs/STRONG_FORMAT.md .
- [x] Descargas CSV (texto y protección básica frente a fórmulas), XLSX (ZIP válido, contenido XML leído) y PDF (firma comprobada) en Chromium. Exportación de sesiones, sin fotos ni medidas. Pendiente lectura independiente del PDF y más ámbitos de exportación.
- [x] Gráfica de nueve medidas y comparación de dos fotos en navegador; copia completa, eliminación local y restauración por fusión verificadas. No se cifra la base ni las copias; límite provisional de 30 fotos.
- [x] Dos rutinas adicionales (fuerza básica y sesiones breves), 12 plantillas / 218 posiciones; regresión de referencias y número de plantillas superada. Diez artículos Academy visibles.
- [x] Coach: alta de alias PRO, envío de asignación, importación gratuita en otro contexto, entrenamiento real, exportación de progreso filtrado, doble importación del informe sin duplicar. Informes separados del historial del entrenador. Validación de ID, fecha, versión y conflicto de deportista, fusión de copias probada en lógica. Sin compartir fotos ni medidas en archivos Coach.
- [x] Arranque offline real con service worker instalado y acceso a Academy e intercambio; caché versionada y sin skipWaiting forzado.
- [x] 106 pruebas de lógica (23 almacenamiento + 83 Node), Chromium ampliado superado: https://github.com/JMRB92/GYMLOG/actions/runs/46287419605 . Dos ejecuciones previas fallaron al intentar acceder a Coach PRO sin firma de activación en el fixture; la prueba se corrigió usando el formulario real.
- [ ] Validar Strong con archivos reales de distintos dispositivos e idiomas, previsualización detallada, conflictos de sesiones modificadas, unidades y formatos externos adicionales; revisión de exportación PDF mediante lector, Excel con otras aplicaciones y exportación de medidas/rutinas/estadísticas.
- [ ] Coach: cifrado opcional, edición de perfiles, archivado, informes comparativos, revisiones y prueba de actualización de rutina/activación y desactivación PRO en navegador. IDs de archivos restringidos a caracteres seguros; algunas rutinas legadas con referencias no canónicas pueden requerir mapeo. PRO local no es autenticación segura ni los archivos prueban identidad. Prueba real de WhatsApp no realizada; la hoja de compartir nativa depende del dispositivo y se ofrece descarga alternativa.
- [ ] Completar temporizadores, avisos PR, objetivos RIR/RPE en rutinas, análisis de progresión, catálogo anatómico independiente, 14 duplicidades ambiguas, ilustraciones y permisos LYFTA. Gráfica corporal inicial por orden de registros, no por intervalo temporal proporcional. Revisar 12 rutinas y fuentes Academy.
- [ ] Pruebas de actualización offline entre versiones, almacenamiento persistente, recuperación de datos, navegadores/dispositivos físicos, HTML autónomo y auditoría integral. No publicar main.

Estado maestro Alfa 11: 1/38 verificadas, 35 en desarrollo/validación (02–36), 2 pendientes de cierre final (37–38). Todos los módulos funcionales tienen una implementación inicial; no equivale a completarlos. Próximo incremento: cerrar criterios de aceptación en lugar de ampliar indiscriminadamente.

## Alfa 12 — cierre de criterios
- [x] Regresión Alfa 11 confirmada: https://github.com/JMRB92/GYMLOG/actions/runs/46287627012 .
- [x] Series normales requieren repeticiones positivas enteras; permiten peso vacío para peso corporal. Orden inverso para desmarcar superseries. Conflictos CSV/Coach detectados sin sobrescribir. Validación de estructuras y escape de IDs en HTML, bloqueo de medios remotos heredados y límite de importación de copia de 80 MB. Regresión https://github.com/JMRB92/GYMLOG/actions/runs/46287968650 . Seis comprobaciones adicionales de lógica ejecutadas directamente sobre safeMediaUrl/validateGymData (URLs remotas, SVG local, traversal, estructura nula, ejercicio nulo y IDs duplicados); no forman parte del total CI.
- [x] Edición corporal con ID conservado, 12 campos, gráfica con fechas proporcionales, objetivo personal, media semanal y masa libre de grasa estimada a partir de peso y grasa introducida. No se confunde masa libre de grasa con masa muscular.
- [x] RIR/RPE objetivos editados en rutina y transferidos a deportista sin PRO; esfuerzo real distinto conservado en informe. Descansos internos de rest-pause y cluster verificados. Desactivación y reactivación PRO conserva informes y perfiles.
- [x] Descargas XLSX y PDF abiertas con openpyxl y pypdf, respectivamente; contenido básico comprobado. Dos ejecuciones anteriores fallaron por el nombre temporal sin extensión, corregido abriendo bytes del XLSX.
- [x] Doce fichas ampliadas con errores frecuentes y alternativas; 4 SVG propios nuevos. Total 15 esquemas declarados, 350 seleccionables, 235 IDs legados, 218 referencias de las 12 plantillas verificadas. No se da por revisada la anatomía ni se fusionan pares ambiguos sin evidencia.
- [x] CI final de código: 115 pruebas de lógica (23 almacenamiento + 92 Node) y regresión Chromium ampliada superadas: https://github.com/JMRB92/GYMLOG/actions/runs/46288361342 .
- [ ] Cifrado opcional, formatos reales externos, auditoría de red en navegador, restauración exhaustiva, revisión visual/anatómica y validación multinavegador; consultar matriz de aceptación.

Estado maestro Alfa 12: 3/38 cerradas (01,14,26), 33 en curso, 2 pendientes finales. No publicar main. Las pruebas de lógica y navegador no acreditan revisión profesional de contenido ni uso real de WhatsApp.

## Alfa 13 — cierre de exportaciones y protección de copias
- [x] 118 pruebas de lógica y regresión inicial, cifrado local de archivos AES-256-GCM, PBKDF2-SHA256 600.000 iteraciones, sal e IV aleatorios, contraseña incorrecta y alteración rechazadas, copia sin fotografías: https://github.com/JMRB92/GYMLOG/actions/runs/46289455722 .
- [x] 119 pruebas y aceptación de copia cifrada, restauración de fotografías, copia sin fotos, tres calculadoras heredadas, tres fórmulas TMB, edad y unidades, exportaciones de rutinas/estadísticas/medidas y validación de cardio/temporizador: https://github.com/JMRB92/GYMLOG/actions/runs/46289574371 .
- [x] 120 pruebas y exportación de récords personales e informes Coach por deportista. Seis ámbitos por tres formatos (18 combinaciones) comprobados en navegador: https://github.com/JMRB92/GYMLOG/actions/runs/46289834345 . Cierra la tarea 31.
- [x] 121 pruebas de lógica (23 almacenamiento + 98 Node), entrenamiento libre reanudable y registro retrospectivo real sin alterar rutinas ni inventar duración: https://github.com/JMRB92/GYMLOG/actions/runs/46289937456 . El primer intento de commit falló; el posterior se guardó correctamente.
- [x] Limpieza selectiva de fotos en las cinco copias internas existentes sin alterar las fotos ni sesiones actuales; regresión completa 121 pruebas de lógica + Chromium superada: https://github.com/JMRB92/GYMLOG/actions/runs/46290057063 .
- [ ] Cifrado en reposo de la base local, migración con copias reales diversas, edición completa de historial, aceptación de sustitución, temporizador sonoro, cardio adicional, baremos de fuerza fiables, importaciones reales Hevy/Strong y auditoría de red. La contraseña se solicita mediante diálogo de navegador; pendiente campo enmascarado. No se puede recuperar contraseña perdida. Copias de seguridad antiguas descargadas permanecen intactas. Límite cifrado 59 MB de JSON UTF-8 y 80 MB de importación.

Estado maestro Alfa 13: 4/38 cerradas (01,14,26,31), 32 en curso, 2 pendientes finales. No publicar main. 
