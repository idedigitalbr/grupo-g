# Contexto de trabalho: Grupo G+ (GMAIS PLUS)

Documento de passagem para outra pessoa ou outra conta do Claude continuar o trabalho do mesmo jeito. Snapshot de 18/12/2026, atualizado no fim do dia 19/12/2026 (ver a seção 7.1, que resume todas as decisões de 19/12).

Ler nesta ordem: este arquivo, `CHECKLIST.md`, `DESIGN.md`, `ARCHITECTURE.md`.

## 0. Atenção antes de tudo

1. **GitHub Pages desligado (23/12).** O site não é mais publicado lá e o workflow `deploy-pages.yml` foi removido; o endereço antigo saiu do ar. Sobra o CI de testes (`ci.yml`) e o `server-ci.yml`. Conferir com `gh run list` depois do push. O próximo passo é preparar tudo para publicar em uma VPS (bloco "Preparar para a VPS" no fim deste arquivo). Onde o texto abaixo fala em "Deploy" ou "publicação no Pages", é histórico.
2. Os cards da loja abrindo em modal já estão na `main` (ver seção 6).
3. **Moldura e CRM dos painéis (23/12).** `DashboardShell` usa `ShellSidebar` (menu escuro com seções, recolhe em ícones, estado em `gplus-sidebar-collapsed`) e `ShellHeader` (busca, tema, avisos e menu da conta com Radix DropdownMenu), com estilos em `src/panels/shell.css`. Os kanbans (CRM do arquiteto/admin em `shared.tsx` e leads da loja em `StorePanel.tsx`) usam `Kanban.tsx` (@dnd-kit/core) e `kanban.css`; o select "Etapa de …" continua em cada card como alternativa. Referência de UX: CRM Bio (pipeline, leads), visto no Chrome do usuário em 23/12.
3a. **CRM no menu (23/12).** Cada perfil com funil tem um único item "CRM" no grupo COMERCIAL: arquiteto `/painel/profissional/crm`, lojista `/painel/lojista/leads`, admin "Funil global" `/painel/admin/leads`. No arquiteto, "Oportunidades" e "Propostas" são abas da página (`?aba=oportunidades`, `?aba=propostas`; componentes em `ArchitectWork.tsx`); as rotas antigas `/painel/profissional/oportunidades` e `/propostas` redirecionam para elas. Campanhas e Cupons da loja ficam em MARKETING. No admin, `/painel/admin/crm` virou "Comunicação omnichannel". Os cards do funil movem por arrastar ou pelo menu "..." do card (não há mais select no card). **Quadro (23/12, `Kanban.tsx` + `kanbanConfig.ts`):** a coluna cresce para baixo com os cards e a página rola (sem barra dentro da coluna); a barra lateral (`.kb-hscroll`) fica fixa no rodapé da tela e acompanha o quadro. O topo da etapa tem recolher (ícone de painel, esquerda, só no hover da coluna), nome (clique duplo, F2 ou o lápis que flutua no canto do título ao passar o mouse nele renomeia) e `+` (novo card naquela etapa). Com o mouse parado ~1 s entre dois cards o espaço cresce (empurrando os vizinhos) com o esqueleto do card novo e "Adicionar novo" (`data-action` `new-lead` / `new-opportunity`, destino em `data-id` via `encodeAddTarget`); entre duas colunas a faixa se alarga com o esqueleto da etapa nova (no celular, o botão fica no fim do quadro). Nomes, etapas criadas, ordem e recolhidas ficam em `localStorage` (`gplus-kanban:<quadro>`); o dado do card segue com o nome original da etapa. Topo e filtros se reorganizam por container query (`.crm-cq`), com o menu aberto ou fechado.
3a2. **Empresas e contatos e Pós-venda (23/12).** A aba `contatos` virou "Empresas e contatos" (`CrmContacts.tsx`): agenda salva em `engine.state.crmContacts` (tipo pessoa ou empresa, cargo, e-mail, telefone, cidade, etiquetas, anotações), com busca, filtro Todos/Empresas/Pessoas, ficha e formulário próprios (Dialog + GSelect, sem `data-action`, porque o `DashboardShell` ignora cliques de dentro de portais). Quem só existe no funil aparece como "Do funil" e vira registro da agenda ao salvar. A aba `posvenda` (`CrmAfterSales.tsx`) lista todo atendimento concluído; o registro (`afterSales`, id `AS-<id do card>`) nasce ao pedir avaliação ou atualizar (situação, nota 1-5, próximo contato por datas prontas, anotações). A ficha do card do funil ganhou "Anotações" (campo `notes` na oportunidade ou no lead). Regras puras e dados de exemplo em `crmData.ts`; gravação em `crmActions.ts`. Escopo de quem vê: `scopeFor(role, loja)` = `profissional`, id da loja ou `admin` (admin vê tudo). Na API: coleções `crmContacts` e `afterSales` (`server/src/lib/collections.ts`), arquiteto só o que é dele e lojista só o da loja, campo `store` forçado para a loja do lojista; viajam pelo `/api/v1/sync` como as outras listas. Com a API ligada a lista vem do banco (começa vazia); sem API, usa os exemplos de `seedContacts()`. Testes: `crmData.test.ts`, `tests/e2e/crm-tabs.spec.ts` e o bloco "CRM: agenda de contatos e pós-venda" em `server/tests/permissions.test.ts`.
3b. **Os painéis já estão em React.** Os 6 painéis, o orçamento, a validação de cupom e as prévias `/evolucao` vivem em `src/panels/` e as rotas são declarativas em `src/App.tsx`. Não existe mais motor legado nem ponte: os nomes `useLegacyData` e `Legacy*` viraram `useDemoData` (`src/pages/useDemoData.ts`) e `StoreRecord`, `ProfessionalRecord` etc. Os botões dos painéis usam `data-action`, tratado pelo `DashboardShell`. "CRM legado" e "pontos legados" que aparecem em telas são conteúdo do cliente, não código.
3. A pasta `docs/` é só local (está no `.gitignore`).

## 1. O projeto

- Protótipo web navegável do ecossistema Grupo G+ (plataforma GMAIS PLUS): conecta clientes, arquitetos/profissionais, 24 lojas associadas, parceiros, colaboradores e administração.
- Não é marketplace transacional: o cliente monta o "Meu Projeto G+", escolhe quem recebe o briefing e a negociação acontece fora da plataforma. Há pontos, estrelas, ranking, Clube de Parceiros, eventos e CRM para lojistas.
- Tudo é demonstração: sem backend, sem login real, dados no navegador.
- Stack: React 19, TypeScript, Vite, React Router (`BrowserRouter`, endereços sem `#`; painéis em `/painel/<perfil>`), Zustand, shadcn/ui, React Hook Form, Zod, Vitest, Playwright.
- Repositório local: `D:\.GITHUB\grupo-g` (Windows).
- Remoto: https://github.com/idedigitalbr/grupo-g (branch `main`, repositório **público**).
- Site: sem endereço público no momento (GitHub Pages desligado em 23/12). Vai para uma VPS; enquanto isso, só local.
- **Animações aprovadas pelo usuário (22/12):** hover dourado dos cards, zoom do ícone e a chegada do topo do perfil. Não alterar sem pedido.
- **Envio ao GitHub (22/12):** o usuário pediu o commit e o deploy; os 12 commits do dia foram enviados para a `main` depois de lint, typecheck, 112 testes unitários e 30 do Playwright passarem. Antes disso o trabalho do dia ficou só em localhost.
- **Aba Sobre (22/12):** `StoreAbout.tsx` é um componente único da loja e do perfil do arquiteto (`owner="profissional"`). Tem 3 cards minimalistas e centralizados (ícone de vidro em cima, título só "Missão", "Visão" ou "Valores", texto leve de 13px, sem frase dourada no rodapé, foto do tema no topo: equipe projetando, casa ao entardecer, reunião de equipe) numa grade por container query, o carrossel de avaliações fica só ali (não vai para a Vitrine) e não há botão verde de orçamento (o pedido é o "Solicitar orçamento" da sidebar).
- **Skill de design padrão:** Impeccable (detalhes na seção "Impeccable" do DESIGN.md). As skills foram instaladas no projeto em 22/12 (`.claude/skills/impeccable`, sem hooks). Comandos: `/impeccable audit|critique|polish|layout|typeset|animate`; o detector roda com `.claude/skills/impeccable/scripts/impeccable.cmd detect <url>`.
- Servidor local: http://localhost:3001/grupo-g/ (`npm run dev -- --port 3001`, rodando oculto; padrão do vite é 5173).

## 2. Regras permanentes de trabalho

1. **Direto na `main`**: commit e push sem pedir autorização. Não criar branch nem Pull Request, salvo necessidade técnica real. Fluxo: MAIN → desenvolver → validar → commit → push.
2. Antes de mexer: `git pull --rebase`. Outras conversas mexem na mesma pasta: commitar só os próprios arquivos e nunca descartar o que é dos outros.
3. Validar antes de commitar: `npm run lint`, `npm run typecheck`, `npm test`.
4. **Comandos sempre ocultos**: nunca abrir janelas no PC da pessoa.
5. Toda resposta de trabalho começa com `Tempo estimado: X/Y minutos` (X já andou, Y total), em ritmo de IA. Avisar o progresso no chat principal e quanto falta.
6. **Uma conversa (thread) por tarefa.** Não reaproveitar conversa de outro assunto.
7. Fazer o óbvio sem perguntar. Pedido por print: resumir o que entendeu e já fazer. Os prints vêm do Canva, com anotações em post-it; a anotação é a instrução.
8. **Conferir no navegador de verdade** antes de dizer que terminou.
9. Português simples e direto.
10. Depois do push, conferir se o CI passou (`gh run list`). Não há mais deploy automático (Pages desligado em 23/12).

## 3. Padrões de design já definidos

Detalhes em `DESIGN.md`.

- **shadcn/ui é o padrão para tudo**, vestido com o tema Premium Gold. Sem segundo estilo visual.
- **Nada com cara de Windows antigo** (select, checkbox, radio, scrollbar, data): sempre componente ou estilo próprio (`native-ui.css`, `GSelect`).
- **Listas e diretórios**: 18 cards de início e botão **"Ver mais"** (nunca paginação). `src/pages/LoadMore.tsx`. Com poucos itens, completar com dados de demonstração. **Exceção:** a vitrine one page da loja (aba Vitrine) não é lista: mantém o mosaico (Seleção especial com 4 cards; Serviços da loja com 3, um grande e dois menores), sem banner promocional e sem "Ver mais" de carregar entre seções (19/12, voltou ao layout anterior ao commit 1ae1c5b, mantendo sem preço, badge de categoria e "Saber mais" no hover). **Segunda exceção, pedida pelo cliente:** a aba Serviços da loja abre com um ritmo completo de 11 cards (mosaico 1 grande + 2 menores, linha de 3, linha de 2 grandes, linha de 3 menores) e o "Ver mais" carrega o próximo ritmo, sem banner no meio (seção 7.1).
- Sem título de seção com contador acima das listas; filtros no topo.
- **Banner promocional a cada 3 linhas** de cards: usar `PromoGrid`; campanhas em `src/data/campaigns.ts`. **Exceção:** as subpáginas da loja (`/lojas/:loja/produtos`, `servicos`, `cupons`, `dicas`, `sobre`) e as de arquiteto (`/profissionais/:nome/...`) não têm banner no meio da lista (pedido do cliente, 19/12); a regra de 18 cards + "Ver mais" continua. Banners seguem só nos diretórios e listas gerais (lojas, arquitetos, catálogo, eventos, dicas gerais).
- **Fundo creme `#F7E7CC`** no modo claro do site todo (`--gp-page-bg` em `src/pages/theme.css`).
- **Hover padrão** dos cards e blocos clicáveis: cresce no lugar, borda dourada e sombra, igual no foco por teclado (`src/pages/card-glow.css`; card novo entra na lista ou usa `.gp-hover` / `.gp-hover-wide`). Painéis e formulários ficam de fora. Não desliga com "reduzir movimento".
- **Header** sempre escuro em qualquer tema; só a home tem a variação transparente sobre o vídeo. Some ao rolar para baixo, volta ao rolar para cima.
- **Mega menu**: só no clique, modal centralizado, animação fluida, X no canto, fundo bem escuro com blur.
- Rodapé: só o logo G+ centralizado, com zoom, flutuação e brilho no hover.
- Respiro interno dos cards em um lugar só: `src/card-padding.css`.
- **Liquid Glass é a identidade visual do Grupo G+ (decidido 19/12):** efeito estilo Apple (blur suave de 6px, borda dourada translúcida, brilho e reflexo). Usar sempre que couber, com FPS alto: classe reutilizável `.lg-glass` em `src/liquid-glass.css` (variantes `--flat` sem blur, para listas, e `--light`, para fundo claro; tom pela variável `--lg-bg`). Blur baixo (4px no celular), nunca em listas longas, sem `will-change` fixo. Já aplicado em: topo do arquiteto, busca do hero dos diretórios, setas do slider da vitrine da loja e badge de categoria sobre foto (versão sem blur). Receita completa em `DESIGN.md`.

## 4. O que foi feito hoje (18/12), tudo na `main`

- Base: React + Vite publicado no GitHub Pages, home com vídeo, header e rodapé novos, login/cadastro em tela cheia, menus do header (cotação, favoritos, conta).
- Listas com 18 cards e "Ver mais" em lojas, arquitetos, catálogo, dicas, campanhas, benefícios, eventos, Connect, cupons, avaliações e perfis.
- **19/12, limpeza do código antigo:** o CSS base herdado do protótipo agora fica em `src/styles/` (não existe mais `assets/css`, `assets/img` nem `public/assets/css`; fotos, logo e vídeo ficam só em `public/assets/`). Saíram ExplorePage, storeDemo, hero-art, clearSavedTheme e ~1.000 linhas de CSS de classes sem uso. Nenhuma dependência do `package.json` estava sobrando. Para achar CSS morto de novo, procurar classes que não aparecem em nenhum `.ts`/`.tsx`/`.json` (cuidado com classes montadas por texto, como `pill-${tipo}`, e com seletores dentro de `:is()`).
- **19/12:** os painéis também seguem a regra: listas curtas ganharam dados de exemplo (18 ou mais) e as tabelas longas usam `<Table paged>` (`src/panels/ui.tsx`) com "Ver mais". Dados novos entram em `src/data/demo/initialState.json` e chegam a quem já tem dados salvos pelo `moreListsSeed` (`src/stores/demoStore.ts`). Seed de missões, pontos e ranking não foi mexido (regras aguardam o cliente).
- **19/12:** chips de filtro acima de uma grade de cards (hoje só `.gps-filter-chips`, abas Produtos e Serviços da loja) ocupam a largura exata da grade e ficam centralizados nela, em qualquer largura de tela. Novo chip de filtro acima de grade segue o mesmo padrão. Na loja com a barra lateral solta, `AsideAlign` (em `StoreProfilePage.tsx`) mede a distância até o elemento com `data-aside-anchor` e publica `--gps-aside-shift` no `.gps-body`; o topo da barra desce até o topo dos cards. Para uma aba nova, basta marcar o primeiro bloco de cards com `data-aside-anchor` (sem a marca, barra e conteúdo começam juntos).
- **Painéis e prévias migrados para React** (`src/panels/`) e **motor antigo removido**; dados no Zustand (`src/stores/demoStore.ts`, `src/data/demo/`).
- shadcn/ui (completo em 19/12, ver seção 7), React Hook Form e Zod (o briefing do cliente em `src/panels/ProjectWizard.tsx` usa `projectSchema`; login e cadastro são demonstrativos e não têm validação).
- Banners promocionais globais.
- Busca, seleção de categorias e botões dos cards no hover.
- **Sidebars de filtros** (lojas, arquitetos e catálogo): título fixo em cima, botão fixo embaixo, só o miolo rola. Nos diretórios há botão para encostar (integrada) ou soltar a barra, salvo em `gplus-directory-sidebar-v1`. Nota e avaliações das lojas são demonstrativas e vêm de `src/lib/storeRating.ts` (mesmo valor no card e na página da loja).
- **19/12, barras laterais encostadas:** nos diretórios a barra de filtros encostada sobe até o fim do banner (a página vira uma grade `.gpd-body` com categorias e resultados à esquerda, centralizados) e os cards usam colunas automáticas para aproveitar a largura. Na página da loja a barra fica engatada (sticky) nos dois modos: só o miolo rola (`.gps-sidebar-scroll`) e o botão "Solicitar orçamento" fica fixo embaixo (`.gps-sidebar-foot`). O mega menu de categorias das lojas ganhou "Segmento a confirmar" para a soma bater com o total (24). O catálogo tem filtro próprio à esquerda e não usa essa barra.
- **Loja one page**: home da loja no layout do print; barra lateral flutuante por padrão que encosta no clique; barra de abas branca; tour em vídeo com capa escura e janela quase em tela cheia; "Ver mais" no lugar das setas; faixa "Precisa de ajuda" depois do vídeo; "Do material ao projeto" (Serviços da loja) depois de "Seleção especial", com o mosaico de 3 serviços colado logo abaixo, sem título próprio (19/12: a seção "Materiais que valorizam seu projeto" foi removida porque tudo ali já é "Produtos em destaque"); avaliações só na aba Sobre, em carrossel de 6.
- Lojas em cards horizontais (2 colunas) com selo e tags; a faixa "Sua loja no G+" virou banner entre os cards de `/lojas`.
- Arquitetos em lista escura (preta).
- **Arquiteto one page**: o card do diretório virou o topo do perfil (preto nos dois temas); ao clicar em "Ver perfil" ele sobe crescendo até o topo (`src/components/ProfessionalCard.tsx`, `cardFlight.ts`). Falta a pessoa ver a animação.
- Hover padrão em todos os cards e blocos.
- **19/12, sem preço e badges:** removidos preços e "Sob consulta" do catálogo, produto, seleção, janela da loja e cupons. Categorias dos cards viraram `CategoryBadge`. Na vitrine da loja, "Seleção especial" e "Materiais" têm 24 itens de demonstração, 18 de início e "Ver mais"; "Saber mais" só aparece no hover (`interactions.css`). Os materiais agora são grade de 3 colunas (não mais mosaico). Ficaram de fora, por serem valores de negócio e não preço de produto: faixa de investimento do briefing do cliente, valor estimado do CRM e valor da compra do comprovante de pontos; e o `price` do `appStore`/`marketplaceService` (camada antiga, só usada em testes).

- **19/12, varredura geral (todas as rotas e painéis, claro, escuro e 390px):** sem erro de console, sem estouro lateral e sem botão morto. Achado e corrigido: no modo escuro dos painéis, títulos, chips, abas ativas, botões dourados e ícones saíam em preto sobre preto, porque `--plum` e `--secondary` são a "tinta escura" do tema claro. Em `src/pages/theme.css` as duas variáveis viram a cor clara dentro de `.page-content`, `.topbar` e `.modal-card`, e os blocos que usam a variável como FUNDO (heróis, `.pill-primary`, `.activity-icon` etc.) ficam fixados no escuro. Bloco claro novo no painel: se aparecer texto sumido no escuro, entrar na lista de "pinados" ou ganhar fundo escuro em `theme.css`.

## 5. Testes e publicação (estado no fim do dia)

| Verificação | Situação |
|---|---|
| Lint e typecheck | passaram (com o trabalho sem commit junto) |
| Testes unitários | 106 passaram, 21 arquivos (rodando tudo, o PC às vezes estoura memória em 2 arquivos que passam sozinhos) |
| E2E no CI (commit `f48de47`) | 30 passaram, CI verde |
| Causa real da falha do a11y | `/entrar` e `/cadastro` estouravam 7px na lateral em 320px (título com `white-space: nowrap`); o teste também levava ~25s, perto do limite de 30s |
| Conserto | `f48de47`: `auth.css` com título que quebra linha, cartões de perfil menores e `overflow-x: clip` no celular; `a11y.spec.ts` com `test.setTimeout(120_000)` e mensagem de estouro que aponta o elemento |
| Depois disso | o commit `50a43b3` (cards da loja em modal) quebrou `react-pages.spec.ts:141`; o teste foi ajustado em `1411d79` e a publicação voltou a passar (19/12) |

**Primeira tarefa de quem pegar:** `gh run list`. Se o CI falhar, `gh run view --log-failed`.

## 6. Cards da loja em modal (feito)

- Os cards da loja (Seleção especial, materiais, produtos, serviços e dicas) abrem uma janela em vez de ir para outra página: `src/pages/StoreCardModal.tsx` e `store-card-modal.css`; os cards chamam `onOpen`/`setDetail` em `StoreVitrine.tsx` e `StoreProfilePage.tsx`.
- A aba Serviços da loja é o componente `src/pages/StoreServices.tsx` (estilos em `store-services.css`; reaproveita as classes `gpv-*` da Vitrine: cards do mosaico; a aba termina na lista, sem a faixa final de orçamento). Os chips usam tipos de serviço mapeados por título (`TYPE_BY_TITLE`); a lista usa os cards `gpv-material` num ritmo de 11 cards que se repete (mosaico 1+2, linha de 3, linha de 2, linha de 3 menores; `RHYTHM`), sem banner promocional, abre com um ritmo e o "Ver mais" carrega o próximo; o título "Conheça alguns projetos" fica acima dos chips; a página `StoreProfilePage.tsx` só entrega os itens. Os chips da aba Produtos continuam na página.
- A janela mostra foto, categoria (badge), título e texto, **sem preço** (o grupo não trabalha com preços; em nenhum lugar do site aparece valor), com "Solicitar orçamento" e, em produto cadastrado, "Adicionar à seleção". Fecha com X, Esc ou clique fora.
- Conferido no navegador em `/lojas/breton` (claro, escuro e celular). Lint, typecheck e 104 testes passam.
- A página da loja está liberada para trocar botões por shadcn/ui.

## 7. Pendente

- **Envio de imagens (23/12):** `POST /api/v1/files` (só logado, PNG/JPG/WebP até 1,5 MB, tipo conferido pelos bytes, 300 por conta) guarda a imagem na tabela `upload` do banco e `GET /api/v1/files/<id>` entrega publicamente com cache longo (`server/src/lib/uploads.ts`). No site, `prepareImage` reduz a foto e, online e logado, envia e devolve o endereço público; sem API devolve data URL como antes. Sem pasta/volume novo na VPS. O backup JSON (`backup.ts`) ainda NÃO inclui a tabela `upload` (só o pg_dump completo leva as imagens): incluir antes de depender dele. A VPS precisa rodar a migração `20261223160000_uploads` (o container da API já roda `prisma migrate deploy` ao subir).

- **Selo "Verificado" (23/12):** componente `src/components/VerifiedSeal.tsx` (tooltip shadcn em `ui/tooltip.tsx`). Aparece em loja/arquiteto quando `verified === true`. Esse valor vem do servidor em `_meta.verified` (`withVerified` em `server/src/lib/records.ts`: há usuário ativo com `storeSlug`/`professionalSlug` igual ao id) e `src/api/sync.ts` copia para `dbStores`/`dbProfessionals`. Nunca guardar flag manual no front. Sem API (demonstração) ninguém tem selo.

- **shadcn/ui está completo (19/12)**: nenhum `<button>`, campo de texto, radio ou barra deslizante nativo sobrou fora de `src/components/ui/`. Regra para telas novas: usar `Button` (`variant="bare"` quando a classe da tela dá o visual), `Input` (`bare` idem), `RadioGroup`, `Checkbox`, `Slider` e `GSelect` (lista simples = `Select` do Radix; `mega` = modal próprio). Os controles com visual do protótipo antigo precisam de seletor com 2 classes em CSS, porque o reset de `button` do CSS antigo ganha de `:where()`.
- O estilo antigo do topo do perfil do arquiteto já foi removido de `professional-profile.css` (19/12).
- Mais prints do perfil do arquiteto devem chegar.
- Produção (nada feito): backend, login real, banco, e-mail e WhatsApp, chat, pagamentos, logs, backups, domínio e hospedagem.

## 7.1 Decisões de 19/12 em resumo (para retomar sem perguntar de novo)

**Regras de produto e conteúdo**
- **Sem preço em lugar nenhum** (cards, produto, seleção, janela da loja, cupons, "Sob consulta"): o grupo não trabalha com preços. Cupom só em percentual ou benefício.
- **Categoria sempre em badge fina** (`CategoryBadge`, pílula de 18px; sobre foto escura usa `onPhoto`). Exceção nova: nos cards de foto da lista de Serviços a badge saiu de cima da foto (a categoria já está nos chips); o card mostra só título e subtítulo curto.
- **Botões e setas só no hover** (e no foco por teclado), sempre visíveis no toque/celular: botões de ação dos cards e a setinha redonda dos cards de foto (`.gpv-material-go`). Regras em `src/pages/interactions.css`; card novo entra nas listas desse arquivo.
- **Banners de publicidade só nos diretórios e listas gerais** (lojas, arquitetos, catálogo, eventos, dicas gerais). **Não há banner** nas subpáginas da loja (Produtos, Serviços, Cupons, Dicas, Sobre) nem nas do arquiteto; a regra de 18 cards + "Ver mais" continua nelas. Banner a cada 3 linhas continua sendo `PromoGrid`.
- **Fundo creme `#F7E7CC`** no modo claro do site todo; header sempre escuro.

**Listas e vitrine**
- **Vitrine da loja (one page)** mantém o mosaico: "Seleção especial" com 4 cards em linha e "Serviços da loja" (banner "Do material ao projeto" + mosaico de 3, um grande e dois menores). Não é lista: sem "Ver mais" de carregar nem banner no meio.
- **Listas e diretórios:** 18 cards de início e "Ver mais" (nunca paginação), sem título com contador.
- **Exceção, aba Serviços da loja** (pedido do cliente): abre com um ritmo completo de **11 cards** (mosaico 1+2, linha de 3, linha de 2 grandes, linha de 3 menores), gap único de 18px, e cada "Ver mais" carrega o próximo ritmo. (Antes do ajuste final chegou a abrir com 6; o valor vigente é 11, constante `PAGE_SIZE` em `StoreServices.tsx`.)
- **Chips de filtro** centralizados na largura do container dos cards; na aba Serviços eles abrem a página, sem título acima. Tipos de serviço: Consultoria, Projeto, Obra, Reformas (`TYPE_BY_TITLE`).
- **Sidebars de filtros** (lojas, arquitetos, catálogo): título fixo em cima, botão fixo embaixo, só o miolo rola; "Limpar tudo" só aparece com filtro ativo; botão para encostar ou soltar a barra. Na loja, o topo da barra alinha com o topo do primeiro bloco da aba (`AsideAlign` + `data-aside-anchor`; na aba Serviços a âncora é o cartão de abertura).

**Aba Serviços da loja (`StoreServices.tsx`, `store-services.css`)**
- **Ordem (decidido 19/12):** a aba abre direto nos chips de filtro (sem banner "Do material ao projeto" e sem título "Conheça nossos serviços" / "O que fazemos", que o cliente mandou apagar), depois o primeiro mosaico (1 grande + 2 menores), a linha de 3 cards (Vidros e esquadrias, Projeto Arquitetônico, Reforma Completa), o painel escuro "Como funciona" e o resto do ritmo com o "Ver mais". A aba termina na lista (sem faixa final "Vamos conversar sobre o seu projeto?"). Os chips ficam na linha de cima da grade da página, idêntica à da aba Produtos (`ServiceChips` em `StoreServices.tsx`, renderizado por `StoreProfilePage.tsx`; o tipo escolhido mora na página), então espaçamento, largura e margens são os mesmos de Produtos. A barra lateral alinha com o topo do primeiro mosaico (`data-aside-anchor` em `.gsv-list-wrap`), como Produtos alinha com os cards.
- **Painel "Como funciona"** (`.gsv-how`, seção própria, aparece uma vez só, depois da linha de 3 cards que segue o primeiro mosaico): painel escuro de cantos arredondados (26px), fio dourado fino no topo, rótulo "PASSO A PASSO", título no padrão de 38px com linha dourada e 4 passos ligados por fio dourado. Entrada com fade e subida, passos em sequência, fio que se desenha, ícones com zoom e glow no hover. Sem animação com `prefers-reduced-motion`. A onda do topo e o brilho foram removidos junto com o banner.
- **Cards da lista e do mosaico** (referência do cliente): foto clara e grande, cantos de 22px, degradê escuro firme só na base (até ~48%), só o título em destaque (branco, negrito) e subtítulo curto apagado, seta redonda só no hover. Proporções 2,1:1 na linha de 2 e 1,46:1 na de 3, iguais às da referência (1,5:1 no celular).

**Cupons em formato de ticket (decidido 19/12)**
- Todos os cards de cupom (aba Cupons & Cashback da loja e aba Cupons do arquiteto) usam `CouponTicket.tsx` (`coupon-ticket.css`). Mesmo ticket "Ticket Gold" (bloco preto com a chamada dourada enorme + painel creme) nos dois temas, com painel direito BRANCO; o Black Card foi descartado. Lista em duas colunas (uma no celular), 8 cupons de início e "Ver mais" de 8 em 8 (exceção à regra de 18, pedida pelo cliente em 19/12). Recortes por `mask`, sombra por `drop-shadow`, brilho no hover. A chamada grande ("10% OFF") vem do % no título/regra ou do código (5 a 25, múltiplo de 5); sem isso mostra "GRÁTIS" ou "G+ BENEFÍCIO". Nunca valor em reais.  O selo de validade passou a usar ícone de calendário. Os dois cartões escuros da Vitrine da loja (Cupom de Boas-Vindas e Cashback) também usam o mesmo `CouponTicket` (props `headline` e `link`); o layout antigo (`gps-promo-*`) e o CSS sem uso foram removidos, então não existe mais cupom no estilo velho. Detalhes visuais no DESIGN.md (seção Componentes).

**Pendências e dúvidas abertas**
- **Arquiteto one page:** esperando mais prints do cliente.
- **Faixas parecidas (decidido em 22/12: ficam, não tirar):** "Vamos conversar sobre o seu projeto?" no perfil do arquiteto (`ProfessionalProfilePage.tsx`) e "Precisa de ajuda para o seu projeto?" na Vitrine da loja (`StoreVitrine.tsx`). O cliente só mandou tirar da aba Serviços (feito). Já foi perguntado se tira também desses dois.
- **Título de seção (decidido 19/12):** todos os títulos de seção usam o mesmo padrão, `h2` 38px/42px/600, rótulo dourado espaçado e linha dourada curta (seção "Título de seção" do DESIGN.md). A lista da aba Serviços não tem título de seção (foi apagado a pedido do cliente).
- **Animações da abertura de Serviços:** o navegador de teste está com "reduzir movimento" ligado, então a sequência de entrada não foi vista rodando (só o brilho da curva foi forçado e funciona). Conferir no navegador do cliente.
- **Carrossel de avaliações:** existe apenas na aba **Sobre** da loja (6 avaliações demonstrativas, três por vez, com setas e pontos; `StoreReviews` em `StoreAbout.tsx`); a Vitrine não tem avaliações.
- **Dependem do cliente** (seção 8) e **produção** (seção 7): nada começa antes.
## 8. Aguardando o cliente

- Vídeo real do tour da loja e fotos em boa resolução.
- Logo vetorial oficial, manual de marca e logos das lojas.
- Lista oficial das 24 lojas, autorização de marca e imagens, dados de cada loja e representantes.
- Regras de pontos, estrelas, missões, ranking, prêmios, rateio, preços e planos, parceiros e colaboradores.
- Acesso ao CRM antigo, LGPD, cronograma das 12 sprints e ata da reunião de 16/12.

## 9. Como retomar

```bash
git pull --rebase
npm ci
npm run dev -- --port 3001   # http://localhost:3001/grupo-g/
npm run lint
npm run typecheck
npm test
npm run test:e2e
gh run list        # o CI passou?
```

Material interno (só no PC, em `docs/`): `REGRAS-E-PREMISSAS.md`, `PENDENCIAS-PARA-VALIDACAO.md`, `MATRIZ-DE-ESCOPO.md`, `MAPA-DE-TELAS.md`.

## Atualização: páginas completas de serviço, produto e dica (19/12)

- Clicar em um card de serviço, produto ou dica da loja abre um modal grande com rolagem, com conteúdo completo e layout próprio: **serviço** (dossiê escuro, linha do tempo, incluso e não incluso, referências), **produto** (galeria, abas, especificações, materiais, onde usar) e **dica** (artigo de blog com índice, citação e checklist).
- As rotas /produto/:id e /dicas/:id usam os mesmos componentes (src/components/detail/DetailViews.tsx); o texto de exemplo fica em src/content/ (serviceContent, productContent, tipContent). Sem preço.
- Falta: texto próprio por produto (hoje por família) e uma rota própria para serviço.

- 19/12 (ajuste): barra de abas do produto ocupa a largura toda e vira abas de verdade (mostra só a seção clicada, padrão Descrição, indicador dourado). Toda página de detalhe tem galeria de 5 fotos com ampliação (Galeria do serviço, do produto e da dica). As fotos 04 (logotipo) e 16 (moedas) de public/assets/img/stitch não são fotos de ambiente e ficam fora do sorteio.

- **Topo do perfil do arquiteto:** a faixa (.gpa-top) é sempre escura, nos dois temas, com a foto de capa (cover) escurecida ao fundo; o card do arquiteto no topo tem fundo escuro em degradê (opaco à esquerda, mais transparente à direita), e o filtro escuro da foto também vai de bem escuro (esquerda) a quase transparente (direita); nome em fonte menor; o card usa efeito Liquid Glass (blur do fundo, brilho e borda translúcida dourada, esquerda bem mais escura) (19/12).
- **Perfil do arquiteto (22/12):** Sobre o profissional tem texto maior e ícones de redes (Instagram, LinkedIn, Facebook, WhatsApp e site, dados de exemplo) logo abaixo; Especialidades alinhadas à esquerda, com a última linha de cards sempre preenchida (`src/lib/rowSpans.ts`); sem a nota sobre perfil demonstrativo. O botão do tour é 'Sobre nós'. A foto do Sofá modular linho e da dica do sofá é a `photo-13.webp` (sofá bege visível).
- **Auditoria Impeccable (22/12, segunda rodada):** 122 achados caíram para 42. O ouro do claro agora é `#836216` (4,5:1). Exceções do ticket e do EM BREVE ficam em `.impeccable/config.json`. Escaneamento por URL continua listando os kickers aprovados e essas exceções. Texto com `text-wrap: pretty`/`balance` em `theme.css`.
- **Impeccable à risca (22/12):** o usuário mandou seguir a skill ao pé da letra. 0 achados em 61 telas (computador) e 25 (celular). Cinza secundário é o token `--ink-muted-2` em `theme.css`. Não reintroduzir kickers acima de títulos, gradiente no texto, listras decorativas nem brilho dourado. Ver DESIGN.md.
- **Estado enviado (22/12):** tudo do dia está na `main` do GitHub (último commit de código `0537ccb`), com CI e Deploy verdes. O site publicado já mostra o perfil do arquiteto novo, a aba Sobre e os tickets lisos.

## Stack backend em server/ (22/12/2026, só local)

- **O que é:** app Next.js 16 + Prisma 7 + PostgreSQL 17 + Better Auth, em server/ (projeto independente, package.json próprio). O site Vite da raiz e o GitHub Pages não dependem dele e não mudaram. Enviado ao GitHub em 22/12 por pedido do usuário (main, CI e Deploy verdes; o Pages publica só o modo demonstração).
- **Plano e estado:** docs/PLANO-STACK.md (checklist por pedaços de 30 min). Decisões: dados em "coleções" JSON por tipo (Record) até o cliente fechar as regras; tabelas tipadas só para login, chaves, auditoria e backups; uma única função de autorização (server/src/lib/policy.ts, matriz em collections.ts).
- **Como rodar (PC, sem Docker):** cd server, 
pm install, copiar .env.example para .env, 
pm run setup (sobe o PostgreSQL embutido na porta 5433, migra e semeia), 
pm run dev (porta 3100, docs em /docs). 
pm run db:reset recria tudo. Testes: 
pm test (banco descartável gplus_test).
- **Contas de demonstração (só locais):** cliente, rquiteto, lojista (loja bontempo), parceiro, colaborador e dmin, todas @gplus.local; a senha está em server/src/lib/seed.ts (DEMO_PASSWORD). Nunca usar em produção; o seed é bloqueado com NODE_ENV=production.
- **Acesso por API, CLI e IA:** chave gplus_... por pessoa (criada pela sessão do site em POST /api/v1/keys), enviada em Authorization: Bearer. A chave herda o perfil do dono e pode ter escopos (projects:read, *:read). Contrato em /api/v1/openapi.json.
- **Backup:** server/src/lib/backup.ts; restaurar exige a frase de confirmação e faz cópia de segurança antes. Pasta server/backups/ fica fora do Git.
- **Limites conhecidos:** conversas e mensagens têm um dono só (chat de verdade é a fase 11.4); o limite de requisições é em memória (uma réplica); o Compose/Dockerfile não foram testados por falta de Docker neste PC.

## Fase 9: front ligado à API (branch fase-9-front, só local)

- **Modo:** sem `VITE_API_URL` o site é a demonstração de sempre (GitHub Pages). Com `VITE_API_URL=http://localhost:3105` (por exemplo) entra login real e tudo lê e grava no banco. Se a API estiver configurada mas fora do ar, o site cai sozinho para a demonstração e avisa na tela de entrar.
- **Arquivos:** `src/api/` (config, client, session, sync, dataSync, PanelGate). `demoStore` ganhou ganchos (`setDemoHooks`, `hydrate`, `resetLocal`); `main.tsx` chama `startDataSync()`; `App.tsx` envolve cada painel com `PanelGate`.
- **Fluxo de dados:** ao entrar, baixa tudo o que o perfil pode ler e troca as listas do `demoStore`; a cada `commit()` compara com o que o banco já tem e envia só a diferença. Se a API cair, a fila fica em `localStorage` (`gplus-sync-queue-v1:<usuário>`) e é reenviada sozinha. Recusa de verdade (403 etc.) avisa e recarrega do banco. Ao sair, o navegador volta aos dados de exemplo.
- **Testar no PC (sem mexer na 3001):** `cd server`, copiar `.env.example` para `.env` (banco 5437, servidor 3105, `CORS_ORIGINS` com a origem do front), `npm run setup`, `npx next dev -p 3105`; na raiz `$env:VITE_API_URL='http://localhost:3105'; npx vite --port 3104`. A origem do front precisa estar em `CORS_ORIGINS` (proteção CSRF por cookie).
- **Limites conhecidos:** `stores` e `professionals` do banco são só leitura no site (edição de loja e perfil ainda é local). Notificações criadas pelo painel agora são gravadas (cada pessoa só as próprias). Registros novos voltam primeiro ao recarregar (regra `recentFirst`: criados mais de 60 s depois do primeiro da coleção, mais novo antes). **Cookie de login:** funciona entre portas do `localhost`; na VPS, site e API precisam estar no mesmo domínio ou subdomínios do mesmo site (ex.: `app.exemplo.com.br` e `api.exemplo.com.br`), com HTTPS, `BETTER_AUTH_URL` e `CORS_ORIGINS` ajustados; em sites diferentes o cookie não vai (SameSite). Alternativa: servir o site e a API pelo mesmo domínio atrás do Caddy.

## CLI gplus, MCP e acesso por IA (fases 7 e 8, 22/12/2026, só local)

- **O que é:** pasta server/cli/ (TypeScript, roda com tsx). Só fala HTTP com a API v1 (nunca o banco), então toda regra de permissão continua no servidor. Guia: docs/IA-E-API.md.
- **Como usar:** em server/, `npm run gplus -- login --email arquiteto@gplus.local` (a senha vai por prompt, `GPLUS_PASSWORD` ou `--password-stdin`; nunca em opção) e depois `npm run gplus -- whoami`, `list`, `create`... A chave fica em ~/.gplus/config.json (ou GPLUS_CONFIG). Variáveis: GPLUS_URL, GPLUS_KEY.
- **MCP:** `node server/cli/bin/gplus.mjs mcp` com GPLUS_URL e GPLUS_KEY no ambiente (exemplos para Claude Code, Claude Desktop e Codex no guia). Implementado à mão (JSON-RPC por linhas), sem o SDK do MCP, para não somar dependência.
- **ChatGPT:** `gplus actions --public-url https://...` gera o pacote. O ChatGPT só enxerga endereço público com https; em localhost só com túnel.
- **Testes:** cli/*.test.ts. cli/testing/mock-server.ts simula a API; cli/testing/inprocess-fetch.ts liga o cliente direto nas rotas reais (sem subir o Next) para o teste de integração com banco.
- **Decisões:** a chave não cria outra chave (criar chave exige e-mail e senha, como na API); `delete` pede confirmação e o MCP exige `confirm: true`; `restore` envia a frase "RESTAURAR <id>" só depois do --yes; admin usa cursor de texto (id), as coleções usam cursor numérico.
- **package.json do servidor:** só ganhou `bin` e os scripts `gplus` e `gplus:mcp`. Nenhuma dependência nova.

## Fase 10: fechamento da stack (22/12/2026, só local)

- **Estado:** fases 1 a 10 do docs/PLANO-STACK.md prontas e commitadas na main local. Tudo foi enviado ao GitHub em 22/12 (CI e Deploy verdes). O GitHub Pages foi desligado em 23/12; o site em modo demonstração vai para a VPS.
- **Testes:** site 
pm test (160) e 
pm run test:e2e (30, modo demonstração); servidor cd server && npm test (146, banco descartável gplus_test); 
pm run test:e2e:api na raiz (11 testes de navegador com a API e o banco gplus_e2e, sobe servidor 3107 e site 3108 sozinho; não entra no CI).
- **Extras feitos na integração:** /llms.txt servido (server/public/llms.txt), PATCH /api/v1/admin/users/{id} (papel, status, vínculos; auditado; suspender derruba sessões) e gplus users set, proteção CSRF por origem, cabeçalhos de segurança, recusa de BETTER_AUTH_SECRET fraca em produção.
- **Revisão de segurança e riscos aceitos:** seção "Revisão de segurança" no fim do docs/PLANO-STACK.md.
- **Próximos passos (fase 11, a pedido):** e-mail, upload de imagens, chat em tempo real, recuperar senha, Google e 2FA da administração, CI do server/ no GitHub. Dependem do cliente: regras de pontos e ranking, planos, LGPD, fotos e dados reais das 24 lojas, CRM antigo.
- **CI do servidor (22/12):** .github/workflows/server-ci.yml roda lint, typecheck, testes (PostgreSQL embutido) e build de server/ quando algo em server/ muda. Não publica nada.
- **Entregas entre perfis no servidor (23/12, server/src/lib/flows.ts):** pedido de orçamento do cliente vira lead no CRM da loja de destino (e a etapa do lead volta para o pedido, campo stage); projeto do cliente com professionalIds vira oportunidade (OP-<projeto>-<n>) no CRM de cada arquiteto escolhido, e a etapa que o arquiteto muda (Em conversa, Proposta enviada, Concluída) volta para o status do projeto do cliente, só se o cliente escolheu aquele arquiteto. Antes disso cada tela gravava só na coleção de quem criou e o outro perfil não via nada. Limites: visitante sem login que pede orçamento ainda não grava (a API só aceita quem entrou); o CRM da administração (/admin/crm: segmentos, importação) segue demonstrativo.

## Endereços dos painéis: /painel/<perfil> (22/12/2026)

- **Padrão pedido pelo cliente:** painéis em `/painel/cliente`, `/painel/profissional` (arquiteto), `/painel/lojista`, `/painel/parceiro`, `/painel/colaborador` e `/painel/admin`, com os CRMs por baixo (ex.: `/painel/lojista/leads`). Acabou o `/#/lojista`.
- **Como funciona:** o site usa `BrowserRouter` (sem `#`). Todas as rotas e o prefixo do site (`/grupo-g/` no Pages, vem do `BASE_URL`) ficam em `src/lib/routes.ts`: `appHref('/lojas')` para links, `panelPath('lojista', 'leads')` para painéis. Não escrever `href="#/..."` nem `/lojista` solto: usar esses helpers.
- **Links antigos:** `/#/lojista` (hash) e `/lojista/leads` (sem /painel) redirecionam para o endereço novo (`src/main.tsx` e `src/App.tsx`).
- **GitHub Pages:** o build copia `index.html` para `404.html` (plugin em `vite.config.ts`), então abrir um endereço direto funciona. No Vite local, `/painel/...` sem `/grupo-g` é redirecionado.
- **Prévias:** `/evolucao/<nome>` continua igual (não é painel). `/painel` sozinho leva ao painel de quem está logado.

## Preparar para a VPS (23/12/2026)

- **Pedido do usuário:** enviar tudo ao GitHub, desligar o GitHub Pages e deixar o repositório pronto para a etapa de VPS. Feito: main igual à origin/main, Pages desativado pela API (DELETE /repos/idedigitalbr/grupo-g/pages), deploy-pages.yml e DEPLOY-GITHUB-PAGES.md removidos. Lint, typecheck e 178 testes unitários passaram antes do push.
- **O que já existe para a VPS:** server/Dockerfile (Next.js + prisma migrate deploy ao subir), server/docker-compose.yml (Postgres 17, Mailpit, web na 3100, volume de backups), server/.env.example e .env.example da raiz (VITE_API_URL), server/README.md com o passo a passo, backups (BACKUP_DIR) e os CIs ci.yml e server-ci.yml.
- **O que falta:** (1) o Compose nunca foi testado, falta Docker no PC; (2) não há container nem servidor para o site Vite (hoje só 
pm run build gera dist/); (3) não há proxy com HTTPS (Caddy ou Nginx) juntando site e /api; (4) o ite.config.ts fixa ase: '/grupo-g/' e copia 404.html para o Pages, e na VPS o site provavelmente vai na raiz do domínio (ajustar BASE, src/lib/routes.ts e os testes Playwright); (5) domínio e DNS, BETTER_AUTH_URL/CORS_ORIGINS e segredos de produção; (6) o CI não publica nada: falta decidir o jeito de entregar (SSH, imagem em registry ou pull na VPS).
- **Branch local ase-5-api:** trabalho em andamento do servidor (rotas de domínio, admin audit/users, teste de contrato), marcado "não testado, não mesclar". Foi enviada ao GitHub só como backup; não entra na main sem revisão.

## VPS: pacote pronto (23/12/2026)
- Criada a pasta deploy/ (compose de produção com Postgres 17, API Next.js e site nginx, cada um com limite de memória; deploy.sh <ip> --seed faz tudo e gera os segredos na VPS). ite.config.ts aceita VITE_BASE (na VPS /); padrão segue /grupo-g/. Cookie Secure só com BETTER_AUTH_URL https.
- VPS antiga (169.58.3.241): analisada só em leitura, não alterada. RAM ~1 GB livre, swap 6 GB quase cheio, disco 87%, ~30 containers de outros sites. Não recomendada: o 
ext build e o Postgres competiriam com os outros sites. Aguardando os dados de uma VPS nova.
- Site e API ficam em portas diferentes do mesmo IP (80 e 3100): o cookie de login funciona (mesmo "site", portas diferentes).
## VPS: G+ no ar (23/12/2026)
- **Endereço:** https://grupog.appide.site (VPS do Comercial do Norte, 189.12.124.12; o sslip.io antigo redireciona). Tudo em `/opt/grupo-g`, 3 containers `gplus-*` com limite de memória (banco 256 MB, API 512 MB, site 48 MB) só em `127.0.0.1:3110/3111`; o Caddy da VPS leva `/api/*` e `/docs*` para a API. Loja intocada (o Caddyfile só ganhou blocos novos, com backups `Caddyfile.bak-gplus*`).
- **Login por usuário:** na tela de entrar vale "usuário ou e-mail". Sem "@", o navegador completa com `@gplus.local` (ex.: `lojista` vira `lojista@gplus.local`); o servidor segue exigindo e-mail e senha. Acima do formulário há atalhos de perfil com ícone (Cliente, Arquiteto, Lojista, Parceiro, Colaborador, Admin): o clique escreve o nome do perfil no usuário e leva o foco para a senha, que a pessoa digita (nenhuma senha fica no código). Ligados por padrão (modo teste); para esconder, construir o site com `VITE_DEMO_PROFILES=0`.
- **Atualizar:** enviar o código (`git archive HEAD` + `scp` para `/opt/grupo-g`) e rodar `deploy/deploy.sh` sem argumentos. `.env` e senhas só na VPS (chmod 600). Contas `@gplus.local` com senha simples e provisória definida pelo responsável (guardada fora do repositório; trocar antes de abrir ao público). Passo a passo completo em `deploy/README.md`.
- **Armadilhas encontradas:** `npm ci` no Docker precisa de `--ignore-scripts` (o postinstall do Prisma exige o schema); better-auth limita login a 3 por 10 s (429); cookie Secure só com https.
## Cadastro por tipo de conta e passo a passo obrigatório (23/12/2026)

- **Fluxo (API ligada):** /cadastro mostra primeiro os atalhos com ícone (Cliente, Arquiteto, Lojista; Parceiro, Colaborador e Admin só por convite da equipe). O formulário aparece depois da escolha (?tipo=lojista|arquiteto|cliente já vem marcado). O campo de e-mail aceita usuário simples (vira @gplus.local). session.register(name, email, senha, tipo) cria a conta (sempre Cliente no login) e chama POST /api/v1/me/account-type.
- **Segurança:** o campo 
ole do login continua sem entrada pública. chooseAccountType (server/src/lib/onboarding.ts) só aceita ARQUITETO ou LOJISTA, só para CLIENTE sem loja nem perfil e nunca por chave de acesso. Admin, colaborador e parceiro só pelo PATCH /admin/users/{id}.
- **Cadastro obrigatório:** /api/v1/me traz onboarding: { required, type } (arquiteto sem professionalSlug, lojista sem storeSlug). PanelGate troca o painel pelo modal src/panels/OnboardingModal.tsx (campos e regras em onboardingConfig.ts, estilos em onboarding.css): 4 passos com barra de progresso, rascunho de texto no navegador, não fecha com Esc nem clicando fora, "Sair da conta" disponível. POST /api/v1/onboarding valida de novo no servidor (zod), cria stores/<slug> ou professionals/<slug> com a conta como dona, liga storeSlug/professionalSlug e o selo Verificado aparece sozinho. Slug único (-2, -3...).
- **Imagens:** src/lib/prepareImage.ts reduz a foto no navegador e devolve um data URL (logo até ~110 KB, foto até ~140 KB). É o ÚNICO ponto a trocar quando o upload de arquivos para o servidor existir (devolver a URL pública). O servidor aceita data URL PNG/JPG/WebP, https:// ou caminho /....
- **Testes:** server/tests/onboarding.test.ts (11), src/panels/OnboardingModal.test.tsx, src/pages/AuthPage.test.tsx e 	ests/e2e-api/onboarding.spec.ts (4, navegador com API: E2E_API e E2E_SITE permitem apontar para um servidor já ligado).
- **Limite:** o perfil do arquiteto criado por aqui começa com nota   e 0 projetos (a nota ainda é demonstrativa). Parceiro e colaborador ainda não têm cadastro próprio.
- **Tema padrão (23/12):** lojas (diretório e página da loja) abrem sempre no modo claro; arquitetos (diretório e perfil) e a home abrem sempre no escuro. O botão do tema só vale na seção e na visita atual (memória, sem localStorage; src/lib/theme.ts).
=======

- **Backup (23/12):** o JSON do servidor inclui `upload` (imagens); na VPS há dump diário do Postgres via `deploy/backup-db.sh` + `install-backup-cron.sh` (7 mantidos) e `restore-test.sh`. Ver `deploy/README.md`. Falta ativar na VPS e copiar para fora dela.

## Painel do arquiteto grava o perfil público (23/12/2026)

- **O que faz (só com API e conta ARQUITETO):** `/painel/profissional/perfil` mostra `ProfessionalProfileEditor.tsx` (foto, capa, sobre, formação, especialidades, cidade e UF, telefone, e-mail, Instagram, registro; fotos por `ImagePicker.tsx`, que usa `prepareImage` e envia a `POST /api/v1/files`). `/painel/profissional/portfolio` usa `PortfolioDialog.tsx` para criar e editar projetos (apagar segue o botão antigo). Sem API ou sem conta real, as duas telas continuam como na demonstração.
- **Gravação:** `src/api/ownProfile.ts` (`useOwnProfessional`, `saveOwnProfessional`, `projectsOf`). O perfil vai por `PATCH /api/v1/professionals/<slug>` e troca na hora a cópia `dbProfessionals` do store (a coleção `professionals` continua fora do `sync` em lote). Os projetos seguem pela coleção `portfolioProjects`, que já era sincronizada; cada projeto carrega `professionalId`.
- **Regra de servidor (`server/src/lib/profile.ts`, chamado por `records.ts`):** quem não é admin só grava os campos de apresentação (nome, formação, especialidades, sobre, cidade · UF, telefone, e-mail, Instagram, registro, foto, capa); qualquer outro campo (`stars`, `points`, `score`, `status`…) devolve 400. Imagens só em PNG/JPG/WebP (data URL, https, arquivo do servidor ou caminho do site). O perfil nunca é substituído por PUT. No portfólio, o `professionalId` é sempre o do perfil da conta (o navegador não escolhe). **Dono do perfil:** além de `ownerId`, vale a conta cujo `professionalSlug` é a chave do registro (`policy.ts`), porque o seed deixa a conta do diretório como dona de `marina-cavalcante` e `arquiteto@gplus.local` também aponta para ela.
- **Perfil público:** `ProfessionalProfilePage.tsx` mostra os projetos de `professionalId === id` (os de exemplo sem dono ficam só na Marina); para perfil com conta real, Instagram e WhatsApp viram links verdadeiros (e e-mail em `mailto:`), e só aparecem os que foram preenchidos.
- **Testes:** `server/tests/professional-profile.test.ts` (isolamento entre arquitetas, campos protegidos, imagens perigosas, portfólio) e `src/api/ownProfile.test.ts`. Conferido no navegador com API local (login, salvar, ver no diretório e no perfil público, publicar projeto com foto).
- **Fora do escopo:** `prepareImage.test.ts` falha 3 testes neste ambiente de nuvem (jsdom sem `Blob.stream`), antes e depois desta mudança. Contas do diretório que não têm o perfil como dona não editam os projetos de exemplo da Marina (recebem recusa do servidor).


## Trocar de perfil (superadmin) — 23/12
- "Trocar de perfil" aparece só para a administração (`switchModeFor` em `src/api/session.ts`): `live` (API ligada, admin real), `demo` (sem API, só o perfil admin de exemplo), `back` (já está no painel de outra pessoa) e `null` (todos os outros: o item some, no painel e no menu do site).
- A administração escolhe o tipo, busca pessoas reais (`GET /api/v1/admin/users?role=&q=&status=ativo`) e entra com `POST /api/v1/admin/impersonate {userId}`. Volta com `POST /api/v1/admin/impersonate/stop`. Quem decide é o servidor (`server/src/lib/impersonation.ts`, `resolveActor` em `actor.ts`).
- Como é seguro: cookie `gplus_imp` (httpOnly) guarda só um segredo; o hash fica na tabela `impersonation`, presa ao usuário e à sessão da administração, com prazo de 2 h. A sessão da administração nunca é trocada. Não entra como outra administração, como si mesma, nem em conta inativa; sem chave de acesso; sem criar chaves nem escolher tipo de conta durante o acesso; o ator é a pessoa vista (sem poder de admin).
- Auditoria: `impersonate.start` e `impersonate.stop` (quem, quem foi visto, quando) e toda ação feita no meio leva "feito pela administração" no resumo e `meta.impersonatedBy`.
- Telas: `ImpersonateDialog`, `ImpersonationBanner` (montados no `App.tsx`), `impersonateStore.ts`, `impersonate.css`.


## Deploy automático na VPS (23/12/2026)
- Push na `main` → CI verde (site e servidor) → workflow `Deploy VPS` publica sozinho na VPS do G+ (dump do banco, `deploy.sh`, checagem de saúde). Chave SSH dedicada: privada só no Secret `DEPLOY_SSH_KEY`, pública presa ao script `~/gplus-ci/entry.sh` (sem shell). Repositório público: só roda para push na `main` do próprio repositório. Passo a passo e como trocar a chave: `deploy/README.md`.

## 19 profissionais completos (23/12/2026)
- **O que há em cada perfil (no banco, coleção `professionals`):** nome, formação, especialidades (texto "A, B, C"), `description` (resumo), `about` (história e forma de trabalhar, 2 parágrafos), `services` (6 serviços `{title, note}`), telefone, e-mail e Instagram de exemplo, foto (monograma) e capa. Mais 7 projetos no portfólio (`portfolioProjects`, ids `PF-<perfil>-N`, com `professionalId`) para 18 perfis; a Marina mantém os 20 de exemplo `PF-01..PF-20`, que agora levam `professionalId = marina-cavalcante`.
- **Conteúdo demonstrativo marcado:** `contentSeed = { version: 1, demonstrativo: true, confirmarComCliente: true }` em cada perfil. Contatos usam `@example.com`, telefone de teste `(91) 90000-00NN` e Instagram `@exemplo.<nome>` (pode não existir). Origem e licença das imagens: `CREDITOS-profissionais.md`. Imagens em `public/assets/img/profissionais/<perfil>/` (avatar, capa, projeto-N), geradas por `scripts/gerar-imagens-profissionais.py` (monogramas + recortes das fotos Stitch já existentes; Openverse e Wikimedia Commons deram 429 neste ambiente, banco gratuito com autor e licença fica para depois).
- **Seed idempotente:** `server/seed-data/professionals-content.json` + `server/src/lib/professionalContent.ts` + `npm run seed:professionals [-- --dry-run | --force]`. Só preenche perfil sem `contentSeed`; foto/capa só trocam se ainda forem as de exemplo; projeto existente (ou apagado pelo dono) nunca é recriado. O `deploy/deploy.sh` roda o comando em todo deploy (não falha o deploy se der erro).
- **Perfil compartilhado da Marina:** `arquiteto@gplus.local` e `marinacavalcante@gplus.local` usam o mesmo perfil. A política (`policy.ts`) agora trata como "próprio" o projeto de portfólio cujo `professionalId` é o perfil da conta, então as duas contas veem e editam os mesmos projetos; `professionalPortfolio` (domain.ts) lista por conta do perfil ou por `professionalId`.
- **Perfil público lê do banco:** `ProfessionalProfilePage.tsx` usa `about`, `specialty` (tiles), `services` e o portfólio do perfil; as "referências ilustrativas" extras só aparecem para perfil sem portfólio no banco. Editor do painel ganhou "Sua história" e "Serviços (um por linha: Título — descrição)" (`about` e `services` entram em `PROFESSIONAL_EDITABLE`, `server/src/lib/profile.ts`).
- **Testes:** `server/tests/professional-content.test.ts` (7 testes: cobertura, simulação, idempotência, respeito a edição/apagamento do dono, portfólio público, perfil compartilhado, `about`/`services`).

## Testes ponta a ponta e correções (23/12, conversa "Testar cadastro e painel ponta a ponta")
- **Jornada completa com API real:** `tests/e2e-api/journey.spec.ts` (lojista e arquiteto): cadastro → passo a passo → painel → edição → envio de imagem → vitrine pública como visitante → sair e entrar → isolamento (outro lojista/arquiteto, visitante e campos protegidos recusados). Roda com `npm run test:e2e:api`; na nuvem use um config que aponte `launchOptions.executablePath` para `/opt/pw-browsers/chromium` (não vai ao Git). Contas e dados só no banco descartável `gplus_e2e`. Na VPS NÃO há como apagar usuários de teste (não existe rota de exclusão de conta), por isso o teste com cadastro novo só roda em banco descartável.
- **Visitante sem erro no console:** `session.init` pergunta primeiro a `/api/auth/get-session` (200 com `null` sem login) e só então a `/api/v1/me`; antes, todo visitante gerava um 401 vermelho em todas as páginas.
- **Loja do banco não mostra mais exemplo fixo (`isApiConfigured()` = "live"):** `StoreProfilePage.tsx` e `StoreVitrine.tsx`. Barra lateral só com o que a loja cadastrou (`address`+`city`, `phone`/`whatsapp`, `contactEmail`, `instagram`, `hours`, `perks`); sem as 3 unidades, telefones e e-mail inventados. Topo usa `img` + `gallery` e `tagline`. Produtos, serviços, cupons, tour, categorias, nota e avaliações de exemplo ficam só na demonstração (sem API). Vitrine e abas mostram apenas produtos (`storeProducts`) e cupons (`coupons`) da loja. Carrossel de avaliações da aba Sobre (StoreAbout) e a página de arquiteto (`ProfessionalProfilePage`) ainda têm texto de exemplo: tratar em conversa própria.
- **Limite de requisições:** visitante sem login tem 60 req/min por IP (`LIMIT_PER_MINUTE.anonymous`, `server/src/lib/http.ts`); navegar rápido por muitas páginas na mesma rede pode dar 429. Aumentar se a demonstração for em grupo.


## Parceiro e colaborador: cadastro próprio com aprovação (23/12/2026)
- **Decisão:** parceiro e colaborador se cadastram sozinhos (em `/cadastro` os tipos são Cliente, Arquiteto, Lojista, Parceiro e Colaborador; `?tipo=parceiro` e `?tipo=colaborador` já vêm marcados), mas o cadastro nasce **"Em análise"** e a equipe G+ aprova ou recusa. Administração nunca sai do autocadastro. Convite continua possível: a administração liga a conta a um cadastro por `PATCH /api/v1/admin/users/{id}` (`partnerSlug`, `employeeSlug`).
- **Fluxo:** a conta nasce Cliente → `POST /api/v1/me/account-type` aceita `PARCEIRO` ou `COLABORADOR` (só enquanto não há perfil) → passo a passo obrigatório no painel (parceiro: Estabelecimento, Contato e endereço, Logo e foto, Sua vantagem, Revisão; colaborador: Você e a empresa, Contato e vínculo, Revisão) → `POST /api/v1/onboarding` cria o registro em `partners` ou `employees` (dono = a conta, `status` "Em análise", `origin` "autocadastro") e liga a conta (`user.partnerSlug` / `user.employeeSlug`).
- **Aprovação (servidor manda):** `server/src/lib/approval.ts`. `resolveActor` anexa `actor.approval` (parceiro: aprovado = "Ativo"; colaborador: "Aprovado"; outros: Em análise, Recusado, Suspenso). Sem aprovação, `policy.ts` só deixa ler/editar o próprio cadastro e as coleções pessoais (notificações, suporte, privacidade, correções, `_state`): parceiro não publica vantagens, colaborador não vê benefícios nem gera voucher. Vale na hora, a cada chamada. O dono só edita campos de apresentação (`profile.ts`, `PARTNER_EDITABLE` e `EMPLOYEE_EDITABLE`); `status`, `origin`, números e vínculo são só da administração (PATCH do admin valida os valores).
- **Ao aprovar** (`flows.ts`, `onApprovalDecision`): parceiro ganha a primeira vantagem pública no Clube (`BEN-<cadastro>`, a que descreveu no cadastro, validade de 3, 6 ou 12 meses) e a pessoa recebe uma notificação; recusar/suspender também avisa.
- **Telas:** `ApprovalPending` (`src/api/`) é a tela de espera no `PanelGate` (mostra Em análise, Recusado ou Suspenso e "Atualizar situação"); perfil do parceiro e do colaborador gravam no banco (`src/api/ownRegistration.ts`, `PartnerPanels.tsx`); a administração aprova em `/painel/admin/aprovacoes` (`AdminApprovals.tsx`, menu "Aprovações de cadastro", sem aparecer fora da API ligada).
- **Migration** `20261223200000_parceiro_colaborador` (roda sozinha no deploy da API): colunas `partnerSlug` e `employeeSlug`; contas de parceiro e colaborador que já existiam ganham cadastro **já aprovado**; `parceiro@gplus.local` vira dono do "Café Exemplo" (PAR-01) e `colaborador@gplus.local` ganha o cadastro `colaborador-demonstracao`, com texto ilustrativo (sem empresa, telefone ou endereço reais). `seedDemo` faz o mesmo em banco novo.
- **Testes:** `server/tests/partner-employee.test.ts` (permissões, aprovação, isolamento, nunca virar admin), `src/panels/PartnerOnboarding.test.tsx`, `tests/e2e-api/partner-employee.spec.ts` (navegador com API real: cadastro, espera, aprovação pela administração em outra sessão, edição, sair e entrar).
- **Pendente (depende do cliente):** regra real de elegibilidade do colaborador (hoje a equipe G+ confere empresa e e-mail manualmente), lista final de categorias do Clube e contas de teste dos 18 parceiros de exemplo (hoje só `parceiro@`).

## Conteúdo completo das 24 lojas (23/12/2026)
- **Onde está:** registros do banco (`stores`, `products`, `coupons`), nada fixo no código. Fonte: `server/seed-data/lojas-conteudo.json`, gerado por `node tools/lojas/build.mjs` (textos em `tools/lojas/content.mjs`, desenhos em `art.mjs`/`scenes.mjs`, render em `renderer.mjs` com Playwright e fontes @fontsource; `--images` redesenha os WebP em `public/assets/img/lojas/<loja>/`). O mesmo script atualiza `server/seed-data/` e `src/data/demo/` (stores.json e initialState.json) para o modo sem API e para bancos novos.
- **Campos da loja:** os de sempre (`name`, `segment`, `rep`, `instagram`, `city`, `img`, `description`, `status`) mais `logo`, `gallery` (3 imagens), `tagline`, `about` (2 parágrafos), `mission`, `vision`, `values`, `perks`, `phone`, `whatsapp`, `contactEmail`, `address` (só bairro), `hours`, e as marcas `demoContent`, `contentVersion` (`lojas-v1`) e `contentNote`.
- **Seed no banco:** `cd server && npm run seed:lojas` (`-- --dry-run` só mostra; `-- --force` regrava tudo). Regras em `server/src/lib/lojas-content.ts`: não cria lojas nem contas; só troca campo vazio ou com texto provisório antigo ("cadastro histórico · confirmar"); loja já na versão atual é ignorada; produtos e cupons só são criados se faltarem. O `deploy/deploy.sh` roda o seed depois de a API ficar saudável (falha não derruba o site). Teste: `server/tests/lojas-content.test.ts`.
- **O que é demonstrativo (confirmar com o cliente):** textos institucionais, produtos, serviços, cupons, horários, bairros, telefones (prefixo 90000, inexistente) e e-mails (domínio reservado `.example`). Mantidos do cadastro do cliente: nome, Instagram, cidade, responsável. Segmentos que estavam "a confirmar" ganharam um segmento provisório (AMX Futura: esquadrias de alumínio; Oplima: marcenaria sob medida; Uniflex: pisos e revestimentos; Utilitta: casa e utilidades).
- **Painel do lojista:** "Minha vitrine" também edita slogan, WhatsApp e horário (`storeEditInput` em `server/src/lib/onboarding.ts`, que passou a aceitar caminhos `assets/...` nas imagens). Galeria, missão/visão/valores e perks ficam com a equipe G+ (admin).
- **Aba Sobre** (`StoreAbout.tsx`) lê tudo do banco (história, galeria, logo, missão/visão/valores, ficha com endereço, horário, telefone e e-mail; números = produtos, serviços e cupons reais) e não mostra mais as avaliações do Google de exemplo para lojas. O perfil de arquiteto (`owner="profissional"`) segue como antes.
- **Fora desta entrega (de outra conversa):** `StoreProfilePage.tsx` ainda tem catálogo de exemplo (`DEMO_CATALOG`), cupons de exemplo e unidades fixas; notas e avaliações dos cards (`storeRating.ts`) continuam calculadas, não vêm do banco.

## Limite de visitantes e marcadores "A confirmar" (23/12/2026)
- **Limite da API** (`server/src/lib/http.ts`, `rateLimitFor`): visitante sem login que só lê (GET/HEAD) pode fazer 300 chamadas por minuto por IP (antes 60), para demonstração com muita gente na mesma rede. Visitante que escreve (POST/PUT/PATCH/DELETE) segue em 60 por minuto, em balde separado. Quem está logado: 300 por minuto por usuário/chave (igual). O login tem limite próprio (3 tentativas a cada 10 s, Better Auth) e não mudou. Teste: `server/tests/rate-limit-http.test.ts`.
- **Marcadores na tela pública** (`src/lib/placeholder.ts`, `isPlaceholder`/`realText`): campo vazio ou com "A confirmar" não aparece na ficha cadastral, no segmento do card, no Instagram do arquiteto nem no cabeçalho da loja; a categoria "Segmento a confirmar" só aparece nos filtros se houver loja sem segmento. O CAU dos 19 arquitetos continua "A confirmar" no banco, mas **nenhuma tela pública mostra o CAU** (só o painel do arquiteto).
- **Decisão do usuário:** nota e avaliações nos cards (`storeRating.ts`, nota dos arquitetos, avaliações de exemplo no perfil do arquiteto) ficam como estão por enquanto.
- **/llms.txt:** o arquivo existe na API (`server/public/llms.txt`), mas o Caddy da VPS só manda `/api/*` e `/docs*` para a API; `/llms.txt` cai no site e devolve a página inicial. A correção é uma linha no `/etc/caddy/Caddyfile` do bloco `grupog.appide.site` (`handle /llms.txt` para 3111). Não foi feita: o Caddyfile fica fora do repositório e é o mesmo da loja Comercial do Norte.
