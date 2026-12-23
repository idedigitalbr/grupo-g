#!/usr/bin/env bash
# Backup diario do PostgreSQL do Grupo G+ (pg_dump formato custom) com rotacao.
#
#   ./backup-db.sh             faz o dump, confere e apaga os mais antigos (mantem os ultimos 7)
#
# Variaveis opcionais (ambiente ou deploy/.env nao e lido: aqui nao ha segredo nenhum):
#   BACKUP_DB_DIR   pasta dos dumps   (padrao: /opt/grupo-g/backups/db)
#   BACKUP_DB_KEEP  quantos manter    (padrao: 7)
#   PG_EXEC         prefixo que executa comandos do Postgres (padrao: "docker compose exec -T db",
#                   isto e, dentro do container do banco do G+; a senha nunca passa por aqui)
#
# So toca no projeto Compose "gplus" (pasta deploy/ do G+). Nao mexe na loja nem em /opt/comercial-do-norte.
set -euo pipefail
cd "$(dirname "$0")"

DIR="${BACKUP_DB_DIR:-/opt/grupo-g/backups/db}"
KEEP="${BACKUP_DB_KEEP:-7}"
PG_EXEC="${PG_EXEC:-docker compose exec -T db}"
case "$KEEP" in ''|*[!0-9]*) echo "BACKUP_DB_KEEP precisa ser um numero." >&2; exit 2 ;; esac
[ "$KEEP" -ge 1 ] || { echo "BACKUP_DB_KEEP precisa ser 1 ou mais." >&2; exit 2; }

umask 077
mkdir -p "$DIR"
STAMP="$(date -u +%Y%m%d-%H%M%SZ)"
OUT="$DIR/gplus-$STAMP.dump"
TMP="$OUT.parcial"
trap 'rm -f "$TMP"' EXIT

# dentro do container o pg_dump usa o usuario/banco do proprio G+ (conexao local, sem senha na linha de comando)
$PG_EXEC pg_dump -U gplus -d gplus --format=custom --no-owner > "$TMP"

# confere: arquivo nao vazio e legivel pelo pg_restore (lista o sumario sem restaurar nada)
[ -s "$TMP" ] || { echo "Dump vazio, abortando." >&2; exit 1; }
$PG_EXEC pg_restore --list < "$TMP" > /dev/null || { echo "O dump nao passou na conferencia do pg_restore." >&2; exit 1; }

mv "$TMP" "$OUT"
( cd "$DIR" && sha256sum "$(basename "$OUT")" > "$(basename "$OUT").sha256" )
echo "$(date -u +%FT%TZ) backup ok: $OUT ($(wc -c < "$OUT") bytes)"

# rotacao: so apaga dumps gplus-*.dump desta pasta alem dos $KEEP mais novos
ls -1 "$DIR"/gplus-*.dump 2>/dev/null | sort -r | tail -n +"$((KEEP + 1))" | while read -r old; do
  rm -f -- "$old" "$old.sha256"
  echo "$(date -u +%FT%TZ) removido (rotacao): $old"
done
