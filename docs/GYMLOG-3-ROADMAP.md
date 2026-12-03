# GYM LOG 3.0 — tareas maestras

Base R18. No publicar main hasta pruebas. Conservar 12 rutinas, PRO, gymlog_db, historial, identificadores, gratuidad y funcionamiento local. Tamadu sigue siendo fuente principal; Virtuagym solo referencia de comparación, no copiar recursos protegidos.

## Entrenamiento y catálogo
- [ ] GL3-001 Ampliar máquinas
- [ ] GL3-002 Distinguir discos y placas
- [ ] GL3-003 Variantes de agarre y posición
- [ ] GL3-004 Demostraciones autorizadas
- [ ] GL3-005 Buscador bilingüe y alias
- [ ] GL3-006 Equipamiento disponible
- [ ] GL3-007 Perfil de gimnasio
- [ ] GL3-008 Sustituciones por equipamiento
- [ ] GL3-009 Ajustes de asiento y respaldo
- [ ] GL3-010 Comparar equivalentes
- [ ] GL3-011 Rutinas según equipamiento
- [ ] GL3-012 Rutinas según tiempo
- [ ] GL3-013 Dificultad
- [ ] GL3-014 Ejecución y errores
- [ ] GL3-015 Entrenamiento guiado

## Nutrición
- [ ] GL3-016 Diario
- [ ] GL3-017 Calorías
- [ ] GL3-018 Macronutrientes
- [ ] GL3-019 Alimentos españoles
- [ ] GL3-020 Escáner de barras
- [ ] GL3-021 Alimentos propios
- [ ] GL3-022 Recetas propias
- [ ] GL3-023 Favoritos
- [ ] GL3-024 Repetir comidas
- [ ] GL3-025 Agua
- [ ] GL3-026 Suplementos
- [ ] GL3-027 Plan semanal
- [ ] GL3-028 Generador de menús
- [ ] GL3-029 Lista de compra
- [ ] GL3-030 Comparador
- [ ] GL3-031 Porciones
- [ ] GL3-032 Fibra azúcar sodio
- [ ] GL3-033 Registro textual
- [ ] GL3-034 Registro por voz
- [ ] GL3-035 Estimación por foto
- [ ] GL3-036 Ayuno opcional
- [ ] GL3-037 Objetivos por día de entrenamiento
- [ ] GL3-038 Ajuste según tendencia de peso
- [ ] GL3-039 Estimación de fecha objetivo
- [ ] GL3-040 PDF nutricional

## Integración
- [ ] GL3-041 Panel conjunto
- [ ] GL3-042 Peso y rendimiento
- [ ] GL3-043 Proteína y progreso
- [ ] GL3-044 Resumen semanal
- [ ] GL3-045 Recomposición
- [ ] GL3-046 Sueño y recuperación
- [ ] GL3-047 Calendario unificado
- [ ] GL3-048 Recomendaciones de recuperación
- [ ] GL3-049 Coach local
- [ ] GL3-050 Informe mensual

## Diseño nutricional
IndexedDB separado `gymlog-nutrition-v3`: foods (id, source, sourceId, nutrientsPer100g, units), recipes (ingredients, yieldGrams), entries (date, meal, quantityGrams, nutrientSnapshot), targets, water, supplements, mealPlans, settings. No migrar ni sobrescribir datos de entrenamiento. Exportación versionada y restauración validada. Calorías y nutrientes = cantidad en gramos / 100 × valor por 100 g; desconocidos no equivalen a cero. Recetas por rendimiento real. Búsqueda online de códigos opcional, cache local, sin enviar historial. Voz/foto requieren evaluación de disponibilidad y privacidad; alternativa manual siempre. Objetivos configurables, sin ajustes automáticos sin consentimiento.

## Contraste inicial de máquinas
Fuente https://exercises.virtuagym.com/equipment/machine/ (21 fichas visibles, no catálogo exhaustivo). Tamadu tiene 54 fichas con equipamiento máquina/Smith según filtro inicial. Candidatos a revisar: Ab Coaster, crunch alterno, crunch tumbado, banco abdominal asistido, dominadas asistidas de rodillas/de pie por agarre, remo inclinado en máquina, curl alterno, gemelos en máquina, prensa 45 grados. No declarar ausencias definitivas sin comparar variantes y fichas.

## Criterios de aceptación
Pruebas de cálculo, migración con copias sintéticas, export/import, offline, navegador móvil, accesibilidad y ausencia de cambios en datos históricos. Registrar fuente/licencia por recurso. No copiar imágenes Virtuagym sin permiso. Cerrar tareas solo con pruebas.
