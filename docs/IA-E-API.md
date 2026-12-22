# Operar o Grupo G+ por CLI, API e IA (ChatGPT, Codex, Claude)

Este guia mostra como qualquer pessoa, ou qualquer ferramenta de IA, opera a plataforma **no seu próprio perfil**, usando uma chave de acesso. Tudo passa pela mesma API (`/api/v1`) e pelas mesmas regras de permissão do site: a IA nunca enxerga nem muda mais do que a pessoa que lhe deu a chave.

Peças desta entrega (todas em `server/`):

| Peça | Para quê | Onde |
| --- | --- | --- |
| API REST (OpenAPI 3.1) | base de tudo | `/api/v1`, esquema em `/api/v1/openapi.json`, página `/docs` |
| CLI `gplus` | terminal, scripts, Codex e agentes de código | `server/cli/`, comando `gplus` |
| Servidor MCP | Claude (Code e Desktop), Codex e outras IAs com MCP | `gplus mcp` |
| Pacote ChatGPT (Actions) | GPT personalizado que lê e escreve na plataforma | `gplus actions` |
| `AGENTS.md` e `llms.txt` | instruções para agentes de código e IAs que leem o site | `server/AGENTS.md`, `server/public/llms.txt` (servido em `/llms.txt`) |

## 1. Antes de tudo: servidor no ar e uma chave

Servidor local (sem Docker, tudo oculto):

```powershell
cd D:\.GITHUB\grupo-g\server
npm install
npm run setup
npm run dev
```

O servidor sobe em `http://localhost:3100` (a porta vem do `package.json`; num worktree paralelo use a do seu `.env`).
`npm run setup` cria as contas de demonstração (uma por perfil, todas `@gplus.local`; a senha está em `server/src/lib/seed.ts`). **Elas existem só para uso local.**

Criar a chave e guardá-la neste computador, em um passo, com a senha do perfil:

```powershell
npm run gplus -- login --email arquiteto@gplus.local --name "Meu PC" --days 90
```

A senha é pedida com o texto escondido. Em scripts, use a variável `GPLUS_PASSWORD` ou `--password-stdin` (a senha **nunca** vai em opção de linha de comando, porque ficaria no histórico). A chave é gravada em `~/.gplus/config.json` (só o seu usuário lê). Para conferir:

```powershell
npm run gplus -- whoami
```

Se você já tem uma chave (criada em `POST /api/v1/keys` pela sessão do site), use `gplus login --token gplus_...`.

Dica: para digitar só `gplus`, rode uma vez `npm link` dentro de `server/`. Nos exemplos abaixo, `gplus ...` e `npm run gplus -- ...` são a mesma coisa.

## 2. Regras das chaves (leia, vale para todas as ferramentas)

1. **Uma chave por pessoa e por ferramenta.** Crie uma para o ChatGPT, outra para o Claude, outra para o Codex. Assim dá para revogar uma sem derrubar as outras e a auditoria mostra quem fez o quê.
2. **Escopo mínimo.** Dê só o que a ferramenta precisa: `--scopes projects:read,proposals:write`. Escopos aceitos: `colecao:read`, `colecao:write` (criar, editar e apagar), `colecao:create`, `colecao:update`, `colecao:delete`, `*:read`, `*:*`. O escopo só **restringe**: nunca dá mais do que o perfil já tem.
3. **Validade.** Prefira `--days 30` ou `--days 90` para IAs. Chaves sem validade só em casos de rotina fixa.
4. **Uma chave não cria outra chave.** Criar chave exige entrar com e-mail e senha (ou a sessão do site).
5. **Revogue** quando a pessoa sair, a ferramenta deixar de ser usada ou a chave aparecer em lugar errado: `gplus keys revoke <id>` ou `gplus logout --revoke`.
6. **Nunca** cole a chave em conversa, issue, print ou repositório. A plataforma guarda só o hash; o valor aparece uma única vez, na criação.
7. Administração: chave de admin com escopos limitados precisa de `backups:<ação>` para mexer em backups.
8. Tudo que uma chave grava entra na **auditoria** com o meio (`api`, `cli` ou `mcp`). Veja com `gplus audit --via mcp` (só administração).

## 3. A CLI `gplus`

Todo comando aceita `--json` (saída para máquinas), `--url` e `--key` (para uma chamada avulsa) e `-h`.
O endereço vem de `--url`, de `GPLUS_URL`, do arquivo de configuração ou, por último, de `http://localhost:3100`. A chave vem de `--key`, de `GPLUS_KEY` ou do arquivo.

| Comando | O que faz |
| --- | --- |
| `gplus login --token gplus_...` / `--email ...` | guarda a chave (ou cria uma pelo e-mail e senha) |
| `gplus logout [--revoke]` | esquece a chave (e revoga no servidor) |
| `gplus whoami` | quem você é e o que seu perfil pode fazer em cada coleção |
| `gplus config [show\|set url ...\|unset key\|path]` | endereço do servidor e arquivo de configuração |
| `gplus collections` | coleções que você pode ler |
| `gplus list <coleção> [-q texto] [--where campo=valor] [--limit N] [--after N] [--all]` | lista, 18 por vez ("Ver mais" com `--after`) |
| `gplus get <coleção> <id>` | mostra um registro |
| `gplus create <coleção> --set campo=valor ...` (ou `--data`, `--file`, entrada por pipe) | cria |
| `gplus update <coleção> <id> --set campo=valor` (`--replace` troca tudo) | altera |
| `gplus delete <coleção> <id> [--yes]` | apaga (pede confirmação) |
| `gplus export <coleção> [--out arquivo] [--format json\|ndjson]` / `export --all --out pasta` | salva registros em arquivo |
| `gplus import <coleção> <arquivo> [--upsert] [--dry-run]` | envia registros (sem `--upsert` só cria; `--upsert` grava em lote) |
| `gplus dashboard` | resumo do painel do perfil |
| `gplus keys [list\|create "nome"\|revoke <id>]` | chaves da sua conta |
| `gplus users [--role LOJISTA] [--status ativo]` | contas (só administração) |
| `gplus audit [--via mcp] [--collection projects] [--action update]` | auditoria (só administração) |
| `gplus backup [create\|list\|show <id>]` / `gplus restore <id> [--dry-run] [--yes]` | backups (só administração; a API faz cópia de segurança antes de restaurar) |
| `gplus seed` | carrega os dados de demonstração no banco local (roda neste computador) |
| `gplus mcp` | liga o servidor MCP (seção 4) |
| `gplus actions` | gera o pacote do ChatGPT (seção 5) |

Códigos de saída: `0` ok, `1` erro da API ou de execução (sem permissão, não encontrado...), `2` uso incorreto. Com `--json`, os erros saem em JSON no erro padrão (`{"error":{"code","message"}}`).

Exemplos:

```powershell
gplus list projects -q "reforma" --json
gplus create proposals --set title="Proposta Casa Alfa" --set value=18000
gplus update proposals PRO-1A2B3C4D --set status="Enviada"
gplus export proposals --out propostas.json
gplus import proposals propostas.json --upsert
```

### O que cada perfil faz (resumo; a matriz completa está em `/docs` e em `gplus whoami`)

| Perfil | Lê | Cria, edita, apaga |
| --- | --- | --- |
| Cliente | vitrines públicas e os próprios projetos, pedidos de orçamento, conversas, avisos | os próprios projetos, pedidos, suporte, privacidade |
| Arquiteto | vitrines, as próprias oportunidades, propostas, pontos e comprovantes | as próprias propostas e portfólio, comprovantes; edita o próprio perfil público |
| Lojista | vitrines, pedidos de orçamento e pontos da **própria loja**, leads e campanhas de CRM | produtos, cupons, campanhas, leads da **própria loja**; edita a própria loja |
| Parceiro | vitrines, benefícios do colaborador | os próprios benefícios do Clube e resgates |
| Colaborador | vitrines, benefícios do colaborador | os próprios resgates |
| Administração | tudo | tudo, com auditoria; usuários, auditoria e backups |

Se uma ferramenta tentar sair do limite, a API responde `403 sem_permissao` e a CLI e o MCP explicam o motivo. Registro de outra pessoa responde `404` (a plataforma nem revela que existe).

## 4. Servidor MCP (Claude, Codex e outras IAs)

`gplus mcp` fala o protocolo MCP por entrada e saída padrão (stdio). Cada pessoa liga o seu, com a **sua** chave. Variáveis: `GPLUS_URL` e `GPLUS_KEY`. Se você já fez `gplus login`, a chave do arquivo vale; mas em configuração de IA prefira passar `GPLUS_KEY` explicitamente.

Ferramentas expostas (a IA só vê estas sete):

| Ferramenta | Faz |
| --- | --- |
| `gplus_whoami` | perfil e permissões (a IA deve começar por aqui) |
| `gplus_list_collections` | coleções disponíveis e o que pode mudar em cada |
| `gplus_list` | lista com busca (`q`), filtros e "Ver mais" (`after`) |
| `gplus_get` | lê um registro |
| `gplus_create` | cria |
| `gplus_update` | altera campos (ou `replace: true` para trocar tudo) |
| `gplus_delete` | apaga, só com `confirm: true` |

Todas marcam o acesso como `mcp` na auditoria. Apagar é anunciado à IA como ação destrutiva, para o programa pedir a sua confirmação.

**Claude Code** (cria o registro no seu usuário):

```powershell
claude mcp add gplus --env GPLUS_URL=http://localhost:3100 --env GPLUS_KEY=gplus_SUA_CHAVE -- node D:\.GITHUB\grupo-g\server\cli\bin\gplus.mjs mcp
```

**Claude Desktop** (`%APPDATA%\Claude\claude_desktop_config.json`):

```json
{
  "mcpServers": {
    "gplus": {
      "command": "node",
      "args": ["D:\\.GITHUB\\grupo-g\\server\\cli\\bin\\gplus.mjs", "mcp"],
      "env": { "GPLUS_URL": "http://localhost:3100", "GPLUS_KEY": "gplus_SUA_CHAVE" }
    }
  }
}
```

**Codex** (`~/.codex/config.toml`):

```toml
[mcp_servers.gplus]
command = "node"
args = ["D:\\.GITHUB\\grupo-g\\server\\cli\\bin\\gplus.mjs", "mcp"]
env = { GPLUS_URL = "http://localhost:3100", GPLUS_KEY = "gplus_SUA_CHAVE" }
```

Teste: pergunte à IA "quem sou eu na plataforma Grupo G+?". Ela deve responder o seu perfil.

## 5. ChatGPT (GPT personalizado com Actions)

O ChatGPT lê um esquema OpenAPI e chama a API com a sua chave. Gere o pacote:

```powershell
gplus actions --out gplus-chatgpt --public-url https://SEU-ENDERECO-PUBLICO
```

A pasta recebe `openapi.json`, `instrucoes-gpt.md` e um `LEIA-ME.md` com o passo a passo. Resumo:

1. Crie uma chave só para o ChatGPT (`gplus keys create "ChatGPT da Maria" --email ... --days 90 --scopes ...`).
2. No ChatGPT: Explorar GPTs, Criar, Configurar.
3. Instruções: cole `instrucoes-gpt.md`.
4. Ações, Criar nova ação: cole `openapi.json`.
5. Autenticação: Chave de API, tipo Portador (Bearer), cole a chave `gplus_...`.
6. Teste: "quem sou eu?".

Pontos importantes:

- **O ChatGPT só enxerga endereços públicos com https.** Em `localhost` não funciona. Para testar antes da VPS use um túnel (cloudflared, ngrok), gere o pacote com `--public-url` apontando para ele, e feche o túnel e revogue a chave de teste depois.
- `gplus actions` (sem `--live`) gera um esquema genérico enxuto (8 operações, todas as coleções). Com `--live` usa o `/api/v1/openapi.json` do servidor, ajustado para o ChatGPT (autenticação Bearer, `operationId` em tudo, descrições até 300 caracteres).
- As operações que mudam dados vêm marcadas com `x-openai-isConsequential`, então o ChatGPT pede a sua confirmação antes de criar, alterar ou apagar.

## 6. Codex e outros agentes de código

- O arquivo `server/AGENTS.md` ensina o agente a operar a plataforma pela CLI. O `server/public/llms.txt` (servido em `/llms.txt`) resume a API para IAs que leem o site.
- Dê ao agente uma chave própria com escopo mínimo e use `--json`:

```powershell
$env:GPLUS_URL = "http://localhost:3100"; $env:GPLUS_KEY = "gplus_SUA_CHAVE"
gplus list projects --json
```

- Para ferramentas com MCP, prefira a seção 4.

## 7. Scripts e outras linguagens (API direta)

```powershell
$h = @{ Authorization = "Bearer $env:GPLUS_KEY"; "X-Gplus-Via" = "api" }
Invoke-RestMethod -Headers $h http://localhost:3100/api/v1/me
Invoke-RestMethod -Headers $h "http://localhost:3100/api/v1/projects?limit=18"
Invoke-RestMethod -Headers $h -Method Post -ContentType "application/json" -Body '{"title":"Casa Alfa"}' http://localhost:3100/api/v1/proposals
```

Contrato resumido: `GET /api/v1/{coleção}?limit&after&q&campo=valor` devolve `{ items, total, nextCursor, pageSize }`; `POST` na coleção devolve `201`; `GET`, `PATCH`, `PUT` e `DELETE` em `/api/v1/{coleção}/{id}`; `POST /api/v1/sync` envia até 500 operações de uma vez; erros sempre `{ "error": { "code", "message" } }`. O cabeçalho opcional `X-Gplus-Via: cli` ou `mcp` identifica o meio na auditoria.

## 8. Problemas comuns

| Mensagem | O que fazer |
| --- | --- |
| `Não consegui falar com o servidor` | o servidor não está no ar: `npm run dev`, e confira `gplus config` |
| `nao_autenticado` | chave ausente, errada, revogada ou expirada: `gplus login` |
| `sem_permissao` | o perfil (ou o escopo da chave) não permite: veja `gplus whoami` |
| `limite_excedido` | muitas chamadas seguidas (300 por minuto por chave): a CLI espera e tenta de novo sozinha |
| `ainda não tem a API de administração` | servidor desatualizado; atualize `server/` |
| ChatGPT não acha o servidor | o endereço precisa ser público e https (seção 5) |

## 9. Testes

`npm test` em `server/` roda os testes da CLI e do MCP em três camadas: contra um servidor simulado (`cli/*.test.ts`), contra as rotas verdadeiras da API e o banco de teste, com um perfil de cada tipo (`cli/integration.test.ts`: isolamento entre perfis, escopos, revogação, auditoria `cli` e `mcp`, export e import, backup e restauração) e o protocolo MCP de ponta a ponta.
