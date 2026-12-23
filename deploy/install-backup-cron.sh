#!/usr/bin/env bash
# Instala (ou atualiza) o backup diario do banco do G+ no cron do sistema. Rode como root na VPS:
#
#   sudo ./install-backup-cron.sh [HH:MM]      (padrao 03:30, horario da VPS)
#   sudo ./install-backup-cron.sh --remove
#
# Cria so /etc/cron.d/grupo-g-backup e o log /var/log/grupo-g-backup.log. Nao mexe na loja.
set -euo pipefail
FILE=/etc/cron.d/grupo-g-backup
[ "$(id -u)" = 0 ] || { echo "Rode como root (sudo)." >&2; exit 1; }
if [ "${1:-}" = "--remove" ]; then rm -f "$FILE"; echo "Rotina removida."; exit 0; fi

HM="${1:-03:30}"
case "$HM" in [0-2][0-9]:[0-5][0-9]) ;; *) echo "Horario invalido: use HH:MM." >&2; exit 2 ;; esac
H=$((10#${HM%:*})); M=$((10#${HM#*:}))
HERE="$(cd "$(dirname "$0")" && pwd)"
[ -x "$HERE/backup-db.sh" ] || chmod +x "$HERE/backup-db.sh" "$HERE/restore-test.sh"

cat > "$FILE" <<CRON
# Backup diario do banco do Grupo G+ (gerado por deploy/install-backup-cron.sh)
SHELL=/bin/bash
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
$M $H * * * root $HERE/backup-db.sh >> /var/log/grupo-g-backup.log 2>&1
CRON
chmod 644 "$FILE"
echo "Instalado: todo dia as $HM (horario da VPS) -> $FILE"
