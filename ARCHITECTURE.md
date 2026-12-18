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

## Compatibilidade temporária

O motor legado (`assets/js`) ainda é o dono do estado dos painéis. `react-bridge.js` expõe esse estado às telas React (`src/panels/engine.ts`) e impede que o motor desenhe as rotas já migradas. Botões com `data-action`, formulários com `data-form` e as janelas (modais) ainda são tratados pelo motor.

## Ainda não migrado

- Ações e janelas dos painéis para React, e o estado para o Zustand, para remover a ponte.
- React Hook Form e Zod nos formulários públicos e nas janelas.
- shadcn/ui (exige Tailwind no build; decidir antes, por causa da identidade única do DESIGN.md).

## Dados e segurança

Os registros são demonstrativos e ficam no navegador atual. Não há autenticação, autorização no servidor, sincronização, envio de mensagens ou backend. Não armazenar credenciais ou dados reais de clientes neste protótipo.
