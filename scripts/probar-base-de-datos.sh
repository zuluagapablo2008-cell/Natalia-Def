#!/usr/bin/env bash
# Prueba supabase/schema.sql en un Postgres local que imita a Supabase.
# Necesita Postgres instalado. Uso: bash scripts/probar-base-de-datos.sh
set -euo pipefail
cd "$(dirname "$0")/.."

BIN=$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)
[ -n "$BIN" ] || { echo "No encontré Postgres instalado"; exit 1; }
DIR=$(mktemp -d)
PORT=55432
trap '"$BIN/pg_ctl" -D "$DIR/data" stop -m immediate >/dev/null 2>&1 || true; rm -rf "$DIR"' EXIT

# Postgres no corre como root: si hace falta, usa el usuario postgres.
RUN=()
if [ "$(id -u)" = 0 ]; then chown -R postgres "$DIR"; RUN=(runuser -u postgres --); fi

"${RUN[@]}" "$BIN/initdb" -D "$DIR/data" -U postgres -A trust >/dev/null
"${RUN[@]}" "$BIN/pg_ctl" -D "$DIR/data" -o "-p $PORT -k $DIR -c listen_addresses='' -c wal_level=logical" -w start >/dev/null

psql() { "${RUN[@]}" "$BIN/psql" -h "$DIR" -p $PORT -U postgres -d postgres -v ON_ERROR_STOP=1 -q "$@"; }

quiet() { PGOPTIONS="-c client_min_messages=warning" psql "$@"; }
# SIN_PERMISOS=1 imita un proyecto que no expone las tablas nuevas por su cuenta.
if [ -n "${SIN_PERMISOS:-}" ]; then
  grep -v '^alter default privileges' supabase/pruebas/imitar-supabase.sql | quiet
else
  quiet -f supabase/pruebas/imitar-supabase.sql
fi
quiet -f supabase/schema.sql
quiet -f supabase/schema.sql   # dos veces: debe poder volver a ejecutarse
quiet -f supabase/datos-ejemplo.sql
psql -f supabase/pruebas/pruebas.sql
psql -f supabase/pruebas/catalogo-real.sql
psql -f supabase/pruebas/precios-prueba.sql
# Para regenerar tests/fixtures con salidas reales de la base de datos
if [ -n "${FIXTURES:-}" ]; then chmod 777 tests/fixtures; chmod 666 tests/fixtures/*.json 2>/dev/null || true; psql < "$FIXTURES"; chmod 755 tests/fixtures; chmod 644 tests/fixtures/*.json; fi
echo "Base de datos: todas las pruebas pasaron"
