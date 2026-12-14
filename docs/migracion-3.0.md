# Candidata GYM LOG 3.0: actualización sin perder los datos locales

Esta rama **no publica**. Su fuente sigue siendo la variante de pruebas. Para obtener un
directorio de lanzamiento nuevo, desde la raíz:

```sh
python scripts/build-production.py /tmp/lanzamiento/GYMLOG
```

Solo se publica el directorio generado, previa aprobación. El paquete únicamente abre
datos en `https://jmrb92.github.io/GYMLOG/` (también admite esa ruta en localhost para el
ensayo). No debe servirse desde `/GYMLOG_pruebas/`. Conserva la identidad del manifiesto
y usa su propio caché de producción; no borra el caché de pruebas.

- Reutiliza el almacén activo de producción; usa la copia antigua `gymlog_db` solo si no existe un registro activo.
- Respeta los identificadores, el historial, los borradores y los ajustes; no fusiona pruebas con producción.
- Antes de la primera escritura con datos existentes registra la copia previa en la misma transacción; no se sustituye en reaperturas.
- La copia puede descargarse en **Más → Mis datos → Descargar copia anterior a GYM LOG 3.0**. No es necesario reinstalar ni borrar datos.
- Una lectura inválida detiene el arranque y deja descargar el registro; no se inicializa otra base ni se vuelve a una copia antigua sin aviso.
- PRO y el aviso de privacidad conservan sus claves de producción. No se toca el archivo de claves del lanzamiento vigente.

El ensayo usa una copia auténtica del sitio 2.0 y datos ficticios en un perfil descartable:

```sh
python -m pip install playwright
python -m playwright install chromium
python tests/rehearse-production.py --public /ruta/a/checkout-81693da
```

Antes de autorizar un despliegue, confirmar la cabeza de producción, verificar que se sirve
el contenido generado, y probar una apertura ordinaria y otra sin conexión sin desinstalar.
Si hay incidencia, no se borran IndexedDB ni LocalStorage: la revisión anterior puede
volver a servirse y la copia previa queda disponible.
