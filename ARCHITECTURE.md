# Arquitetura atual e migração

## O que já mudou

- React inicializa a aplicação em `src/main.tsx`.
- `HashRouter` mantém a navegação compatível com GitHub Pages.
- As telas públicas principais já são componentes React: home, Sobre, páginas institucionais, ajuda, dicas, contato, entrada/cadastro, catálogo, diretórios, perfis de loja e profissional, comparação, seleção e páginas de rede.
- Todos os painéis, o orçamento, a validação de cupom e as prévias são componentes React em `src/panels/` (`DashboardShell`, `RolePanel` e um arquivo por perfil).
- Zustand com persistência versionada em `src/stores/appStore.ts` e camada de serviços mockados em `src/services/`.
- Vite usa `/grupo-g/` como base de publicação.
- TypeScript valida todo o código React.
- CSS e ativos atuais foram mantidos; as telas não foram descartadas.

## shadcn/ui

Padrão de componentes do projeto, em `src/components/ui/` (configuração em `components.json`; adicionar com `npx shadcn@latest add <nome>`). Os componentes são vestidos com o Premium Gold (classes de `assets/css`), sem segunda identidade visual. O Tailwind roda pelo plugin do Vite, sem preflight e com prefixo `tw:` (`src/shadcn.css`). Menus suspensos continuam no `GSelect`. Formulários usam React Hook Form e Zod.

## Compatibilidade temporária

O motor legado (`assets/js`) ainda guarda o estado. `react-bridge.js` o expõe às telas React (`src/panels/engine.ts`). As ações, janelas e formulários dos painéis já são React (`actions.ts`, `modals.ts`, `Overlays.tsx`).

## Ainda não migrado

- Estado e dados de demonstração para o Zustand, para remover o motor antigo e a ponte.
- Formulários públicos (contato, entrada, seleção) para React Hook Form e Zod.

## Dados e segurança

Os registros são demonstrativos e ficam no navegador atual. Não há autenticação, autorização no servidor, sincronização, envio de mensagens ou backend. Não armazenar credenciais ou dados reais de clientes neste protótipo.
