# Grupo G+ — Premium Gold (Design System consolidado)

Referência principal: `grupo_g_design_system.md`, incluído no ZIP do Google Stitch (o arquivo não se chamava literalmente DESIGN.md). Este documento registra os padrões adotados na V3. Os tokens ficam em `src/styles/premium.css`, sobre `src/styles/styles.css` e o Tailwind compilado, todos carregados por `src/global-styles.css`. O tema claro/escuro fica em `src/pages/theme.css` e o shadcn/ui em `src/shadcn.css`.

## Paleta e hierarquia

| Token | Valor | Aplicação |
|---|---|---|
| primary | #E5B842 | CTA, aba ativa e destaque pontual |
| on-primary / secondary | #0E0D0B | Texto sobre ouro, cabeçalhos, sidebar e rodapé |
| primary-soft | #FDF7E3 | Seleção e realces claros |
| primary-deep | #75570D | Links e textos dourados sobre fundo claro |
| secondary-card | #171512 | Superfícies escuras |
| secondary-muted | #242019 | Estados e superfícies de apoio |
| surface | #F7E7CC | Creme, fundo oficial de todo o site no modo claro (`--gp-page-bg`, em `src/pages/theme.css`) |
| surface-low | #F4EFE6 | Seções alternadas e filtros |
| surface-container | #ECE5D8 | Apoio e separação |
| branco | #FFFFFF | Cards e formulários |
| on-surface | #141210 | Texto principal |
| on-surface-muted | #635C52 | Texto secundário |
| on-dark-muted | #C4BCB0 | Texto secundário em fundo escuro |
| outline | #E2DACB | Bordas claras |
| outline-dark | #2C2720 | Bordas escuras |

Dourado é acento, não fundo dominante. Estados de sucesso, aviso e erro utilizam texto e ícones além de cor. Evitar dourado claro em texto pequeno sobre branco. Os nomes antigos de tokens roxo/amarelo são aliases de compatibilidade, não uma segunda paleta.

## Tipografia

- Editorial: Cormorant Garamond, Playfair Display, Georgia, serif; manchetes de impacto responsivas e itálico dourado pontual.
- Interface: Plus Jakarta Sans, system-ui, Segoe UI, Arial; textos funcionais, títulos de cards e campos.
- Sem dependência de fontes remotas; se as famílias principais não estiverem instaladas, o fallback é aplicado automaticamente.
- Hierarquia visual: título editorial, subtítulo curto, rótulo, conteúdo funcional. Evitar excesso de caixa alta.

### Título de seção (padrão oficial, 19/12)

Todo título de seção da loja (e, adaptado ao escuro, do arquiteto) segue o mesmo molde, medido no inspetor pelo cliente em "Seleção especial":

- **`h2`, Cormorant Garamond, 38px / line-height 42px / peso 600**, cor `#141210` no modo claro (claro `#F4F0E8` no escuro), centralizado. No desktop é sempre 38px/42px; só em tela pequena encolhe (token `--gps-sec-size: clamp(28px, 5vw, 38px)` e `--gps-sec-lh: 1.105`, definidos em `.gps-page`, `store-profile.css`). Nada de tamanho próprio por seção.
- **Rótulo** acima: `.gpv-kicker`, 12px, peso 700, caixa alta, espaçamento 0,3em, dourado (`#836216` no claro, `#E5B842` no escuro). O ouro do claro foi escurecido de `#A47B1B` (3,2:1) para `#836216` (4,5:1 sobre o creme `#F7E7CC`) em 22/12.
- **Linha dourada curta** embaixo do título: 58×4px, `#E5B842`, centralizada (`h2::after`).
- **Como usar:** `<header className="gps-sec-head"><p className="gpv-kicker">Rótulo</p><h2>Título</h2></header>`. O `.gpv-head` (Vitrine) é a mesma coisa, com o link "Ver mais" centralizado logo abaixo.
- **Já no padrão:** Vitrine (Explore nossas soluções, Veja a nossa estrutura, Seleção especial, Do material ao projeto.), aba Serviços (só "Como funciona", painel escuro no meio da lista; a aba não tem banner nem título de lista), avaliações da aba Sobre (`StoreAbout.tsx`, classes `gsa-`) e, no arquiteto, `.gpa-h2` (38px/42px/600 + linha dourada nas seções centralizadas).
- **Fora do padrão de propósito:** títulos sobre foto ou em barras (sidebar "Lojas mais perto de você", cashback, "Nossa História e Trajetória", faixas "Precisa de ajuda...").

## Componentes

- Marca e topbar: preto obsidiana, logo de referência do Stitch, ações com contraste. Logo sujeito à aprovação oficial.
- Cards: raio canônico 16 px, borda de 1 px, fotografia em proporção consistente e sombra leve ao interagir.
- **Cupom em formato de ticket** (`CouponTicket.tsx` + `coupon-ticket.css`, decidido 19/12): todo card de cupom (aba Cupons & Cashback da loja e aba Cupons do arquiteto) usa este componente. Formato de ticket feito com `mask` (entalhe semicircular no topo e na base da divisória, serrilha na borda esquerda) e fio dourado de 1px por uma camada externa com o mesmo recorte; sombra por `drop-shadow` no wrapper. Lado esquerdo: logo "Grupo G+" pequeno, chamada grande dourada em degradê ("10% OFF"; sem % usa "GRÁTIS" ou "G+ BENEFÍCIO"; nunca valor em reais). Lado direito: rótulo da categoria dourado espaçado com linha, título em serifada, regra em até 2 linhas, selo de validade (ícone de calendário, vira alerta perto de vencer ou vencido), código em caixa e botão dourado "Copiar código". **Mesmo ticket "Ticket Gold" nos dois temas** (decidido 19/12, o Black Card foi descartado): bloco preto texturizado com "10% OFF" enorme em dourado degradê + painel creme (painel direito BRANCO nos dois temas, decidido 19/12). A regra do cupom não aparece no ticket (fica no tooltip), para dar respiro. Hover: sobe 3px e passa um brilho (desligado com `prefers-reduced-motion`). Celular: stub de 34% e botão/código empilhados. Lista em DUAS colunas (uma no celular, abaixo de 640px), abre com 8 cupons e o "Ver mais" carrega mais 8 (exceção pedida à regra de 18). O ticket se adapta à própria largura por container query: abaixo de 560px fica BAIXO, na altura de um cupom de verdade (~150px; 2 linhas de título no máximo). Em 2 colunas, código e botão ficam empilhados. Sem percentual, o canhoto mostra a categoria curta em dourado (PROJETO, LOGÍSTICA), "GRÁTIS" ou "G+".
- Botões: primário dourado com texto preto, secundário escuro, outline e soft; foco visível; desabilitado com opacidade.
- Inputs: raio 10 px, borda neutra, rótulo e foco; validação nativa e regras locais.
- Ícones: traço fino em SVG local, sem CDN; ações críticas acompanhadas de texto.
- Navegação: menus públicos, painéis por papel, breadcrumbs e abas de minissite; sidebar escura.
- Grids: até quatro colunas nas grades principais; três ou menos em áreas com sidebar; adaptação em tablet e mobile.
- Mapa: visualização esquemática, não localização real. Carrossel, galeria e filtros usam componentes reutilizáveis.
- Diálogos, toasts, status, timeline, CRM Kanban, indicadores, etapas de briefing e benefícios mantêm a gramática visual.

## Acessibilidade e manutenção

Usar HTML semântico, rótulos, alt, estados de foco e botão com ação identificável. A meta é contraste WCAG AA; a auditoria desta versão não equivale a certificação completa. A ordem do CSS é Tailwind compilado → estilos estruturais → tokens Premium Gold. Não adicionar uma segunda identidade visual por módulo. Para produção, validar marca, contraste, teclado e leitores de tela em toda a aplicação e substituir fotos ilustrativas por acervo autorizado.

## Padrões da plataforma (valem para telas novas)

- **shadcn/ui** para botões, campos, janelas e demais controles, com o tema acima. Sem segundo estilo visual.
- **Sem UI nativa antiga** (select, checkbox, radio, scrollbar, data). Ver `src/native-ui.css` e `GSelect`.
- **Listas:** 18 cards de início e "Ver mais" (`src/pages/LoadMore.tsx`), nunca paginação. Sem título de seção com contador.
- **Vitrine one page não é lista:** na aba Vitrine da loja (`/lojas/:loja`, `StoreVitrine.tsx`) as seções mantêm o mosaico: "Seleção especial" com 4 cards em linha, o banner "Serviços da loja / Do material ao projeto" seguido do mosaico de 3 serviços (um grande e dois menores, 12px de distância, sem título próprio) e banner do topo padronizado. O rótulo "Produtos em destaque" aparece uma única vez, em "Seleção especial". Sem `PromoGrid`, sem banner promocional e sem botão "Ver mais" de carregar no meio. O único "Ver mais" ali é o link do título da seção, que leva para a aba Produtos. A regra de 18 + "Ver mais" vale só para listas e diretórios (abas Produtos, Cupons, Dicas, diretórios, catálogo). **Exceção pedida pelo cliente:** a aba Serviços abre com um ritmo de 11 cards (mosaico 1+2, linha de 3, linha de 2, linha de 3 menores, gap único de 18px) e o "Ver mais" carrega o próximo ritmo.
- **Setinha redonda dos cards de foto** (`.gpv-material-go`, mosaico da Vitrine e da aba Serviços): só aparece no hover ou no foco do teclado (fade + leve deslocamento); em toque fica sempre visível. Regra em `src/pages/interactions.css`.
- **Card de foto limpa** (lista e mosaico da aba Serviços, classe `.gpv-material` dentro de `.gsv-list-wrap`): cantos de 22px, foto clara, degradê escuro firme só na base (~48%), só o título em destaque (branco, negrito, uma linha) e subtítulo curto apagado, sem badge sobre a foto; gap único de 18px na horizontal e na vertical.
- **Cartão de abertura da aba Serviços:** metade de cima clara com a planta esfumada, painel escuro com borda curva (onda SVG com fio dourado e brilho) e "Como funciona" em 4 passos; animações suaves que respeitam `prefers-reduced-motion`. No tema escuro o painel é mais fundo que a metade de cima.- **Banners:** um a cada 3 linhas completas (`PromoGrid`), só em listas gerais e diretórios (lojas, arquitetos, catálogo, eventos, dicas), campanhas em `src/data/campaigns.ts`. Exceção: subpáginas da loja e do arquiteto não levam banner no meio da lista.
- **Header:** sempre escuro nos dois temas; só a home é transparente sobre o vídeo. Some ao rolar para baixo.
- **Mega menu:** só no clique, modal centralizado, animação fluida, X no canto, fundo bem escuro com blur.
- **Hover:** cresce no lugar, borda dourada e sombra, igual no foco por teclado (`src/pages/card-glow.css`, classes `.gp-hover` e `.gp-hover-wide`). Painéis e formulários ficam de fora.
- **Sem preço:** a plataforma não mostra preço, "Sob consulta" nem valor em lugar nenhum; a negociação é direta com a loja. Cupons só em percentual ou benefício.
- **Categoria nos cards:** sempre em `CategoryBadge` (`src/components/CategoryBadge.tsx`), pílula fina de 18px; sobre foto escura usa `onPhoto`. Nunca texto solto em amarelo.
- **Respiro dos cards:** `src/card-padding.css`.
- **Arquitetos:** card preto nos dois temas; ao abrir o perfil, o card vira o topo da página.
- **Lojas:** cards horizontais em 2 colunas, com selo e tags.

## Liquid Glass (identidade visual, decidido em 19/12)

Efeito de vidro líquido estilo Apple, marca registrada do Grupo G+. Onde couber, usar. Fonte única: `src/liquid-glass.css`, receita tirada do card do banner do arquiteto.

- **Receita:** blur suave de 6px com leve saturação, fundo translúcido escuro, borda dourada translúcida, fio de luz no contorno (`::after`), reflexo no canto de cima (`::before`) e sombra interna sutil.
- **Classes:** `.lg-glass` (vidro com blur), `.lg-glass--flat` (mesmo visual sem blur, para listas e muitos itens) e `.lg-glass--light` (vidro claro, para fundos claros). O tom se ajusta por variável no próprio elemento: `--lg-bg`, `--lg-blur`, `--lg-edge`.
- **Onde usar:** cartões e painéis sobre foto ou vídeo, banners, botões flutuantes, barras fixas, modais. Não mudar layout aprovado: só trocar a "pele".
- **Contraste:** o vidro sobre foto precisa ficar escuro o bastante (fundo de pelo menos 45% de opacidade) para o texto manter contraste AA nos dois temas; sobre fundo claro usar `--light`.
- **FPS:** blur baixo (6px; 4px no celular, já automático), nunca acima de 12px; no máximo alguns elementos com blur por tela; em lista longa usar `--flat`; não usar `will-change` fixo (só durante animação); evitar vidro dentro de elemento que rola.
- **Já aplicado:** topo do perfil do arquiteto, busca do hero dos diretórios (lojas e arquitetos), setas do slider da vitrine da loja, badge de categoria sobre foto (versão sem blur).

## Impeccable (skill de design padrão, definida em 22/12)

- A **Impeccable** (https://impeccable.style) é a skill de design padrão para o front-end do Grupo G+: analisar, criticar e corrigir telas passam por ela. O comando fica em `~/.impeccable/bin/<versão>/impeccable.exe` (v0.1.51 nesta máquina; o aviso de atualização indica a 4.13.16).
- **Instalada no projeto em 22/12 (com o "sim" do usuário):** `impeccable install --project --providers=claude --no-hooks`. Criou `.claude/skills/impeccable` (skill e comandos) e `.claude/agents` (5 agentes de apoio), só neste repositório, **sem hooks automáticos**. O motor v0.1.55 também ficou em `~/.impeccable/bin`. Uso: `.claude/skills/impeccable/scripts/impeccable.cmd detect <url>` para o detector e, numa sessão do Claude Code aberta neste repo, `/impeccable audit`, `/impeccable critique`, `/impeccable polish` etc. Não ativar a telemetria nem salvar relatórios na nuvem (`audit-storage`) sem pedido do usuário.
- **Antes da instalação só o detector estava em uso:** `impeccable detect <url>` (com o dev server em http://localhost:3001) lista problemas de tipografia, contraste e layout. Os comandos de skill (`/audit`, `/critique`, `/polish`, `/layout`, `/typeset`, `/animate`...) ainda **não estão instalados** no projeto; instalar baixa arquivos da internet, então fica para quando o cliente autorizar.
- **Piso de texto:** 11px para qualquer texto funcional (chips, tags, rótulos); corpo de texto 14px ou mais. Rótulos dourados (kickers) acima de títulos continuam, por decisão do padrão de título de seção deste projeto, mesmo a Impeccable apontando como "kicker acima de título".
- **Cards de perfil de arquiteto** (especialidades e serviços) usam o mesmo hover dos cards do diretório: borda dourada girando, brilho, crescimento leve e ícone que dá zoom (`card-glow.css`).
- **Botão em pílula** (`.gpa-pill-outline`): 40px de altura, texto de 13px, usado em "Ver todos os projetos" e "Saber mais sobre nós".
## Interações

Padrões em `src/pages/interactions.css`: o anel de foco da busca fica no campo inteiro; opção selecionada é dourado cheio com texto escuro e selo; botões de ação dos cards aparecem no hover ou foco por teclado (em toque ficam sempre visíveis). Card novo com botão de ação: incluir a classe nas listas desse arquivo.

## Auditoria Impeccable (22/12)

- Texto funcional nunca abaixo de 11px: rótulos de arquiteto e do diretório, e o logo da loja na aba Sobre (sub-rótulo 11px, logo maior).
- Aviso "vence em breve" do cupom: texto branco sobre #A96522 (4,6:1), antes #D9822B (2,9:1).
- Texto corrido com 	ext-wrap: pretty e títulos com 	ext-wrap: balance (sem palavra sozinha na última linha).
- Sem cartão dentro de cartão: o convite "É arquiteto(a) do G+?" dentro do filtro é um bloco aberto com uma linha de separação. Sem bordas grossas de acento em cartões arredondados.
- Ticket Gold: o preto com textura fica no próprio bloco preto e o creme é cor sólida na face (mesma aparência). Exceções registradas em .impeccable/config.json: numerais dourados metálicos (gradiente no texto), listras finas do bloco preto e o brilho âmbar do "EM BREVE" da home. Escaneamentos de página (URL) não leem essas exceções e continuam listando esses itens.
- Mantidos por decisão do usuário: rótulos dourados pequenos acima dos títulos (kickers) e as animações aprovadas.

## Impeccable à risca (22/12, terceira rodada)

Decisão do usuário: seguir a Impeccable ao pé da letra em todas as telas. Resultado: 0 achados em 61 telas no computador e 0 em 25 no celular (antes: 122 nas 14 telas da primeira auditoria e mais de 500 ao incluir painéis).

- **Sem rótulos pequenos acima de títulos** (kickers): removidos de páginas públicas, perfil, loja, detalhes e painéis. O cargo do arquiteto passou para baixo do nome; a categoria do produto, para baixo do título.
- **Ticket Gold:** numerais em dourado liso #F2CD58, bloco preto liso #14110C, sem listras, sem brilho. Face creme em cor sólida.
- **EM BREVE da home:** texto liso com sombra escura de profundidade, sem brilho âmbar e sem animação de respiração.
- **Sem glow:** botões primários, item ativo do menu e logo usam sombra neutra com deslocamento, nunca halo dourado.
- **Cinza de texto secundário:** token --ink-muted-2 (#6A6359 no claro, #A89F90 no escuro), 4,5:1. Placeholders usam o mesmo token.
- **Tamanho mínimo de 11px** em todo texto funcional e 12px em parágrafos de apoio.
- **Sem cartão dentro de cartão:** itens internos (regras de benefício, notas, colunas de kanban, missões, prêmios) viram blocos abertos com linha de separação.
- **Títulos:** 	ext-wrap: balance; parágrafos 	ext-wrap: pretty; os painéis têm um h2 oculto logo após o h1, sem pulo de nível.
- **Conexão (G+ Connect):** destaques no alto em duas colunas e agenda em 3 colunas, sem coluna gigante ao lado de uma curta.
- Mantidas por decisão do usuário (animações): o hover dourado dos cards (borda girando, brilho e zoom do ícone) e a chegada do topo do perfil.
- **Tema padrão por seção (23/12):** páginas de LOJAS (`/lojas`, `/explorar-lojas`, página da loja) abrem SEMPRE no modo claro; ARQUITETOS (`/profissionais`, `/explorar`, perfil) e a home abrem SEMPRE no modo escuro. O botão do tema alterna só por enquanto: a escolha fica em memória (`src/lib/theme.ts`), vale dentro da seção e some ao reabrir o site ou entrar em outra seção. Nada vai para o localStorage.
