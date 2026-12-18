#!/usr/bin/env bash
# Aplica la base de datos en Supabase: primero supabase/schema.sql, que se puede repetir,
# y después cada archivo de supabase/una-vez/ que todavía no se haya ejecutado.
# Cada archivo va en una sola transacción: si algo falla, no queda nada a medias.
# Uso: SUPABASE_DB_URL='postgresql://...' bash scripts/aplicar-base-de-datos.sh
set -euo pipefail
cd "$(dirname "$0")/.."
: "${SUPABASE_DB_URL:?Falta SUPABASE_DB_URL con la cadena de conexión de Supabase}"

db() { PGOPTIONS="-c client_min_messages=warning" psql "$SUPABASE_DB_URL" -X -v ON_ERROR_STOP=1 -q "$@"; }

echo "Aplicando supabase/schema.sql"
db --single-transaction -f supabase/schema.sql

shopt -s nullglob
for f in supabase/una-vez/*.sql; do
  name=$(basename "$f")
  # psql solo reemplaza :'nombre' en lo que lee por la entrada, no en -c
  ya=$(echo "select 1 from private.scripts_aplicados where nombre = :'nombre';" | db -tA -v nombre="$name")
  if [ -n "$ya" ]; then
    echo "Ya estaba: $name"
    continue
  fi
  echo "Ejecutando una vez: $name"
  { cat "$f"; printf "\n;\ninsert into private.scripts_aplicados (nombre) values (:'nombre');\n"; } \
    | db --single-transaction -v nombre="$name"
done
echo "Base de datos al día"
