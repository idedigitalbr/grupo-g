# Grupo G+ | Protótipo web

Protótipo demonstrativo do ecossistema Grupo G+. A entrada da aplicação usa React, TypeScript, Vite e React Router com `HashRouter`. A página `/sobre` já está em React; as demais telas e interações continuam no motor JavaScript legado enquanto a migração por módulos acontece.

## Requisitos

- Node.js 20.19+ ou 22.12+
- npm

## Executar

```bash
npm ci
npm run dev
```

## Verificações

```bash
npm run lint
npm run typecheck
npm test
npm run test:e2e
npm run build
npm run preview
```

O teste de fumaça verifica 264 rotas, 29 modais e 24 registros demonstrativos de lojas. Os testes E2E do Playwright cobrem a página inicial, `/sobre`, `#/lojas`, os ativos sob a base `/grupo-g/` e um viewport de celular. Instale Chromium com `npx playwright install chromium`.

## Limites desta etapa

Esta etapa não conclui a migração das telas para componentes React. O motor atual ainda usa JavaScript, `localStorage` e dados demonstrativos. Não há Zustand, camada de serviços mockados, autenticação real, backend ou sincronização entre dispositivos. O login e as permissões são apenas demonstrações locais.

O diretório `docs/` contém material de trabalho e fontes internas do projeto. Ele não deve ser publicado no repositório público sem revisão. A autorização de uso da marca e das imagens também precisa ser conferida antes da publicação do site.

## GitHub Pages

O Vite usa a base `/grupo-g/`. A configuração de CI e publicação fica em `.github/workflows/`. O site esperado é `https://idedigitalbr.github.io/grupo-g/` após configurar o Pages para GitHub Actions e publicar uma versão aprovada na branch `main`.
