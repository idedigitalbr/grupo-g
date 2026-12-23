# Arquitetura atual

A migração para React terminou: o motor JavaScript antigo foi removido.

## Onde fica cada coisa

| Pasta | Conteúdo |
|---|---|
| `src/pages/` | Telas públicas e seus estilos |
| `src/panels/` | Painéis por perfil, orçamento, cupom e prévias |
| `src/components/` | Componentes do projeto (`GSelect`, `PromoGrid`, `ProfessionalCard`) e `ui/` (shadcn) |
| `src/stores/`, `src/services/` | Estado (Zustand) e serviços simulados |
| `src/data/` | Dados de demonstração e campanhas |
| `src/lib/` | Regras de banners, tema e armazenamento seguro |
| `src/styles/` | CSS base herdado do protótipo (Tailwind compilado, `styles.css` e tokens Premium Gold em `premium.css`) |
| `public/` | Fotos, logo, vídeo e favicon servidos como estão |
| `src/styles/` | CSS base herdado do protótipo (Tailwind compilado, `styles.css` e tokens Premium Gold em `premium.css`) |
| `public/` | Fotos, logo, vídeo e favicon servidos como estão |
| `tests/e2e/` | Testes de navegador (Playwright) |

## Base

- React inicializa a aplicação em `src/main.tsx`.
- `BrowserRouter` com endereços normais, sem `#`. O prefixo do site (`/grupo-g/` no GitHub Pages) vem do `BASE_URL` do Vite e todas as rotas ficam em `src/lib/routes.ts` (`appHref`, `panelPath`). Os painéis ficam em `/painel/<perfil>` (cliente, profissional, lojista, parceiro, colaborador, admin) e os CRMs por baixo (ex.: `/painel/lojista/leads`).
- No GitHub Pages o `vite build` copia o `index.html` para `404.html`: endereço que não é arquivo (ex.: `/grupo-g/painel/lojista`) cai nele, o app abre e o React Router lê o caminho. No Vite local, `/painel/...` sem o `/grupo-g` é redirecionado para `/grupo-g/painel/...`.
- Links antigos continuam valendo: `/#/lojista` e `/lojista/leads` viram `/painel/lojista` e `/painel/lojista/leads` (`routeFromLegacyHash` em `src/main.tsx` e `App.tsx`, redirecionamento por rota em `App.tsx`).
- As telas públicas principais já são componentes React: home, Sobre, páginas institucionais, ajuda, dicas, contato, entrada/cadastro, catálogo, diretórios, perfis de loja e profissional, comparação, seleção e páginas de rede.
- Todos os painéis, o orçamento, a validação de cupom e as prévias são componentes React em `src/panels/` (`DashboardShell`, `RolePanel` e um arquivo por perfil).
- Zustand com persistência versionada em `src/stores/appStore.ts` e camada de serviços mockados em `src/services/`.
- Vite usa `/grupo-g/` como base de publicação.
- TypeScript valida todo o código React.
- O CSS base fica em `src/styles/` e é carregado por `src/global-styles.css`. Não há mais cópias de CSS ou fotos fora de `src/` e `public/`.

## shadcn/ui

Padrão de componentes do projeto, em `src/components/ui/` (configuração em `components.json`; adicionar com `npx shadcn@latest add <nome>`). Os componentes são vestidos com o Premium Gold (classes de `src/styles`), sem segunda identidade visual. O Tailwind roda pelo plugin do Vite, sem preflight e com prefixo `tw:` (`src/shadcn.css`). Botões usam `Button` (variante `bare` quando a tela dá o estilo), campos `Input`/`Textarea`, opções redondas `RadioGroup`, caixas `Checkbox`, barras `Slider`. Menus suspensos usam o `GSelect`: a lista simples é o `Select` do Radix (`ui/select.tsx`) e o mega menu é um modal próprio. Formulários usam React Hook Form e Zod.

## Dados de demonstração

Os exemplos ficam em `src/data/demo/` (JSON). O estado é guardado pelo Zustand em `src/stores/demoStore.ts`, na mesma chave do navegador de antes. `src/panels/demoEngine.ts` reúne consultas e regras; `actions.ts`, `modals.ts`, `Overlays.tsx` e `PublicActions.tsx` tratam botões e janelas.

## Publicação

Push na `main` dispara `ci.yml` (lint, typecheck, testes unitários, testes de navegador e build) e, se mexer em `server/`, o `server-ci.yml`. Não há deploy automático: o GitHub Pages foi desligado em 23/12/2026 e o site vai para uma VPS.

## Backend (server/, só local por enquanto)

Projeto à parte dentro do repositório (server/package.json próprio): Next.js 16 (rotas de API), Prisma 7, PostgreSQL 17 e Better Auth. O site da raiz não depende dele: sem VITE_API_URL roda a demonstração de sempre (é o modo que ia para o GitHub Pages, já desligado); com VITE_API_URL entra com login real e lê e grava no banco.

| Pasta | Conteúdo |
|---|---|
| server/src/lib/ | núcleo: collections.ts (coleções e permissões por perfil), policy.ts (can e 
eadFilter), 
ecords.ts (CRUD), ctor.ts (cookie ou chave), pikeys.ts, udit.ts, ackup.ts, openapi.ts |
| server/src/app/api/ | /api/auth (login), /api/v1/... (REST + OpenAPI em /api/v1/openapi.json), /api/saude; /docs e /llms.txt |
| server/cli/ | CLI gplus e servidor MCP (só falam HTTP com a API) |
| server/prisma/ | esquema e migrações |
| src/api/ (raiz) | cliente HTTP do site, sessão, sincronização do demoStore com o banco, PanelGate |

Os dados são "coleções" JSON por tipo (projetos, propostas, cupons, produtos etc.) até o cliente fechar as regras de negócio; login, chaves de acesso, auditoria e backups são tabelas próprias. O site continua trabalhando sobre o demoStore: ao entrar, ele é hidratado pelo banco e cada commit() envia só o que mudou (/api/v1/sync). Detalhes e estado: docs/PLANO-STACK.md, docs/IA-E-API.md e server/README.md.

## Dados e segurança

Sem API, os registros são demonstrativos e ficam no navegador (sem autenticação ou envio). Com a API local ligada há login, permissões no servidor, auditoria e backup (veja a revisão de segurança no docs/PLANO-STACK.md). Nunca armazenar credenciais ou dados reais de clientes sem antes cumprir os itens que aguardam o cliente (LGPD, regras de negócio) e subir em servidor configurado.

Parceiro e colaborador: cadastro próprio, "Em análise" até a equipe G+ aprovar (`server/src/lib/approval.ts`, coleções `partners` e `employees`). Ver CONTEXTO.md.
