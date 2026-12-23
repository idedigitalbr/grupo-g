# Grupo G+ · servidor (API, login, banco, CLI)

Do zero ao servidor rodando, no PC (sem Docker):

```powershell
cd server
npm install
copy .env.example .env     # primeira vez
npm run setup              # sobe o banco, cria as tabelas e carrega os dados de demonstração
npm run dev                # http://localhost:3100  (docs em /docs)
```

Comandos úteis:

| Comando | O que faz |
|---|---|
| `npm run db:start` / `db:stop` / `db:status` | liga, desliga e confere o PostgreSQL local (dados em `.data/`) |
| `npm run setup` | banco no ar + migrações + seed |
| `npm run lint` · `typecheck` · `test` | validações |
| `npm run gplus -- <comando>` | CLI (veja `docs/IA-E-API.md` na raiz do projeto) |

Na VPS (ou em um PC com Docker): `cp .env.example .env`, troque as senhas e a `BETTER_AUTH_SECRET`, depois `docker compose up -d --build`. O arquivo ainda não foi testado, por falta de Docker no PC de desenvolvimento.

Plano completo e estado do trabalho: `docs/PLANO-STACK.md` (raiz do projeto). O site (Vite; o GitHub Pages foi desligado em 23/12/2026) continua na raiz e não depende desta pasta.

## Site e API em domínios diferentes (VPS)

O login usa cookie de sessão. Em produção, publique o site e a API no mesmo site (por exemplo app.exemplo.com.br e api.exemplo.com.br, ou o mesmo domínio com o Caddy repartindo /api). Ajuste BETTER_AUTH_URL (endereço público da API) e CORS_ORIGINS (endereço do site) no .env. Em domínios totalmente diferentes o navegador não envia o cookie; nesse caso use a chave de acesso.
