# Auditoría GYM LOG v3.016 — 2026-12-31

Rama de trabajo: `fix/auditoria-v3.016-20261231`
Base: `main` en `1ad3431e74c78f2da9ca0a2b43ec081872ff6efa`.

## Salvaguardas obligatorias
- Mantener esta PR abierta y en borrador.
- No fusionar, publicar ni desplegar; no modificar `main`.
- No borrar, restaurar, migrar, sobrescribir ni modificar datos históricos, IndexedDB, LocalStorage, SessionStorage ni copias internas.
- No desactivar ni debilitar el modo protegido.
- Usar únicamente fixtures sintéticos en pruebas.
- Conservar los arreglos existentes: temporizador de estiramientos, «Estirar» en una línea, bloques de vuelta a la calma, Pierna protagonista y limpieza de filtros.
- No eliminar pruebas, reducir cobertura ni rebajar salvaguardas.

## Correcciones solicitadas (13 puntos)

### Críticos — flujo de entrenar
1. El anuncio de Instagram (@gymlog_es) no puede bloquear el inicio de una rutina. Como máximo una vez por sesión; al cerrarlo, abrir directamente la sesión elegida. Si hay un entrenamiento pendiente, preguntar «¿Reanudar el pendiente o sustituirlo por este?».
2. «Descartar» desde Inicio debe pedir confirmación, descartar también sesiones temporales en modo protegido y mostrar feedback visible.
3. Corregir la rutina oficial Torso-pierna a 24 ejercicios: Curl martillo día 1; Fondos y Dominada día 3; gemelos días 2 y 4; sentadilla primera en días de pierna; sin repetir press inclinado ni jalón; RIR 2–3 en básicos y 1–2 en aislamiento. No modificar rutinas personalizadas ni sesiones guardadas.

### PRO
4. «Ver rutina PRO» debe abrir una vista previa con candados o aviso claro. Corregir la coherencia de ventajas PRO frente al PDF de progreso gratuito; retirar textos de compra sin precio o explicar activación; mejorar el contraste de «Activar PRO».

### Temporizadores y series
5. En Cuello lateral, mostrar una única imagen correcta del estiramiento, sin la imagen de piernas.
6. Descanso automático: botón Cancelar siempre visible; −30 s debe permitir llegar a 0 y cerrar, sin quedarse en «Duración: 1».
7. Al marcar una serie con peso pero sin repeticiones, mostrar «Faltan las repeticiones».

### Contenido e interfaz
8. Retirar de las fichas la nota interna sobre ilustraciones IA pendientes de revisión y corregir erratas del catálogo/selector (por ejemplo, «Bandasa»).
9. Sincronizar mapa muscular y desplegable de filtro para reflejar el músculo seleccionado. Paginar el selector al crear/cambiar ejercicio para no cargar cientos de imágenes de golpe.
10. Agua: mostrar objetivo diario (por ejemplo, 2,5 L), porcentaje alcanzado e historial/racha.
11. Hacer legible el estado deshabilitado de «Editar» en plantillas; alinear casillas de Ajustes con sus etiquetas; hacer Ayuda y Privacidad accesibles desde Más; diferenciar mejor días pasados no realizados y días futuros en el calendario de Inicio.
12. Explicar en Mis datos qué bloquea exactamente el modo protegido, distinguiendo importación bloqueada de creación de rutinas, inicio de sesión, fijados y agua permitidos. Mantener aviso plegable con indicador compacto permanente.

### Mejoras de usuario experto
13. Añadir favoritos en Ejercicios, como los fijados de Estiramientos, si encaja sin riesgo. Añadir vibración/sonido al cambiar de lado en estiramientos y al terminar el descanso, respetando preferencias y accesibilidad.

## Criterio de finalización
Resolver y probar cada punto; documentar explícitamente cualquier punto no implementado y el motivo. Ejecutar los siete workflows requeridos en verde sin eliminar pruebas ni rebajar seguridad. Mantener esta PR abierta y en borrador. Confirmar que producción, `main`, datos históricos y copias internas permanecen intactos.
