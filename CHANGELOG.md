# Changelog

## Painéis em /painel/<perfil>, sem `#` (22/12/2026)

- Os painéis agora ficam em `/painel/cliente`, `/painel/profissional`, `/painel/lojista`, `/painel/parceiro`, `/painel/colaborador` e `/painel/admin`, com os CRMs por baixo (ex.: `/painel/lojista/leads`). O site inteiro passou do `HashRouter` (`/#/lojas`) para o `BrowserRouter` (`/lojas`).
- Links antigos continuam funcionando: `/#/lojista`, `/#/lojas?q=x` e `/lojista/leads` redirecionam para o endereço novo.
- GitHub Pages: o build gera `404.html` (cópia do `index.html`), então abrir `/grupo-g/painel/lojista` direto funciona. No Vite local, `/painel/...` sem o `/grupo-g` redireciona para o endereço certo.
- Rotas centralizadas em `src/lib/routes.ts`; testes unitários e de navegador atualizados.

## Rota do serviço no arquiteto e texto próprio dos serviços (22/12/2026)

- Serviço do perfil do arquiteto com rota própria: `/profissionais/:nome/produtos/:servico` (link que pode ser copiado; ao fechar volta para a lista).
- 26 serviços ganharam texto, prazo e entregáveis próprios (`src/content/serviceOverrides.ts`). Novo teste garante a cobertura.
- Animações conferidas com movimento ligado.

## Auditoria de design e ajustes no perfil do arquiteto (22/12/2026)

- Rodado o detector da Impeccable em 11 telas: 189 achados caíram para 78.
- Vitrine do arquiteto: "Especialidades" com maiúscula e no padrão de título de seção; tiles maiores, com texto de 11px.
- Cards de especialidade e de serviço do arquiteto passam a ter o mesmo hover dos cards do diretório (borda dourada girando, brilho e zoom no ícone).
- "Conheça mais": removido o "Ver mais" do alto, mais espaço depois dos projetos e novo botão "Saber mais sobre nós" embaixo do vídeo; botões em pílula maiores (40px).
- Texto de no mínimo 11px nos chips do diretório de arquitetos, tags das lojas, nota do filtro e tag do ticket de cupom.
## Texto por produto, rota do serviço e Liquid Glass (22/12/2026)

- Os 37 produtos do catálogo de demonstração têm texto próprio na ficha (introdução, características, especificações e uma pergunta específica) em `src/content/productOverrides.ts`. Produtos novos cadastrados pelo lojista continuam usando o texto por família.
- Serviço com rota própria: `/lojas/:loja/servicos/:servico` abre a página completa do serviço (link que pode ser copiado). Ao fechar, volta para `/lojas/:loja/servicos`.
- Liquid Glass aplicado no botão de fechar da janela dos cards da loja e no painel lateral do header (cotação, favoritos e conta), com um único blur por tela (regras de FPS do DESIGN.md).
- Aba Sobre (loja e arquiteto): agora com 3 cards, Missão, Visão e Valores, em grade que se adapta à largura (3 colunas, 2 + faixa, ou 1). Botão verde "Pedir orçamento" removido, junto com o CSS sem uso.
- Menu flutuante da conta também em Liquid Glass. O header continua opaco (o teste do layout aprovado exige).
- Novo teste garante que todo produto do catálogo tem texto próprio. Playwright local: 30 de 30 passando.

## Perfil do arquiteto com o layout da loja (19/12/2026)

- O conteúdo do perfil do arquiteto agora usa o mesmo layout aprovado da loja: Vitrine, Projetos (catálogo com filtros), Serviços (grade em ritmo com "Como funciona"), Cupons (cashback e tickets novos), Dicas e Sobre (história, números, missão e visão, ficha e avaliações).
- Topo, banner, abas, banner final, header e rodapé do perfil continuam como estavam. Sem sidebar (one page).
- Textos adaptados para o profissional e o escritório; o botão de orçamento abre o pedido ao profissional. `/portfolio` abre a aba Projetos.

## Limpeza do código antigo (19/12/2026)

- Removidos ExplorePage, storeDemo, hero-art e a função clearSavedTheme, que ninguém usava.
- Removidas as cópias duplicadas de CSS (`public/assets/css`) e de fotos (`assets/img`); o CSS base foi para `src/styles/`.
- Tiradas do CSS cerca de 1.000 linhas de regras de classes que nenhuma tela usa mais, restos do protótipo em HTML. Conferido por estilos computados em 36 telas, claro e escuro, desktop e celular.

## V4.1: tudo em React (18/12/2026)

- Painéis e prévias migrados para React; motor JavaScript antigo removido e dados no Zustand.
- shadcn/ui (parcial), React Hook Form e Zod.
- Listas com 18 cards e "Ver mais" e banners promocionais a cada 3 linhas.
- Fundo creme no modo claro, hover padrão nos cards e controles sem visual nativo antigo.
- Nova home da loja (barra lateral alternável, tour em vídeo, avaliações em carrossel no Sobre).
- Lojas em cards horizontais, arquitetos em lista escura e card que vira o topo do perfil.

## V4.0: React/Vite e publicação no GitHub Pages

- Aplicação reestruturada em React, TypeScript e Vite com `HashRouter`, preservando a experiência legada durante a migração por módulos.
- Home reconstruída no visual Premium Gold, com header transparente, vídeo de fundo, logo dourada animada e texto "EM BREVE...".
- Diretórios de lojas e arquitetos em React, com filtros e busca.
- Perfil de loja fiel à vitrine Stitch e perfil de profissional em React.
- Página Sobre e cabeçalho público unificados no React e no legado.
- Zustand com persistência versionada e camada de serviços mockados.
- Testes unitários, smoke de rotas e E2E Playwright ampliados, com CI e deploy automáticos no GitHub Pages.
- Site publicado em https://idedigitalbr.github.io/grupo-g/.

## V3.0 — Premium Gold consolidado

- Mantida a estrutura de dados, rotas e módulos de negócio da V2, com nova camada de componentes de catálogo, vitrine e conteúdo.
- Analisadas as 23 páginas Stitch e reunidos os padrões pertinentes em uma única aplicação.
- Paleta Premium Gold, cabeçalho, sidebar, cards, tipografia editorial, formulários e estados visuais harmonizados.
- Catálogo filtrável, comparação, galeria, seleção de soluções, solicitação por loja e acompanhamento local.
- 24 minissites históricos e seis perfis profissionais demonstrativos com abas compartilhadas.
- Contato e atendimento administrativo, ajuda, dicas, carrossel, novos atalhos de navegação e CRM visual.
- Deduplicação de imagens e conversão para WebP; Tailwind compilado e ícones locais.
- Corrigido fechamento dos modais e vinculação de projetos às oportunidades.
- Checkout transacional substituído por orçamento conforme escopo G+.
- Testes de fumaça e auditoria DOM em Chromium, com resultados e limites documentados.


## V2.0 — Protótipo ampliado

- Reorganização do portal público com G+ Business e G+ Connect.
- Diretório de lojas com 24 minissites e sinalização de vínculo confirmado versus histórico a confirmar.
- Diretório profissional com perfis e portfólios demonstrativos.
- Jornada de cliente com Meu Projeto G+ em três etapas e seleção de profissionais.
- Painéis de cliente, profissional, lojista, parceiro, colaborador (subperfil) e administração.
- CRM Kanban por loja, catálogo, campanhas, cupons, pontos e equipe multi-loja.
- Programa de pontos, estrelas, missões, ranking, premiação e benefícios com regras históricas sinalizadas como pendentes.
- Clube de Parceiros com voucher de 15 minutos, validação por código e limite mensal demonstrativo.
- Benefícios para colaboradores em educação, saúde, gastronomia e serviços.
- Eventos, RSVP, check-in, NPS, conteúdo e moderação.
- CRM omnichannel demonstrativo, segmentação, relatórios, exportações e migração do legado.
- Simulador de rateio, governança de premiações, modelo econômico e ativos digitais.
- Roadmap com 12 sprints de referência e prévias de recursos pós-lançamento.
- Design responsivo, busca, filtros, mapa ilustrativo, modais e persistência local.
- Documentação de escopo, regras, rastreabilidade, pendências e QA.
