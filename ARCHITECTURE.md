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
- `HashRouter` mantém a navegação compatível com GitHub Pages.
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

Push na `main` dispara `ci.yml` e `deploy-pages.yml` (lint, typecheck, testes unitários, testes de navegador e build). Se um passo falhar, o site não é atualizado.

## Dados e segurança

Os registros são demonstrativos e ficam no navegador atual. Não há autenticação, autorização no servidor, sincronização, envio de mensagens ou backend. Não armazenar credenciais ou dados reais de clientes neste protótipo.
