<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- BEGIN:gplus-agent-rules -->

## Grupo G+: como operar a plataforma (CLI, API e MCP)

Esta pasta contém a API da plataforma Grupo G+ (arquitetos, lojas e clientes). Se você é um agente (Codex, Claude, ChatGPT ou outro), opere os dados **pela CLI `gplus` ou pelo servidor MCP**, nunca direto no banco nem importando `src/lib/*` dentro de scripts de dados.

Guia completo: `../docs/IA-E-API.md`. Resumo da API para IAs: `public/llms.txt` (servido em `/llms.txt`).

### Primeiros passos

1. O servidor precisa estar no ar (`npm run dev`, porta 3100) e você precisa de uma chave de acesso `gplus_...` **do perfil que a pessoa autorizou**. Não crie contas nem chaves por conta própria: peça a chave à pessoa. Defina `GPLUS_URL` e `GPLUS_KEY` no ambiente (ou use `gplus login --token gplus_...`).
2. Comece por `gplus whoami --json`: mostra o perfil e o que ele pode ler, criar, editar e apagar em cada coleção.
3. Dentro de `server/`, use `npm run gplus -- <comando>` (ou `gplus <comando>` depois de `npm link`).

### Comandos que você vai usar

```text
gplus whoami --json                      quem sou eu e o que posso fazer
gplus collections --json                 coleções legíveis
gplus list <coleção> --json [-q texto] [--where campo=valor] [--after N]   18 por vez; "Ver mais" = --after <nextCursor>
gplus get <coleção> <id> --json
gplus create <coleção> --data '{"campo":"valor"}' --json
gplus update <coleção> <id> --set campo=valor --json     (muda só o que foi enviado)
gplus delete <coleção> <id> --yes                        (só se a pessoa pediu claramente)
gplus export <coleção> --out arquivo.json   |   gplus import <coleção> arquivo.json [--upsert] [--dry-run]
```

Códigos de saída: 0 ok, 1 erro da API (veja `code` e `message` no erro), 2 uso incorreto. Com `--json` os erros saem em JSON no erro padrão.

### Regras

- Respeite o perfil: se vier `sem_permissao` (403), explique que o perfil não permite. Não procure atalhos nem outra chave.
- Peça confirmação antes de criar, alterar ou apagar dados. Antes de importar em massa, rode `--dry-run`.
- Nunca invente dados nem registre dados pessoais de terceiros. Contas `@gplus.local` e textos de exemplo são demonstração.
- Nunca imprima, grave em arquivo versionado ou repita a chave `gplus_...`. Uma chave por ferramenta, escopo mínimo, revogue ao terminar (`gplus keys revoke <id>`).
- Rodar o servidor, o banco e a CLI localmente é permitido; não envie nada ao GitHub nem a serviços externos sem a pessoa pedir.

### Para quem mexe no código do servidor

- Testes: `npm test` (inclui `cli/`: servidor simulado, integração real com o banco de teste e protocolo MCP). `npm run lint` e `npm run typecheck` devem ficar verdes.
- A CLI e o MCP ficam em `cli/` e só falam HTTP com a API (contrato em `/api/v1/openapi.json`); toda regra de permissão mora no servidor (`src/lib/policy.ts`).

<!-- END:gplus-agent-rules -->