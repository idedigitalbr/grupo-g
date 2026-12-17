# Arquitetura atual e migração

## O que já mudou

- React inicializa a aplicação em `src/main.tsx`.
- `HashRouter` mantém a navegação compatível com GitHub Pages.
- `/sobre` é a primeira rota renderizada por um componente React.
- Vite usa `/grupo-g/` como base de publicação.
- TypeScript valida o shell e o carregamento do app.
- CSS e ativos atuais foram mantidos; as telas não foram descartadas.

## Compatibilidade temporária

`src/App.tsx` carrega `assets/js/icons.js`, `premium.js` e `app.js` em ordem. Para as rotas ainda não migradas, o motor atual continua renderizando o conteúdo dentro de `#app`, tratando formulários e persistindo no `localStorage`. Na rota `/sobre`, o container legado fica oculto e a tela React assume a navegação. Essa ponte mantém o protótipo disponível durante a migração gradual.

## Ainda não migrado

- Telas e componentes React por módulo.
- React Router declarativo para cada rota.
- Zustand e persistência versionada.
- Camada de serviços mockados compartilhada.
- React Hook Form, Zod e componentes shadcn/ui.
- Testes unitários dos novos componentes.

## Dados e segurança

Os registros são demonstrativos e ficam no navegador atual. Não há autenticação, autorização no servidor, sincronização, envio de mensagens ou backend. Não armazenar credenciais ou dados reais de clientes neste protótipo.
