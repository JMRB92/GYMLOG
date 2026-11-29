# Intercambio local — Alfa 11

## CSV de otras aplicaciones
Hevy: título, inicio, fin, ejercicio, índice y tipo de serie; kg/lb por cabecera. Strong: Date, Workout Name, Exercise Name, Set Order y Reps; selección explícita de peso y distancia. Se admiten fechas ISO y formatos ingleses habituales. CSV con coma o punto y coma, comillas escapadas y BOM. No se adivinan ejercicios cuando el nombre o alias no coincide de forma única. Importaciones repetidas se identifican por origen, inicio y nombre del entrenamiento; no se fusionan automáticamente versiones modificadas. El importador no reconstruye la secuencia de un dropset externo sin información suficiente. No se han probado todavía todos los archivos de exportación reales de Hevy/Strong. Fuentes: documentación oficial de exportación Hevy y esquema Strong documentado en https://github.com/smyrick/sugarwod-to-hevy/blob/main/docs/STRONG_FORMAT.md .

## Exportación
CSV y XLSX de series completadas con técnica, unidad y bloques. PDF inicial de resúmenes por sesión. No incluyen fotografías, medidas ni perfiles Coach. XLSX es un paquete OOXML ZIP, no HTML renombrado. PDF básico de texto (WinAnsi); algunos símbolos no latinos se sustituyen. Pendiente validación con lectores independientes y más hojas/ámbitos.

## Coach
El entrenador PRO crea un alias y una asignación versionada .gymroutine. El deportista gratuito la importa y registra sesiones. El archivo .gymprogress exporta las sesiones de la asignación y las fechas seleccionadas, no fotos ni medidas. El entrenador importa sin mezclar su historial con el del deportista. Las versiones anteriores de la rutina permanecen. La recepción repetida no duplica sesiones. La activación PRO es local y no es una frontera de seguridad. Los archivos no autentican identidad ni están cifrados. No existe nube ni sincronización automática. El menú nativo de compartir puede ofrecer WhatsApp, y si no está disponible se descarga el archivo para adjuntarlo manualmente. WhatsApp es un servicio externo y puede almacenar sus propios mensajes/copias. No se ha probado directamente WhatsApp en dispositivos físicos.

## Privacidad
Las copias completas sí pueden contener fotografías, medidas y perfiles Coach. No compartirlas como informes. Conservar copias externas privadas; la eliminación local de una foto no elimina copias anteriores. El límite de 30 fotos comprimidas es provisional. Ningún dato se sube a servidores por estos módulos.

## Evidencia
https://github.com/JMRB92/GYMLOG/actions/runs/46287419605 : 106 pruebas de lógica y regresión Chromium, descarga de archivos, importación Hevy repetida, flujo Coach en dos contextos, recuperación de fotos y arranque offline. No equivale a validación de todos los formatos, lectores ni dispositivos.

## Alfa 13
Exportaciones CSV, XLSX y PDF de seis ámbitos: entrenamientos, rutinas, estadísticas por sesión, medidas corporales, récords e informes de un deportista Coach (PRO, confirmación y selección de deportista). Las fotografías no se incluyen en estos informes. Medidas e informes pueden contener datos privados sin cifrar. 18 combinaciones verificadas en navegador: https://github.com/JMRB92/GYMLOG/actions/runs/46289834345 . Copias completas cifradas opcionales mediante Web Crypto AES-256-GCM con PBKDF2-SHA256 600.000 iteraciones, sal e IV aleatorios y contraseña de 12 caracteres como mínimo. No existe recuperación de contraseña. El cifrado solo protege el archivo descargado; IndexedDB y copias internas no se cifran. Opción de copia sin fotos y de retirar fotos de las copias internas existentes; no elimina fotos de archivos externos, y nuevas copias pueden volver a incluir fotos de la base actual. 
