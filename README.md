# Grupo G+ | Protótipo web

Protótipo demonstrativo do ecossistema Grupo G+. A aplicação usa React, TypeScript, Vite, React Router com endereços normais (painéis em `/painel/<perfil>`), Zustand, shadcn/ui, React Hook Form e Zod. Todas as telas e painéis estão em React.

**Para continuar o trabalho, comece pelo [CONTEXTO.md](CONTEXTO.md)** e acompanhe o avanço no [CHECKLIST.md](CHECKLIST.md).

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

O teste de fumaça verifica 264 rotas, 29 modais e 24 registros demonstrativos de lojas. Os testes E2E do Playwright cobrem a home em desktop e celular (incluindo o vídeo de fundo), `/sobre`, diretórios de lojas e arquitetos, perfis de loja e profissional, catálogo, dicas, benefícios, campanhas, Connect, painéis internos (com sub-rota de cada perfil), menu público e os ativos sob a base `/grupo-g/`. Também rodam auditorias automáticas de acessibilidade (título único e em ordem, imagens com texto alternativo, campos rotulados, marcos de página) e de estouro lateral em 320, 390 e 768 px, além da verificação dos links internos e dos erros de console nas telas principais. Instale Chromium com `npx playwright install chromium`.

## Limites desta etapa

É um protótipo com dados demonstrativos no navegador: Zustand com persistência versionada (`src/stores/`) e serviços mockados (`src/services/`). Não há autenticação real, backend, envio externo de mensagens ou sincronização entre dispositivos. O login e as permissões são apenas demonstrações locais.

O diretório `docs/` contém material de trabalho e fontes internas do projeto. Ele não deve ser publicado no repositório público sem revisão. A autorização de uso da marca e das imagens também precisa ser conferida antes da publicação do site.

## GitHub Pages

O Vite usa a base `/grupo-g/`. A configuração de CI e publicação fica em `.github/workflows/`. O site publicado é `https://idedigitalbr.github.io/grupo-g/`, a partir da branch `main` via GitHub Actions.
