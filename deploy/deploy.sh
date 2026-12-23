#!/usr/bin/env bash
# Publica (ou atualiza) o Grupo G+ completo nesta VPS. Pode rodar de novo sem medo.
#
#   ./deploy.sh <IP-ou-dominio> [--seed] [--https]
#
#   --seed   carrega as contas e dados de demonstracao (so na primeira vez; se ja houver, ignora)
#   --https  usa https:// nos enderecos (so se houver certificado na frente, ex.: Caddy)
#   --behind-proxy  VPS que ja tem proxy (Caddy) nas portas 80/443: o site e a API ficam so em 127.0.0.1
#                   (portas 3110 e 3111), no MESMO endereco https; o proxy precisa mandar /api/* para 3111 e o resto para 3110
#
# Na primeira vez cria deploy/.env com senhas aleatorias (fica so nesta VPS, fora do Git).
set -euo pipefail
cd "$(dirname "$0")"

HOST=""
SEED=0
SCHEME=http
PROXY=0
for arg in "$@"; do
  case "$arg" in
    --seed) SEED=1 ;;
    --https) SCHEME=https ;;
    --behind-proxy) PROXY=1; SCHEME=https ;;
    -*) echo "Opcao desconhecida: $arg"; exit 2 ;;
    *) HOST="$arg" ;;
  esac
done

command -v docker >/dev/null || { echo "Docker nao encontrado."; exit 1; }
docker compose version >/dev/null || { echo "Docker Compose nao encontrado."; exit 1; }

if [ ! -f .env ]; then
  [ -n "$HOST" ] || { echo "Primeira vez: informe o IP ou dominio. Ex.: ./deploy.sh 203.0.113.10 --seed"; exit 2; }
  rand() { head -c 48 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' | head -c "$1"; }
  WEB_PORT=80; API_PORT=3100; BIND_ADDR=0.0.0.0
  SITE="$SCHEME://$HOST"; API="$SCHEME://$HOST:$API_PORT"
  if [ "$PROXY" = 1 ]; then WEB_PORT=3110; API_PORT=3111; BIND_ADDR=127.0.0.1; API="$SITE"; fi
  umask 077
  cat > .env <<EOF
SITE_URL=$SITE
API_URL=$API
WEB_PORT=$WEB_PORT
API_PORT=$API_PORT
BIND_ADDR=$BIND_ADDR
POSTGRES_PASSWORD=$(rand 32)
BETTER_AUTH_SECRET=$(rand 48)
DEMO_PASSWORD=
DB_MEM=256m
API_MEM=512m
API_HEAP_MB=320
WEB_MEM=48m
EOF
  echo "Criado deploy/.env com senhas novas."
fi

# DEMO_PASSWORD vazia no .env = usa a senha padrao do seed
set -a; . ./.env; set +a
[ -n "${DEMO_PASSWORD:-}" ] || export DEMO_PASSWORD='GPlus@Demo2026'

echo "Memoria antes:"; free -m | sed -n '1,3p'

docker compose up -d --build

echo "Esperando a API ficar saudavel..."
for i in $(seq 1 60); do
  state="$(docker inspect -f '{{.State.Health.Status}}' "$(docker compose ps -q api)" 2>/dev/null || echo starting)"
  [ "$state" = healthy ] && break
  sleep 5
done
[ "${state:-}" = healthy ] || { echo "A API nao ficou saudavel. Veja: docker compose logs api"; exit 1; }

if [ "$SEED" = 1 ]; then
  users="$(docker compose exec -T db psql -U gplus -d gplus -tAc 'select count(*) from "user"' 2>/dev/null || echo 0)"
  if [ "${users:-0}" -gt 0 ]; then
    echo "O banco ja tem $users usuarios; seed ignorado."
  else
    docker compose exec -T -e SEED_DEMO=1 api npm run seed
  fi
fi

# Conteudo completo dos 19 arquitetos (idempotente: so preenche o que ainda nao foi preenchido; nunca apaga nem sobrescreve edicao de ninguem)
echo "Conteudo dos arquitetos..."
docker compose exec -T api npm run seed:professionals --silent || echo "Aviso: o conteudo dos arquitetos nao foi aplicado (veja: docker compose logs api)."

# Conteudo completo das 24 lojas (descricao, logo, galeria, contato, produtos, servicos e cupons).
# Idempotente: so completa o que falta e nunca sobrescreve o que a propria loja editou. Se falhar, o site segue no ar.
docker compose exec -T api npm run seed:lojas || echo "Aviso: seed:lojas falhou (veja: docker compose logs api); o site continua no ar."

echo "Memoria depois:"; free -m | sed -n '1,3p'
docker stats --no-stream --format '  {{.Name}}: {{.MemUsage}}' $(docker compose ps -q)
echo
echo "Site: $SITE_URL"
echo "API:  $API_URL/api/saude"
if [ "${BIND_ADDR:-0.0.0.0}" = 127.0.0.1 ]; then echo "(portas so locais: o proxy da VPS precisa apontar para 127.0.0.1:$WEB_PORT e /api/* para 127.0.0.1:$API_PORT)"; fi
