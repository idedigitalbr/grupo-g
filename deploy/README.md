# Publicar o Grupo G+ completo numa VPS

Site (nginx) + API (Next.js) + PostgreSQL, em 3 containers com limite de memória.
Pensado para VPS pequena: ~800 MB no total em uso normal (banco 256 MB, API 512 MB, site 48 MB).

## Requisitos da VPS
- Linux com Docker e Docker Compose v2.
- Pelo menos 2 GB de RAM livres **durante o build** (o `next build` é pesado; depois do build o uso cai). Se a VPS for menor, crie 2 GB de swap antes.
- Portas livres: 80 (site) e 3100 (API). Para trocar, edite `WEB_PORT` e `API_PORT` em `deploy/.env` antes de subir.

## Subir
```bash
git clone https://github.com/idedigitalbr/grupo-g.git && cd grupo-g/deploy
./deploy.sh <IP-ou-dominio> --seed
```
- Na primeira vez o script cria `deploy/.env` com senhas aleatórias (esse arquivo fica só na VPS e nunca vai ao Git).
- `--seed` carrega as contas de demonstração; só vale na primeira vez (se o banco já tem usuários, é ignorado).
- Para atualizar: `git pull && ./deploy.sh` (sem argumentos; reaproveita o `.env`).
- `--https` só se houver certificado na frente (ex.: Caddy); sem ele o login funciona em `http` puro.

## Contas de demonstração
`cliente@`, `arquiteto@`, `lojista@`, `parceiro@`, `colaborador@` e `admin@` + `gplus.local`.
Senha padrão `GPlus@Demo2026` (ou o valor de `DEMO_PASSWORD` no `.env`).

## Conferir
- Site: `http://<IP>/`
- API: `http://<IP>:3100/api/saude` (deve responder `ok: true`)
- Memória: `docker stats --no-stream`

## Backup do banco
```bash
docker compose exec -T db pg_dump -U gplus gplus | gzip > gplus-$(date +%F).sql.gz
```
