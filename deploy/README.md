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
Backup automático diário (pg_dump formato custom, com rotação):
```bash
cd /opt/grupo-g/deploy
sudo ./install-backup-cron.sh          # instala /etc/cron.d/grupo-g-backup (03:30 da VPS; outro horário: ./install-backup-cron.sh 04:15)
./backup-db.sh                         # roda agora: grava /opt/grupo-g/backups/db/gplus-AAAAMMDD-HHMMSSZ.dump (+ .sha256) e mantém os 7 mais novos
./restore-test.sh                      # prova que o dump mais novo restaura: carrega num banco temporário (gplus_restore_test), compara contagens e apaga
sudo ./install-backup-cron.sh --remove # desliga a rotina
```
- `BACKUP_DB_DIR` (pasta, padrão `/opt/grupo-g/backups/db`) e `BACKUP_DB_KEEP` (quantos manter, padrão 7) mudam o padrão; o log fica em `/var/log/grupo-g-backup.log`.
- O dump inclui todas as tabelas, inclusive `upload` (imagens de logo e fotos). Nenhum segredo é gravado nem lido pelos scripts (o `pg_dump` roda dentro do container do banco).
- Restaurar de verdade (só com o site parado ou em horário de baixo uso): `docker compose exec -T db pg_restore -U gplus -d gplus --clean --if-exists --no-owner --single-transaction < gplus-XXXX.dump`.
- Os scripts só usam o projeto Compose `gplus`; não tocam na loja nem em `/opt/comercial-do-norte`.
- Os dumps ficam na própria VPS. Cópia para fora da máquina continua pendente.
- Dump manual rápido (SQL texto): `docker compose exec -T db pg_dump -U gplus gplus | gzip > gplus-$(date +%F).sql.gz`


## Em produção hoje: VPS Comercial do Norte (23/12/2026)
- **Endereço:** https://grupog.appide.site (DNS A no Cloudflare, sem proxy). O endereço antigo `gplus.189-12-124-12.sslip.io` só redireciona para ele. Documentação da API: `/docs` e `/api/v1/openapi.json`.
- **Onde fica:** `/opt/grupo-g` na VPS (`.env` em `/opt/grupo-g/deploy/.env`, permissão 600, fora do Git). Containers `gplus-db-1`, `gplus-api-1`, `gplus-web-1` (projeto Compose `gplus`), volumes `gplus_dbdata` e `gplus_backups`, ouvindo só em `127.0.0.1:3110` (site) e `127.0.0.1:3111` (API).
- **Proxy:** o Caddy da VPS (`/etc/caddy/Caddyfile`) tem um bloco por nome; `/api/*` e `/docs*` vão para 3111, o resto para 3110. Antes de qualquer mudança no Caddyfile: copiar para `Caddyfile.bak-...`, `caddy validate`, `systemctl reload caddy`. As rotas da loja nunca são alteradas.
- **Pendência conhecida (`/llms.txt`):** o Caddy só encaminha `/api/*` e `/docs*` para a API (3111), então `/llms.txt` devolve a página do site. Ajuste (a fazer na VPS, com backup do Caddyfile): incluir `/llms.txt` na lista que vai para 3111 no bloco `grupog.appide.site`.
- **Primeiro deploy:** `./deploy.sh grupog.appide.site --behind-proxy --seed`.
- **Atualizar (depois de mudar o código):** enviar o código para `/opt/grupo-g` (`git archive HEAD` e `scp`, ou `git pull` se a VPS tiver acesso ao GitHub) e rodar `cd /opt/grupo-g/deploy && ./deploy.sh` (sem argumentos, reaproveita o `.env`).
- **Contas de demonstração:** `cliente@`, `arquiteto@`, `lojista@`, `parceiro@`, `colaborador@` e `admin@` + `gplus.local`. A senha é uma só para as seis, provisória, definida pelo responsável (`DEMO_PASSWORD` no `.env` da VPS); trocar antes de abrir ao público. Para trocar nas contas já criadas: rodar um script no container da API que atualize `account.password` com `(await auth.$context).password.hash(...)`.
- **Limite de login:** 3 tentativas a cada 10 segundos por endereço; acima disso a API responde 429.
- **Backups:** o volume `gplus_backups` guarda os backups feitos pela API; o dump manual está na seção "Backup do banco" acima. A rotina diária de dump do banco está na seção "Backup do banco" (a ativar com `install-backup-cron.sh`); falta ainda a cópia para fora da VPS.
- **Contas do diretório (24 lojas e 19 arquitetos):** `docker compose exec -T -e SEED_DEMO=1 api npm run seed:accounts` cria (sem duplicar) um usuário por loja (`lojaactualhome`) e por arquiteto (`marinacavalcante`), com a senha `DEMO_PASSWORD`. A senha das contas já existentes não muda; para trocar, veja o item da senha acima.


## Deploy automático (GitHub Actions → VPS)
- **Quando roda:** a cada push na `main`, **depois** que o CI do site (`CI`) e, se rodou, o `Server CI` terminam verdes (`.github/workflows/deploy-vps.yml`). Um deploy por vez; pushes em bloco entram em fila. Também dá para rodar à mão em Actions → "Deploy VPS" → Run workflow.
- **O que faz:** baixa o commit, confere a impressão digital do servidor, envia o código (`git archive`) por SSH e a VPS executa `~/gplus-ci/entry.sh`: dump do banco (`backup-db.sh`, se falhar não publica), copia o código por cima (nunca toca em `.env`, backups nem volumes) e roda `deploy.sh`. No fim o job confere `/api/saude` (API + banco) e a home; se falhar, o job fica vermelho com a mensagem. O log fica em `/opt/grupo-g/ci-deploy.log`.
- **Segurança:** chave SSH dedicada. A privada só existe no Secret `DEPLOY_SSH_KEY` do GitHub. A pública está em `~dev/.ssh/authorized_keys` com `restrict,command="/home/dev/gplus-ci/entry.sh"`: a chave não abre shell nem roda outro comando, só esse script (que fica fora do repositório). O repositório é público: o workflow só roda para push na própria `main` (nunca PR nem fork).
- **Trocar a chave:** gerar outra com `ssh-keygen -t ed25519`, trocar a linha `gplus-ci-deploy` no `authorized_keys` e atualizar o Secret (`gh secret set DEPLOY_SSH_KEY`). Para desligar: apagar a linha do `authorized_keys` ou o workflow.
- **Se um deploy quebrar:** o dump de antes está em `/opt/grupo-g/backups/db`; restaurar com `pg_restore` (veja `restore-test.sh` como exemplo) e conferir `docker compose logs api`.