#!/usr/bin/env bash
# Prova que um dump restaura: carrega num banco TEMPORARIO (gplus_restore_test), compara as contagens
# com o banco de producao e apaga o temporario. Nao altera o banco "gplus".
#
#   ./restore-test.sh [arquivo.dump]     (sem argumento, usa o dump mais novo de BACKUP_DB_DIR)
#
# PG_EXEC e BACKUP_DB_DIR funcionam como em backup-db.sh.
set -euo pipefail
cd "$(dirname "$0")"

DIR="${BACKUP_DB_DIR:-/opt/grupo-g/backups/db}"
PG_EXEC="${PG_EXEC:-docker compose exec -T db}"
TESTDB=gplus_restore_test
DUMP="${1:-$(ls -1 "$DIR"/gplus-*.dump 2>/dev/null | sort -r | head -n 1)}"
[ -n "$DUMP" ] && [ -s "$DUMP" ] || { echo "Nenhum dump encontrado em $DIR." >&2; exit 1; }
if [ -f "$DUMP.sha256" ]; then ( cd "$(dirname "$DUMP")" && sha256sum -c "$(basename "$DUMP").sha256" ) || { echo "Checksum nao bate." >&2; exit 1; }; fi

psql_q() { $PG_EXEC psql -U gplus -d "$1" -tAc "$2"; }
cleanup() { psql_q postgres "drop database if exists $TESTDB" >/dev/null 2>&1 || true; }
trap cleanup EXIT

cleanup
psql_q postgres "create database $TESTDB" >/dev/null
$PG_EXEC pg_restore -U gplus -d "$TESTDB" --no-owner --exit-on-error < "$DUMP"

status=0
for t in '"user"' account api_key record audit_log upload; do
  prod="$(psql_q gplus "select count(*) from $t")"
  rest="$(psql_q "$TESTDB" "select count(*) from $t")"
  # o dump e de um instante passado: as contagens podem diferir um pouco; so e problema se veio vazio e a producao nao
  if [ "$rest" -eq 0 ] && [ "$prod" -gt 0 ]; then verdict="VAZIO (problema)"; status=1; else verdict=ok; fi
  printf '  %-10s restaurado=%s producao=%s %s\n' "$t" "$rest" "$prod" "$verdict"
done
[ "$status" = 0 ] && echo "Restauracao de teste OK ($DUMP). Banco temporario apagado." || echo "Restauracao com divergencia." >&2
exit "$status"
