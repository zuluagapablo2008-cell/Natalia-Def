# Cambios de datos que se ejecutan una sola vez

Cada archivo `.sql` de esta carpeta se ejecuta **una vez** en Supabase cuando llega a `main`,
después de `supabase/schema.sql`. Los ejecuta la acción de GitHub `.github/workflows/base-de-datos.yml`
con `scripts/aplicar-base-de-datos.sh`, y quedan anotados en `private.scripts_aplicados`
para no repetirse.

Sirve para cargar o corregir datos, como un catálogo nuevo. Nombra los archivos con la fecha al
principio, por ejemplo `2026-12-20-precios.sql`, para que se ejecuten en orden.
Un archivo que ya se ejecutó no se vuelve a ejecutar aunque se cambie: para otro cambio, crea otro archivo.
