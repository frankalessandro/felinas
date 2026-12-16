#!/usr/bin/env bash
# Tests de la base: levanta un Postgres desechable (docker/compose.test.yml) con las migraciones reales,
# el seed y los usuarios de prueba; carga supabase/tests/_helpers.sql y corre cada *.test.sql dentro de
# una transacción que se revierte. Sale con código 1 si algún test falla.
#   pnpm db:test               # todos
#   pnpm db:test 03_plans      # solo los archivos que coinciden
#   KEEP_DB=1 pnpm db:test     # no apaga la base al terminar (localhost:54339) para revisar a mano
set -euo pipefail
cd "$(dirname "$0")/.."

compose() { docker compose -f docker/compose.test.yml "$@"; }
run_psql() { compose exec -T db psql -v ON_ERROR_STOP=1 -U postgres -d postgres -q "$@"; }

cleanup() {
  if [ "${KEEP_DB:-}" != "1" ]; then compose down -v >/dev/null 2>&1 || true; fi
}
trap cleanup EXIT

compose down -v >/dev/null 2>&1 || true
echo "Levantando Postgres de prueba y aplicando migraciones…"
if ! compose up -d --wait db >/dev/null 2>&1; then
  compose logs db | tail -40
  echo "No se pudo levantar la base de prueba" >&2
  exit 1
fi
if compose logs db 2>&1 | grep -q "ERROR:"; then
  compose logs db 2>&1 | grep -B2 -A4 "ERROR:" | head -40
  echo "Falló una migración o el seed" >&2
  exit 1
fi

run_psql < supabase/tests/_helpers.sql

filter="${1:-}"
passed=0
failed_files=()
for file in supabase/tests/*.test.sql; do
  name="$(basename "$file" .test.sql)"
  if [ -n "$filter" ] && [[ "$name" != *"$filter"* ]]; then continue; fi
  echo
  echo "== $name"
  if output="$({ echo 'begin;'; cat "$file"; echo 'rollback;'; } | run_psql 2>&1)"; then
    count="$(grep -c 'ok - ' <<<"$output" || true)"
    grep -o 'ok - .*' <<<"$output" | sed 's/^/  ✓ /'
    passed=$((passed + count))
  else
    count="$(grep -c 'ok - ' <<<"$output" || true)"
    passed=$((passed + count))
    grep -o 'ok - .*' <<<"$output" | sed 's/^/  ✓ /' || true
    echo "$output" | grep -vE 'NOTICE:  ok - |^CONTEXT|^PL/pgSQL|^SQL statement' | sed 's/^/  ✗ /'
    failed_files+=("$name")
  fi
done

echo
if [ ${#failed_files[@]} -gt 0 ]; then
  echo "✗ Falló: ${failed_files[*]} ($passed aserciones pasaron)"
  exit 1
fi
echo "✓ $passed aserciones pasaron"
