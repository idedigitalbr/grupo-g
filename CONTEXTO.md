# Contexto de trabalho: Grupo G+ (GMAIS PLUS)

Documento de passagem para outra pessoa ou outra conta do Claude continuar o trabalho do mesmo jeito. Snapshot de 18/12/2026, atualizado no fim do dia 19/12/2026 (ver a seÃ§Ã£o 7.1, que resume todas as decisÃµes de 19/12).

Ler nesta ordem: este arquivo, `CHECKLIST.md`, `DESIGN.md`, `ARCHITECTURE.md`.

## 0. AtenÃ§Ã£o antes de tudo

1. **O site pÃºblico estÃ¡ em dia (19/12).** CI e Deploy passaram no commit `cc70714` (12:57). Sempre conferir com `gh run list` depois do push. Ver seÃ§Ã£o 5.
2. Os cards da loja abrindo em modal jÃ¡ estÃ£o na `main` (ver seÃ§Ã£o 6).
3. **Os painÃ©is jÃ¡ estÃ£o em React.** Os 6 painÃ©is, o orÃ§amento, a validaÃ§Ã£o de cupom e as prÃ©vias `/evolucao` vivem em `src/panels/` e as rotas sÃ£o declarativas em `src/App.tsx`. NÃ£o existe mais motor legado nem ponte: os nomes `useLegacyData` e `Legacy*` viraram `useDemoData` (`src/pages/useDemoData.ts`) e `StoreRecord`, `ProfessionalRecord` etc. Os botÃµes dos painÃ©is usam `data-action`, tratado pelo `DashboardShell`. "CRM legado" e "pontos legados" que aparecem em telas sÃ£o conteÃºdo do cliente, nÃ£o cÃ³digo.
3. A pasta `docs/` Ã© sÃ³ local (estÃ¡ no `.gitignore`).

## 1. O projeto

- ProtÃ³tipo web navegÃ¡vel do ecossistema Grupo G+ (plataforma GMAIS PLUS): conecta clientes, arquitetos/profissionais, 24 lojas associadas, parceiros, colaboradores e administraÃ§Ã£o.
- NÃ£o Ã© marketplace transacional: o cliente monta o "Meu Projeto G+", escolhe quem recebe o briefing e a negociaÃ§Ã£o acontece fora da plataforma. HÃ¡ pontos, estrelas, ranking, Clube de Parceiros, eventos e CRM para lojistas.
- Tudo Ã© demonstraÃ§Ã£o: sem backend, sem login real, dados no navegador.
- Stack: React 19, TypeScript, Vite, React Router (`HashRouter`), Zustand, shadcn/ui, React Hook Form, Zod, Vitest, Playwright.
- RepositÃ³rio local: `D:\.GITHUB\sistemas\grupo-g` (Windows).
- Remoto: https://github.com/idedigitalbr/grupo-g (branch `main`, repositÃ³rio **pÃºblico**).
- Site: https://idedigitalbr.github.io/grupo-g/ (publica sozinho a cada push na `main`, se os testes passarem).
- Servidor local: http://localhost:5173/grupo-g/ (`npm run dev`, rodando oculto).

## 2. Regras permanentes de trabalho

1. **Direto na `main`**: commit e push sem pedir autorizaÃ§Ã£o. NÃ£o criar branch nem Pull Request, salvo necessidade tÃ©cnica real. Fluxo: MAIN â†’ desenvolver â†’ validar â†’ commit â†’ push.
2. Antes de mexer: `git pull --rebase`. Outras conversas mexem na mesma pasta: commitar sÃ³ os prÃ³prios arquivos e nunca descartar o que Ã© dos outros.
3. Validar antes de commitar: `npm run lint`, `npm run typecheck`, `npm test`.
4. **Comandos sempre ocultos**: nunca abrir janelas no PC da pessoa.
5. Toda resposta de trabalho comeÃ§a com `Tempo estimado: X/Y minutos` (X jÃ¡ andou, Y total), em ritmo de IA. Avisar o progresso no chat principal e quanto falta.
6. **Uma conversa (thread) por tarefa.** NÃ£o reaproveitar conversa de outro assunto.
7. Fazer o Ã³bvio sem perguntar. Pedido por print: resumir o que entendeu e jÃ¡ fazer. Os prints vÃªm do Canva, com anotaÃ§Ãµes em post-it; a anotaÃ§Ã£o Ã© a instruÃ§Ã£o.
8. **Conferir no navegador de verdade** antes de dizer que terminou.
9. PortuguÃªs simples e direto.
10. Depois do push, conferir se a publicaÃ§Ã£o passou (`gh run list`). Hoje isso nÃ£o foi conferido e o site ficou parado.

## 3. PadrÃµes de design jÃ¡ definidos

Detalhes em `DESIGN.md`.

- **shadcn/ui Ã© o padrÃ£o para tudo**, vestido com o tema Premium Gold. Sem segundo estilo visual.
- **Nada com cara de Windows antigo** (select, checkbox, radio, scrollbar, data): sempre componente ou estilo prÃ³prio (`native-ui.css`, `GSelect`).
- **Listas e diretÃ³rios**: 18 cards de inÃ­cio e botÃ£o **"Ver mais"** (nunca paginaÃ§Ã£o). `src/pages/LoadMore.tsx`. Com poucos itens, completar com dados de demonstraÃ§Ã£o. **ExceÃ§Ã£o:** a vitrine one page da loja (aba Vitrine) nÃ£o Ã© lista: mantÃ©m o mosaico (SeleÃ§Ã£o especial com 4 cards; ServiÃ§os da loja com 3, um grande e dois menores), sem banner promocional e sem "Ver mais" de carregar entre seÃ§Ãµes (19/12, voltou ao layout anterior ao commit 1ae1c5b, mantendo sem preÃ§o, badge de categoria e "Saber mais" no hover). **Segunda exceÃ§Ã£o, pedida pelo cliente:** a aba ServiÃ§os da loja abre com um ritmo completo de 11 cards (mosaico 1 grande + 2 menores, linha de 3, linha de 2 grandes, linha de 3 menores) e o "Ver mais" carrega o prÃ³ximo ritmo, sem banner no meio (seÃ§Ã£o 7.1).
- Sem tÃ­tulo de seÃ§Ã£o com contador acima das listas; filtros no topo.
- **Banner promocional a cada 3 linhas** de cards: usar `PromoGrid`; campanhas em `src/data/campaigns.ts`. **ExceÃ§Ã£o:** as subpÃ¡ginas da loja (`/lojas/:loja/produtos`, `servicos`, `cupons`, `dicas`, `sobre`) e as de arquiteto (`/profissionais/:nome/...`) nÃ£o tÃªm banner no meio da lista (pedido do cliente, 19/12); a regra de 18 cards + "Ver mais" continua. Banners seguem sÃ³ nos diretÃ³rios e listas gerais (lojas, arquitetos, catÃ¡logo, eventos, dicas gerais).
- **Fundo creme `#F7E7CC`** no modo claro do site todo (`--gp-page-bg` em `src/pages/theme.css`).
- **Hover padrÃ£o** dos cards e blocos clicÃ¡veis: cresce no lugar, borda dourada e sombra, igual no foco por teclado (`src/pages/card-glow.css`; card novo entra na lista ou usa `.gp-hover` / `.gp-hover-wide`). PainÃ©is e formulÃ¡rios ficam de fora. NÃ£o desliga com "reduzir movimento".
- **Header** sempre escuro em qualquer tema; sÃ³ a home tem a variaÃ§Ã£o transparente sobre o vÃ­deo. Some ao rolar para baixo, volta ao rolar para cima.
- **Mega menu**: sÃ³ no clique, modal centralizado, animaÃ§Ã£o fluida, X no canto, fundo bem escuro com blur.
- RodapÃ©: sÃ³ o logo G+ centralizado, com zoom, flutuaÃ§Ã£o e brilho no hover.
- Respiro interno dos cards em um lugar sÃ³: `src/card-padding.css`.

## 4. O que foi feito hoje (18/12), tudo na `main`

- Base: React + Vite publicado no GitHub Pages, home com vÃ­deo, header e rodapÃ© novos, login/cadastro em tela cheia, menus do header (cotaÃ§Ã£o, favoritos, conta).
- Listas com 18 cards e "Ver mais" em lojas, arquitetos, catÃ¡logo, dicas, campanhas, benefÃ­cios, eventos, Connect, cupons, avaliaÃ§Ãµes e perfis.
- **19/12, limpeza do cÃ³digo antigo:** o CSS base herdado do protÃ³tipo agora fica em `src/styles/` (nÃ£o existe mais `assets/css`, `assets/img` nem `public/assets/css`; fotos, logo e vÃ­deo ficam sÃ³ em `public/assets/`). SaÃ­ram ExplorePage, storeDemo, hero-art, clearSavedTheme e ~1.000 linhas de CSS de classes sem uso. Nenhuma dependÃªncia do `package.json` estava sobrando. Para achar CSS morto de novo, procurar classes que nÃ£o aparecem em nenhum `.ts`/`.tsx`/`.json` (cuidado com classes montadas por texto, como `pill-${tipo}`, e com seletores dentro de `:is()`).
- **19/12:** os painÃ©is tambÃ©m seguem a regra: listas curtas ganharam dados de exemplo (18 ou mais) e as tabelas longas usam `<Table paged>` (`src/panels/ui.tsx`) com "Ver mais". Dados novos entram em `src/data/demo/initialState.json` e chegam a quem jÃ¡ tem dados salvos pelo `moreListsSeed` (`src/stores/demoStore.ts`). Seed de missÃµes, pontos e ranking nÃ£o foi mexido (regras aguardam o cliente).
- **19/12:** chips de filtro acima de uma grade de cards (hoje sÃ³ `.gps-filter-chips`, abas Produtos e ServiÃ§os da loja) ocupam a largura exata da grade e ficam centralizados nela, em qualquer largura de tela. Novo chip de filtro acima de grade segue o mesmo padrÃ£o. Na loja com a barra lateral solta, `AsideAlign` (em `StoreProfilePage.tsx`) mede a distÃ¢ncia atÃ© o elemento com `data-aside-anchor` e publica `--gps-aside-shift` no `.gps-body`; o topo da barra desce atÃ© o topo dos cards. Para uma aba nova, basta marcar o primeiro bloco de cards com `data-aside-anchor` (sem a marca, barra e conteÃºdo comeÃ§am juntos).
- **PainÃ©is e prÃ©vias migrados para React** (`src/panels/`) e **motor antigo removido**; dados no Zustand (`src/stores/demoStore.ts`, `src/data/demo/`).
- shadcn/ui (completo em 19/12, ver seÃ§Ã£o 7), React Hook Form e Zod (o briefing do cliente em `src/panels/ProjectWizard.tsx` usa `projectSchema`; login e cadastro sÃ£o demonstrativos e nÃ£o tÃªm validaÃ§Ã£o).
- Banners promocionais globais.
- Busca, seleÃ§Ã£o de categorias e botÃµes dos cards no hover.
- **Sidebars de filtros** (lojas, arquitetos e catÃ¡logo): tÃ­tulo fixo em cima, botÃ£o fixo embaixo, sÃ³ o miolo rola. Nos diretÃ³rios hÃ¡ botÃ£o para encostar (integrada) ou soltar a barra, salvo em `gplus-directory-sidebar-v1`. Nota e avaliaÃ§Ãµes das lojas sÃ£o demonstrativas e vÃªm de `src/lib/storeRating.ts` (mesmo valor no card e na pÃ¡gina da loja).
- **19/12, barras laterais encostadas:** nos diretÃ³rios a barra de filtros encostada sobe atÃ© o fim do banner (a pÃ¡gina vira uma grade `.gpd-body` com categorias e resultados Ã  esquerda, centralizados) e os cards usam colunas automÃ¡ticas para aproveitar a largura. Na pÃ¡gina da loja a barra fica engatada (sticky) nos dois modos: sÃ³ o miolo rola (`.gps-sidebar-scroll`) e o botÃ£o "Solicitar orÃ§amento" fica fixo embaixo (`.gps-sidebar-foot`). O mega menu de categorias das lojas ganhou "Segmento a confirmar" para a soma bater com o total (24). O catÃ¡logo tem filtro prÃ³prio Ã  esquerda e nÃ£o usa essa barra.
- **Loja one page**: home da loja no layout do print; barra lateral flutuante por padrÃ£o que encosta no clique; barra de abas branca; tour em vÃ­deo com capa escura e janela quase em tela cheia; "Ver mais" no lugar das setas; faixa "Precisa de ajuda" depois do vÃ­deo; "Do material ao projeto" (ServiÃ§os da loja) depois de "SeleÃ§Ã£o especial", com o mosaico de 3 serviÃ§os colado logo abaixo, sem tÃ­tulo prÃ³prio (19/12: a seÃ§Ã£o "Materiais que valorizam seu projeto" foi removida porque tudo ali jÃ¡ Ã© "Produtos em destaque"); avaliaÃ§Ãµes sÃ³ na aba Sobre, em carrossel de 6.
- Lojas em cards horizontais (2 colunas) com selo e tags; a faixa "Sua loja no G+" virou banner entre os cards de `/lojas`.
- Arquitetos em lista escura (preta).
- **Arquiteto one page**: o card do diretÃ³rio virou o topo do perfil (preto nos dois temas); ao clicar em "Ver perfil" ele sobe crescendo atÃ© o topo (`src/components/ProfessionalCard.tsx`, `cardFlight.ts`). Falta a pessoa ver a animaÃ§Ã£o.
- Hover padrÃ£o em todos os cards e blocos.
- **19/12, sem preÃ§o e badges:** removidos preÃ§os e "Sob consulta" do catÃ¡logo, produto, seleÃ§Ã£o, janela da loja e cupons. Categorias dos cards viraram `CategoryBadge`. Na vitrine da loja, "SeleÃ§Ã£o especial" e "Materiais" tÃªm 24 itens de demonstraÃ§Ã£o, 18 de inÃ­cio e "Ver mais"; "Saber mais" sÃ³ aparece no hover (`interactions.css`). Os materiais agora sÃ£o grade de 3 colunas (nÃ£o mais mosaico). Ficaram de fora, por serem valores de negÃ³cio e nÃ£o preÃ§o de produto: faixa de investimento do briefing do cliente, valor estimado do CRM e valor da compra do comprovante de pontos; e o `price` do `appStore`/`marketplaceService` (camada antiga, sÃ³ usada em testes).

- **19/12, varredura geral (todas as rotas e painÃ©is, claro, escuro e 390px):** sem erro de console, sem estouro lateral e sem botÃ£o morto. Achado e corrigido: no modo escuro dos painÃ©is, tÃ­tulos, chips, abas ativas, botÃµes dourados e Ã­cones saÃ­am em preto sobre preto, porque `--plum` e `--secondary` sÃ£o a "tinta escura" do tema claro. Em `src/pages/theme.css` as duas variÃ¡veis viram a cor clara dentro de `.page-content`, `.topbar` e `.modal-card`, e os blocos que usam a variÃ¡vel como FUNDO (herÃ³is, `.pill-primary`, `.activity-icon` etc.) ficam fixados no escuro. Bloco claro novo no painel: se aparecer texto sumido no escuro, entrar na lista de "pinados" ou ganhar fundo escuro em `theme.css`.

## 5. Testes e publicaÃ§Ã£o (estado no fim do dia)

| VerificaÃ§Ã£o | SituaÃ§Ã£o |
|---|---|
| Lint e typecheck | passaram (com o trabalho sem commit junto) |
| Testes unitÃ¡rios | 106 passaram, 21 arquivos (rodando tudo, o PC Ã s vezes estoura memÃ³ria em 2 arquivos que passam sozinhos) |
| E2E no CI (commit `f48de47`) | 30 passaram, CI verde |
| Causa real da falha do a11y | `/entrar` e `/cadastro` estouravam 7px na lateral em 320px (tÃ­tulo com `white-space: nowrap`); o teste tambÃ©m levava ~25s, perto do limite de 30s |
| Conserto | `f48de47`: `auth.css` com tÃ­tulo que quebra linha, cartÃµes de perfil menores e `overflow-x: clip` no celular; `a11y.spec.ts` com `test.setTimeout(120_000)` e mensagem de estouro que aponta o elemento |
| Depois disso | o commit `50a43b3` (cards da loja em modal) quebrou `react-pages.spec.ts:141`; o teste foi ajustado em `1411d79` e a publicaÃ§Ã£o voltou a passar (19/12) |

**Primeira tarefa de quem pegar:** `gh run list`. Se a publicaÃ§Ã£o falhar, `gh run view --log-failed`.

## 6. Cards da loja em modal (feito)

- Os cards da loja (SeleÃ§Ã£o especial, materiais, produtos, serviÃ§os e dicas) abrem uma janela em vez de ir para outra pÃ¡gina: `src/pages/StoreCardModal.tsx` e `store-card-modal.css`; os cards chamam `onOpen`/`setDetail` em `StoreVitrine.tsx` e `StoreProfilePage.tsx`.
- A aba ServiÃ§os da loja Ã© o componente `src/pages/StoreServices.tsx` (estilos em `store-services.css`; reaproveita as classes `gpv-*` da Vitrine: cards do mosaico; a aba termina na lista, sem a faixa final de orÃ§amento). Os chips usam tipos de serviÃ§o mapeados por tÃ­tulo (`TYPE_BY_TITLE`); a lista usa os cards `gpv-material` num ritmo de 11 cards que se repete (mosaico 1+2, linha de 3, linha de 2, linha de 3 menores; `RHYTHM`), sem banner promocional, abre com um ritmo e o "Ver mais" carrega o prÃ³ximo; o tÃ­tulo "ConheÃ§a alguns projetos" fica acima dos chips; a pÃ¡gina `StoreProfilePage.tsx` sÃ³ entrega os itens. Os chips da aba Produtos continuam na pÃ¡gina.
- A janela mostra foto, categoria (badge), tÃ­tulo e texto, **sem preÃ§o** (o grupo nÃ£o trabalha com preÃ§os; em nenhum lugar do site aparece valor), com "Solicitar orÃ§amento" e, em produto cadastrado, "Adicionar Ã  seleÃ§Ã£o". Fecha com X, Esc ou clique fora.
- Conferido no navegador em `/lojas/breton` (claro, escuro e celular). Lint, typecheck e 104 testes passam.
- A pÃ¡gina da loja estÃ¡ liberada para trocar botÃµes por shadcn/ui.

## 7. Pendente

- **shadcn/ui estÃ¡ completo (19/12)**: nenhum `<button>`, campo de texto, radio ou barra deslizante nativo sobrou fora de `src/components/ui/`. Regra para telas novas: usar `Button` (`variant="bare"` quando a classe da tela dÃ¡ o visual), `Input` (`bare` idem), `RadioGroup`, `Checkbox`, `Slider` e `GSelect` (lista simples = `Select` do Radix; `mega` = modal prÃ³prio). Os controles com visual do protÃ³tipo antigo precisam de seletor com 2 classes em CSS, porque o reset de `button` do CSS antigo ganha de `:where()`.
- O estilo antigo do topo do perfil do arquiteto jÃ¡ foi removido de `professional-profile.css` (19/12).
- Mais prints do perfil do arquiteto devem chegar.
- ProduÃ§Ã£o (nada feito): backend, login real, banco, e-mail e WhatsApp, chat, pagamentos, logs, backups, domÃ­nio e hospedagem.

## 7.1 DecisÃµes de 19/12 em resumo (para retomar sem perguntar de novo)

**Regras de produto e conteÃºdo**
- **Sem preÃ§o em lugar nenhum** (cards, produto, seleÃ§Ã£o, janela da loja, cupons, "Sob consulta"): o grupo nÃ£o trabalha com preÃ§os. Cupom sÃ³ em percentual ou benefÃ­cio.
- **Categoria sempre em badge fina** (`CategoryBadge`, pÃ­lula de 18px; sobre foto escura usa `onPhoto`). ExceÃ§Ã£o nova: nos cards de foto da lista de ServiÃ§os a badge saiu de cima da foto (a categoria jÃ¡ estÃ¡ nos chips); o card mostra sÃ³ tÃ­tulo e subtÃ­tulo curto.
- **BotÃµes e setas sÃ³ no hover** (e no foco por teclado), sempre visÃ­veis no toque/celular: botÃµes de aÃ§Ã£o dos cards e a setinha redonda dos cards de foto (`.gpv-material-go`). Regras em `src/pages/interactions.css`; card novo entra nas listas desse arquivo.
- **Banners de publicidade sÃ³ nos diretÃ³rios e listas gerais** (lojas, arquitetos, catÃ¡logo, eventos, dicas gerais). **NÃ£o hÃ¡ banner** nas subpÃ¡ginas da loja (Produtos, ServiÃ§os, Cupons, Dicas, Sobre) nem nas do arquiteto; a regra de 18 cards + "Ver mais" continua nelas. Banner a cada 3 linhas continua sendo `PromoGrid`.
- **Fundo creme `#F7E7CC`** no modo claro do site todo; header sempre escuro.

**Listas e vitrine**
- **Vitrine da loja (one page)** mantÃ©m o mosaico: "SeleÃ§Ã£o especial" com 4 cards em linha e "ServiÃ§os da loja" (banner "Do material ao projeto" + mosaico de 3, um grande e dois menores). NÃ£o Ã© lista: sem "Ver mais" de carregar nem banner no meio.
- **Listas e diretÃ³rios:** 18 cards de inÃ­cio e "Ver mais" (nunca paginaÃ§Ã£o), sem tÃ­tulo com contador.
- **ExceÃ§Ã£o, aba ServiÃ§os da loja** (pedido do cliente): abre com um ritmo completo de **11 cards** (mosaico 1+2, linha de 3, linha de 2 grandes, linha de 3 menores), gap Ãºnico de 18px, e cada "Ver mais" carrega o prÃ³ximo ritmo. (Antes do ajuste final chegou a abrir com 6; o valor vigente Ã© 11, constante `PAGE_SIZE` em `StoreServices.tsx`.)
- **Chips de filtro** centralizados na largura do container dos cards; na aba ServiÃ§os eles abrem a pÃ¡gina, sem tÃ­tulo acima. Tipos de serviÃ§o: Consultoria, Projeto, Obra, Reformas (`TYPE_BY_TITLE`).
- **Sidebars de filtros** (lojas, arquitetos, catÃ¡logo): tÃ­tulo fixo em cima, botÃ£o fixo embaixo, sÃ³ o miolo rola; "Limpar tudo" sÃ³ aparece com filtro ativo; botÃ£o para encostar ou soltar a barra. Na loja, o topo da barra alinha com o topo do primeiro bloco da aba (`AsideAlign` + `data-aside-anchor`; na aba ServiÃ§os a Ã¢ncora Ã© o cartÃ£o de abertura).

**Aba ServiÃ§os da loja (`StoreServices.tsx`, `store-services.css`)**
- **Ordem (decidido 19/12):** a aba abre direto nos chips de filtro (sem banner "Do material ao projeto" e sem tÃ­tulo "ConheÃ§a nossos serviÃ§os" / "O que fazemos", que o cliente mandou apagar), depois o primeiro mosaico (1 grande + 2 menores), a linha de 3 cards (Vidros e esquadrias, Projeto ArquitetÃ´nico, Reforma Completa), o painel escuro "Como funciona" e o resto do ritmo com o "Ver mais". A aba termina na lista (sem faixa final "Vamos conversar sobre o seu projeto?"). Os chips ficam na linha de cima da grade da pÃ¡gina, idÃªntica Ã  da aba Produtos (`ServiceChips` em `StoreServices.tsx`, renderizado por `StoreProfilePage.tsx`; o tipo escolhido mora na pÃ¡gina), entÃ£o espaÃ§amento, largura e margens sÃ£o os mesmos de Produtos. A barra lateral alinha com o topo do primeiro mosaico (`data-aside-anchor` em `.gsv-list-wrap`), como Produtos alinha com os cards.
- **Painel "Como funciona"** (`.gsv-how`, seÃ§Ã£o prÃ³pria, aparece uma vez sÃ³, depois da linha de 3 cards que segue o primeiro mosaico): painel escuro de cantos arredondados (26px), fio dourado fino no topo, rÃ³tulo "PASSO A PASSO", tÃ­tulo no padrÃ£o de 38px com linha dourada e 4 passos ligados por fio dourado. Entrada com fade e subida, passos em sequÃªncia, fio que se desenha, Ã­cones com zoom e glow no hover. Sem animaÃ§Ã£o com `prefers-reduced-motion`. A onda do topo e o brilho foram removidos junto com o banner.
- **Cards da lista e do mosaico** (referÃªncia do cliente): foto clara e grande, cantos de 22px, degradÃª escuro firme sÃ³ na base (atÃ© ~48%), sÃ³ o tÃ­tulo em destaque (branco, negrito) e subtÃ­tulo curto apagado, seta redonda sÃ³ no hover. ProporÃ§Ãµes 2,1:1 na linha de 2 e 1,46:1 na de 3, iguais Ã s da referÃªncia (1,5:1 no celular).

**Cupons em formato de ticket (decidido 19/12)**
- Todos os cards de cupom (aba Cupons & Cashback da loja e aba Cupons do arquiteto) usam `CouponTicket.tsx` (`coupon-ticket.css`). Mesmo ticket "Ticket Gold" (bloco preto com a chamada dourada enorme + painel creme) nos dois temas, com painel direito BRANCO; o Black Card foi descartado. Lista em duas colunas (uma no celular), 8 cupons de inÃ­cio e "Ver mais" de 8 em 8 (exceÃ§Ã£o Ã  regra de 18, pedida pelo cliente em 19/12). Recortes por `mask`, sombra por `drop-shadow`, brilho no hover. A chamada grande ("10% OFF") vem do % no tÃ­tulo/regra ou do cÃ³digo (5 a 25, mÃºltiplo de 5); sem isso mostra "GRÃTIS" ou "G+ BENEFÃCIO". Nunca valor em reais.  O selo de validade passou a usar Ã­cone de calendÃ¡rio. Detalhes visuais no DESIGN.md (seÃ§Ã£o Componentes).

**PendÃªncias e dÃºvidas abertas**
- **Arquiteto one page:** esperando mais prints do cliente.
- **Faixas parecidas ainda existentes (dÃºvida aberta, nÃ£o mexer sem resposta):** "Vamos conversar sobre o seu projeto?" no perfil do arquiteto (`ProfessionalProfilePage.tsx`) e "Precisa de ajuda para o seu projeto?" na Vitrine da loja (`StoreVitrine.tsx`). O cliente sÃ³ mandou tirar da aba ServiÃ§os (feito). JÃ¡ foi perguntado se tira tambÃ©m desses dois.
- **TÃ­tulo de seÃ§Ã£o (decidido 19/12):** todos os tÃ­tulos de seÃ§Ã£o usam o mesmo padrÃ£o, `h2` 38px/42px/600, rÃ³tulo dourado espaÃ§ado e linha dourada curta (seÃ§Ã£o "TÃ­tulo de seÃ§Ã£o" do DESIGN.md). A lista da aba ServiÃ§os nÃ£o tem tÃ­tulo de seÃ§Ã£o (foi apagado a pedido do cliente).
- **AnimaÃ§Ãµes da abertura de ServiÃ§os:** o navegador de teste estÃ¡ com "reduzir movimento" ligado, entÃ£o a sequÃªncia de entrada nÃ£o foi vista rodando (sÃ³ o brilho da curva foi forÃ§ado e funciona). Conferir no navegador do cliente.
- **Carrossel de avaliaÃ§Ãµes:** existe apenas na aba **Sobre** da loja (6 avaliaÃ§Ãµes demonstrativas, trÃªs por vez, `StoreReviews` em `StoreProfilePage.tsx`); a Vitrine nÃ£o tem avaliaÃ§Ãµes.
- **Dependem do cliente** (seÃ§Ã£o 8) e **produÃ§Ã£o** (seÃ§Ã£o 7): nada comeÃ§a antes.
## 8. Aguardando o cliente

- VÃ­deo real do tour da loja e fotos em boa resoluÃ§Ã£o.
- Logo vetorial oficial, manual de marca e logos das lojas.
- Lista oficial das 24 lojas, autorizaÃ§Ã£o de marca e imagens, dados de cada loja e representantes.
- Regras de pontos, estrelas, missÃµes, ranking, prÃªmios, rateio, preÃ§os e planos, parceiros e colaboradores.
- Acesso ao CRM antigo, LGPD, cronograma das 12 sprints e ata da reuniÃ£o de 16/12.

## 9. Como retomar

```bash
git pull --rebase
npm ci
npm run dev        # http://localhost:5173/grupo-g/
npm run lint
npm run typecheck
npm test
npm run test:e2e
gh run list        # a publicaÃ§Ã£o passou?
```

Material interno (sÃ³ no PC, em `docs/`): `REGRAS-E-PREMISSAS.md`, `PENDENCIAS-PARA-VALIDACAO.md`, `MATRIZ-DE-ESCOPO.md`, `MAPA-DE-TELAS.md`.

## AtualizaÃ§Ã£o: pÃ¡ginas completas de serviÃ§o, produto e dica (19/12)

- Clicar em um card de serviÃ§o, produto ou dica da loja abre um modal grande com rolagem, com conteÃºdo completo e layout prÃ³prio: **serviÃ§o** (dossiÃª escuro, linha do tempo, incluso e nÃ£o incluso, referÃªncias), **produto** (galeria, abas, especificaÃ§Ãµes, materiais, onde usar) e **dica** (artigo de blog com Ã­ndice, citaÃ§Ã£o e checklist).
- As rotas /produto/:id e /dicas/:id usam os mesmos componentes (src/components/detail/DetailViews.tsx); o texto de exemplo fica em src/content/ (serviceContent, productContent, tipContent). Sem preÃ§o.
- Falta: texto prÃ³prio por produto (hoje por famÃ­lia) e uma rota prÃ³pria para serviÃ§o.

- 19/12 (ajuste): barra de abas do produto ocupa a largura toda e vira abas de verdade (mostra sÃ³ a seÃ§Ã£o clicada, padrÃ£o DescriÃ§Ã£o, indicador dourado). Toda pÃ¡gina de detalhe tem galeria de 5 fotos com ampliaÃ§Ã£o (Galeria do serviÃ§o, do produto e da dica). As fotos 04 (logotipo) e 16 (moedas) de public/assets/img/stitch nÃ£o sÃ£o fotos de ambiente e ficam fora do sorteio.

- **Topo do perfil do arquiteto:** a faixa (.gpa-top) Ã© sempre escura, nos dois temas, com a foto de capa (cover) escurecida ao fundo; o card do arquiteto no topo nÃ£o tem fundo prÃ³prio (19/12).
