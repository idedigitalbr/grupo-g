# Arquitetura atual e migração

## O que já mudou

- React inicializa a aplicação em `src/main.tsx`.
- `HashRouter` mantém a navegação compatível com GitHub Pages.
- As telas públicas principais já são componentes React: home, Sobre, páginas institucionais, ajuda, dicas, contato, entrada/cadastro, catálogo, diretórios, perfis de loja e profissional, comparação, seleção e páginas de rede.
- Os painéis internos (cliente, profissional, lojista, parceiro, colaborador, admin), orçamento e validação de cupom são montados dentro da árvore React pela `PanelPage`, que reaproveita os templates do motor legado.
- Zustand com persistência versionada em `src/stores/appStore.ts` e camada de serviços mockados em `src/services/`.
- Vite usa `/grupo-g/` como base de publicação.
- TypeScript valida todo o código React.
- CSS e ativos atuais foram mantidos; as telas não foram descartadas.

## Compatibilidade temporária

`src/App.tsx` carrega `assets/js/icons.js`, `premium.js`, `app.js` e `react-bridge.js` em ordem. Para as rotas ainda não migradas, o motor atual continua renderizando o conteúdo dentro de `#app`, tratando formulários e persistindo no `localStorage`. Nas rotas React, o container legado fica oculto e a tela React assume a navegação. Essa ponte mantém o protótipo disponível durante a migração gradual.

## Ainda não migrado

- Telas e componentes React por módulo.
- React Router declarativo para cada rota.
- React Hook Form, Zod e componentes shadcn/ui.
- Ampliar os testes unitários dos componentes React.

## Dados e segurança

Os registros são demonstrativos e ficam no navegador atual. Não há autenticação, autorização no servidor, sincronização, envio de mensagens ou backend. Não armazenar credenciais ou dados reais de clientes neste protótipo.
