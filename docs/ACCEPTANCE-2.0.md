# Matriz de aceptación — GYM LOG 2.0 Alfa 28 — validación en curso

Evidencia principal: https://github.com/JMRB92/GYMLOG/actions/runs/46289937456. Criterios de cierre específicos; una prueba parcial no cierra un módulo completo. Última validación de limpieza de copias: https://github.com/JMRB92/GYMLOG/actions/runs/46290057063 (completed / success).

| Nº | Módulo | Estado | Criterio / evidencia pendiente |
|---|---|---|---|
| 01 | Requisitos | CERRADA | Alcance acordado y registrado. |
| 02 | Auditoría | PARCIAL | Cotejar completamente v1.15 y todas las funciones 2.0 con inventario de cambios. |
| 03 | Errores | PARCIAL | Corregir incidencias conocidas y resolver regresiones pendientes. |
| 04 | Almacenamiento y protección de datos | PARCIAL | Copia cifrada AES-256-GCM/PBKDF2, copia sin fotos y restauración en Chromium verificadas; cifrado de base local y migración exhaustiva pendientes. |
| 05 | Migración segura del historial | PARCIAL | Se conserva la migración existente y todas las regresiones. Faltan copias reales de todas las versiones, pruebas de sustitución y referencias ambiguas. |
| 06 | Modularización | PARCIAL | Separar almacenamiento, vistas y acciones restantes del monolito. |
| 07 | Interfaz | PARCIAL | Revisión visual y accesibilidad móvil/escritorio; navegación por teclado. |
| 08 | Catálogo | PARCIAL | 14 pares ambiguos: confirmar material/postura antes de fusionar. |
| 09 | Traducción | PARCIAL | Revisión lingüística y técnica de las 353 fichas. |
| 10 | Medios | PARCIAL | 15 esquemas propios declarados; ampliar, revisar visualmente y resolver autorización LYFTA. |
| 11 | Fichas | PARCIAL | 350 fichas seleccionables iniciales; 12 enriquecidas; revisar anatomía y alternativas de todas. |
| 12 | Registro avanzado | CERRADA | Libre, retrospectiva, edición de series y metadatos, sustitución permanente, cancelación, copia, restauración y rollback verificados en CI 46496357429. |
| 13 | Técnicas | PARCIAL | Validar planificación, rondas y flujos completos restantes. |
| 14 | RIR/RPE | CERRADA | Límites y fallo; objetivos editados, transferidos e independientes del esfuerzo real; histórico conservado. |
| 15 | Temporizador automático y flotante | PARCIAL | Validación de segundos enteros 1–3600 y rollback en cambios; avisos sonoros y otros navegadores pendientes. |
| 16 | Cardio y movilidad | CERRADA | Duración, distancia, resistencia, inclinación, modalidades, asistencia y edición histórica verificadas en pruebas acumuladas hasta CI 46508701918. |
| 17 | Mapa | PARCIAL | Revisión anatómica y visual; ampliar casos directos/indirectos. |
| 18 | Estadísticas | CERRADA | Siete gráficas, filtros, comparación de periodos no solapados, unidades independientes y casos vacíos verificados hasta CI 46512990367. |
| 19 | Récords | PARCIAL | Prueba del aviso real, marcas específicas y correcciones por edición. |
| 20 | Resúmenes | PARCIAL | Exportar por periodos y resumen PDF individual, diseño visual. |
| 21 | Calendario | CERRADA | Agenda mensual, planificación y descanso, traslado, edición, eliminación y estados parciales verificados hasta CI 46511033203. |
| 22 | Rutinas | PARCIAL | 12 plantillas / 218 referencias válidas; revisión deportiva y más plantillas previstas. |
| 23 | Generador | PARCIAL | Prioridades, exclusiones, tiempo y equipamiento más granular. |
| 24 | Progresión | CERRADA | Rangos individualizados, contraste de sesiones anteriores y sugerencia en interfaz verificados hasta CI 46513493737. |
| 25 | 20 calculadoras deportivas | PARCIAL | 20 disponibles; las 17 nuevas tienen pruebas numéricas y las 3 heredadas se han verificado por interfaz, incluidos tres modelos TMB, edad y unidades. Falta baremo poblacional fiable de fuerza y revisión completa de referencias. |
| 26 | Medidas | CERRADA | 12 campos, edición, borrado, gráfica temporal, objetivo, media semanal y masa libre de grasa estimada; recuperación verificada. |
| 27 | Fotografías de evolución | PARCIAL | Comparación y recuperación probadas; copias cifradas y sin fotos verificadas; limpieza de fotos en copias internas verificada. Base local sin cifrar y copias descargadas no modificables. |
| 28 | Objetivos | PARCIAL | Objetivo semanal y rachas; ampliar objetivos y logros de rendimiento. |
| 29 | Academy | PARCIAL | 10 artículos; completar contenidos y contrastar fuentes. |
| 30 | Importación de otras aplicaciones | PARCIAL | Hevy/Strong inicial, detección de conflictos y regresión superadas; faltan archivos externos reales variados y resolución manual. |
| 31 | Exportación CSV/XLSX/PDF | CERRADA | CSV, Excel XLSX y PDF de entrenamientos, rutinas, estadísticas, medidas, récords e informes individuales Coach; 18 combinaciones de ámbito/formato comprobadas mediante descargas, contenido y lectores independientes; privacidad de fotos e informes verificada en lógica. |
| 32 | PRO | PARCIAL | Desactivar/reactivar conserva datos; política definitiva de acceso pendiente. |
| 33 | Coach | PARCIAL | Flujo gratuito/PRO verificado; informes comparativos, edición, archivo y cifrado. |
| 34 | WhatsApp | PARCIAL | Archivos de ida y vuelta comprobados; dispositivo físico y menú compartir pendientes. |
| 35 | PWA | PARCIAL | Arranque offline Chromium comprobado; actualizaciones, instalación y otros navegadores. |
| 36 | Auditoría legal y privacidad | PARCIAL | Cifrado opcional de archivos y exportación selectiva con confirmaciones; pendiente auditoría de red, cifrado en reposo, medios y LYFTA. |
| 37 | Aceptación final | PENDIENTE | Cerrar criterios anteriores, regresión integral y auditoría de seguridad. |
| 38 | ZIP/HTML | PENDIENTE | Construir y comprobar paquete final acumulativo sin publicar main. |

## Decisiones de auditoría
- No fusionar ejercicios ambiguos sin evidencia sobre la técnica o aparato.
- No cargar imágenes remotas de fichas heredadas automáticamente; conservar los datos históricos y los enlaces almacenados sin activarlos.
- No mezclar masa libre de grasa con masa muscular ni inventar baremos de fuerza.
- El límite de 80 MB para importación de copias es provisional; los archivos mayores deben conservarse para una futura estrategia de restauración.
- No cerrar las tareas de exportación, Coach o PWA solo por superar el caso básico.
- Mantener la versión pública intacta.

## Alfa 14 — cambios pendientes de validación CI
- 13: impedir grupos con identificador vacío o repetido.
- 18–20: impedir comparación de sesiones libres sin identidad de rutina/día; regresión de recálculo de récords tras edición y eliminación; redondeo de distancia con ritmo.
- 30: detectar conflictos adicionales de fecha de inicio, agrupación externa y técnicas avanzadas.
- No se cambia ningún estado maestro hasta obtener evidencia completa. Las demás prioridades mantienen sus criterios anteriores.

## Alfa 15
- Alfa 14: CI completada con éxito (46382426458).
- 12/16: edición de valores de series históricas completadas, fuerza y duración/cardio, con validación y copia interna; sustitución temporal con rollback ante fallo de guardado.
- 15: aviso Web Audio desbloqueado mediante interacción, sujeto a políticas del navegador. Audición física y ajustes pendientes.
- 12/16/15 siguen parciales: no se acredita edición integral, sustitución permanente ni compatibilidad sonora completa. Sin nuevos cierres.

## Alfa 16
- Alfa 15: CI success 46383833312.
- 12: editor visual de valores históricos con validación y cancelación; sustitución permanente en rutina propia del mismo tipo de registro, conservando el plan y sin reescribir historial.
- 15: preferencia persistente de sonido y botón de prueba.
- Nuevas pruebas de lógica de sustitución y navegador de edición histórica, persistencia y preferencia sonora.
- Sin nuevos cierres: faltan aceptación completa de sustitución en navegador, planificación de técnicas, modalidades adicionales y audio en dispositivos físicos.

## Alfa 17 — criterios finitos de aceptación
- 12: crear libre y pasado, editar serie válida/rechazar inválida, persistir y recuperar copia, sustituir temporal y permanentemente en rutina propia, proteger historial y plantillas; pendiente verificar flujo completo de sustitución y edición de metadatos de sesión.
- 13: planificar técnica sin confundir objetivo con registro real, transferirla a sesión, ejecutar cada tipo y rondas 2–6 con orden y pausa; pendiente planificar agrupaciones y parámetros específicos por serie.
- 15: inicio, pausa, reinicio, ampliación, flotante, persistencia, preferencia y dos tonos al finalizar; pendiente verificar salida sonora real en dispositivos y restricciones de segundo plano.
- 16: registrar y editar duración, distancia, resistencia, inclinación; clasificar modalidades; pendiente modalidad en entrenamiento libre, asistencia, validación de interfaz por modalidad.
- Alfa 16 CI success 46386620718. Alfa 17 añade selector de técnica prevista y modalidad en rutina, conservación en sustitución y prueba de navegador con historial intacto. No se cierran tareas hasta evidencia completa.

## Alfa 18
- Alfa 17 CI success 46405542151.
- 12: editor de nombre, día y fecha final con copia y validación temporal. Prueba de navegador de metadatos y lógica de conservación.
- 13: agrupaciones consecutivas de 2–6 ejercicios de fuerza, con igual número de series, desvinculación y protección ante cambios incompatibles; parámetros previstos como texto (no ejecución automática). Pruebas de lógica; pendiente navegador de agrupaciones y parámetros estructurados.
- 16: selector de modalidad dentro de sesión activa, incluidas libres. Pendiente asistencia y prueba de navegador.
- 15: sin cambios; prueba física pendiente. Sin nuevos cierres hasta obtener evidencia completa.

## Alfa 19
- Alfa 18 CI success 46407590468. Tarea 12: libre reanudable, retrospectiva, edición de series y metadatos, sustitución permanente con historial intacto, protección de plantillas y persistencia cuentan con evidencia acumulada. Se mantiene parcial hasta comprobar cancelación, rollback y recuperación de copia de edición histórica individualmente.
- 13: parámetros estructurados opcionales de reducción porcentual, bloques reps/pausa, excéntrica y lado; se mantienen separados de series ejecutadas. Prueba de transferencia y sustitución añadida.
- 12: corregir orden de precarga tras editar fechas históricas.
- 16: validador de asistencia añadido; interfaz y pruebas de modalidad pendientes.
- 15: sin comprobación física. Sin nuevos cierres todavía.

## Alfa 20
- Alfa 19 CI success 46408568167.
- 12: prueba de cancelación histórica y lectura real de copia previa en IndexedDB; resta validar rollback específico y restauración de la copia sin pérdida.
- 13/16: pruebas Chromium de agrupación planificada, modalidades y persistencia de cardio/movilidad; asistencia de fuerza en registro, copia y edición histórica (unidad de carga). Pendiente segregación estadística y exportación específica de asistencia.
- 15: lógica y persistencia verificables en software; audición física, suspensión del navegador y sistema operativo no certificadas.
- Sin nuevos cierres hasta obtener resultado y completar criterios.

## Alfa 21 — desarrollo acelerado
- Alfa 20: lógica superada, navegador falló en supersetId (46414734389). Corregidos selectores múltiples del editor de rutina para vincular, desvincular y eliminar.
- 12: prueba de restauración real de copia histórica a otro contexto, conservando sesión previa. Rollback específico aún pendiente.
- 13/16: comprobación de grupo persistido antes de iniciar; asistencia excluida de volumen y récords convencionales, incluida en resumen y exportación de detalles técnicos y detección de conflictos.
- 15: limitaciones físicas documentadas; no se amplían criterios. Sin cierres nuevos hasta evidencia.

- Alfa 21 primera CI 46415467525: 110/111 unitarias; corregida expectativa de volumen residual de serie cluster no asistida (480), sin relajar exclusión del dropset asistido (920). Navegador pendiente de nueva ejecución.

## Alfa 22
- Alfa 21 CI 46415594494: 111/111 unitarias; navegador supera cancelación y recuperación histórica, falla agrupación. Causa: reemplazo previo interpretó $$ como un solo dólar. Corrección literal verificada para los tres selectores.
- 12: prueba de conflicto de revisión real en IndexedDB durante edición histórica, conservación de datos persistidos y mensaje de rollback; pendiente resultado de CI. No se amplían criterios.

## Alfa 23
- CI 46496357429 success: cierre 12; agrupaciones y modalidades verificadas.
- 13: carga explícita de parámetros previstos al editor de series, sin registrar valores ejecutados hasta confirmar.
- 18/20/24/31: asistencia agregada en estadísticas y exportaciones; excluir asistencia de progresión convencional; PDF individual desde historial.
- 15: permanece pendiente comprobación física; sin ampliar requisitos. Nuevas funciones pendientes CI.

## Alfa 24
- Alfa 23 CI 46497520932 success. 13: carga de técnica prevista verificada; nueva prueba de guardar y completar cluster planificado.
- 18: selector de siete métricas de evolución diaria y prueba de acumulación.
- 20: prueba de descarga y lectura de PDF individual.
- 24: sugerencia usa rango real de repeticiones de la rutina (si inequívoco), excluye métricas temporales. Pendientes nuevas pruebas de regresión; no se certifican cierres adicionales todavía.

## Alfa 25
- CI 46503198431 success: cluster planificado y PDF individual verificados.
- 13: botones para grupos de 5 y 6 en sesión, protección de métricas, prueba real de orden de triserie.
- 16: prueba de registro y persistencia de asistencia en interfaz.
- 21: edición de rutina/día/fecha y estado parcial de sesión.
- 24: rango individual y confirmación de todas las series antes de sugerir aumento. Pruebas nuevas pendientes CI.

## Alfa 26
- Alfa 25 CI 46508701918 success. Cierre 16 por criterios originales, con asistencia y modalidades verificadas.
- 20: exportación por periodos de sesiones y estadísticas, incluyendo PDF; conserva opción historial completo.
- 21: prueba de edición real y eliminación de entrada de agenda.
- 24: contraste de sesiones anteriores comparables antes de subir carga; nueva prueba unitaria.
- Nuevas actuaciones pendientes CI; 13, 18, 20, 21, 24 siguen parciales hasta completar evidencia original.

## Alfa 27
- Alfa 26 CI 46511033203 success: cierre 21, edición de agenda y estados parciales. 18: comparación de periodos consecutivos, pruebas de siete métricas y casos vacíos. 19: impedir avisos retrospectivos comparados contra sesiones futuras. Resto de criterios pendientes sin ampliación.

## Alfa 28
- Alfa 27 CI 46512990367 success: cierre 18.
- 23: generador con exclusiones explícitas, prioridad y límite orientativo de tiempo, sin sustituir equipamiento incompatible.
- 24: rango individual en calculadora manual y prueba de navegador.
- 28: objetivo de carga por ejercicio y unidad, calculado desde récords comparables, persistencia con rollback.
- Pendientes CI y restantes criterios originales; no se declara 100%.

## Alfa 28 — lote adicional (misma versión)
- CI 46513493737 success: cierre 24. Generador filtrado y rango personalizado verificados.
- 30: resolución manual de conflictos por copia independiente o rechazo, sin sobrescribir originales; prueba de colisión con papelera.
- 23/28: pruebas de navegador de filtros y objetivo de rendimiento persistente. Pendiente resultado del nuevo lote; no se amplían criterios.

## Alfa 28 — lote de corrección e integración
- CI 46514974435: 120/120 unitarias; navegador falló por fixture sin unidad conocida. Fixture de objetivos corregido sin atribuir unidad a historial real. Interfaz explica ausencia de marcas comparables.
- 30: detección de copias de conflicto idénticas para evitar reimportación repetida; prueba unitaria.
- 15: prueba de generación real de dos tonos mediante instrumentación de Web Audio en Chromium; no acredita audición física.
- Nuevas pruebas pendientes de CI. Se conserva la versión y los cierres previos.
