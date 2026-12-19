# GRUPO G+ | CHECKLIST DO PROJETO

Atualizado em 19/12/2026, conferido no cÃ³digo. Usar este arquivo para ir marcando o avanÃ§o. Para continuar o trabalho, ler antes o [CONTEXTO.md](CONTEXTO.md).

> **Site em dia:** a publicaÃ§Ã£o voltou a passar (CI e Deploy verdes no commit `cc70714`, 19/12 Ã s 12:57). O que estÃ¡ na `main` jÃ¡ aparece nos links abaixo.

- **Site online:** https://idedigitalbr.github.io/grupo-g/
- **Local:** `npm run dev` e abrir http://localhost:5173/grupo-g/
- Os links das rotas abrem o site online. Exemplos usados: loja `breton`, arquiteta `marina-cavalcante`, produto `ST-001`, dica `acabamentos`.

**Legenda:** âœ… concluÃ­do Â· âœ”ï¸ parcial Â· â³ aguardando cliente Â· [ ] nÃ£o comeÃ§ou

## RESUMO

| Parte | SituaÃ§Ã£o |
|---|---|
| Telas pÃºblicas | âœ… todas em React |
| PainÃ©is e prÃ©vias | âœ… os 6 painÃ©is e as prÃ©vias `/evolucao` em React com shadcn/ui, rotas no React Router (motor antigo jÃ¡ removido) |
| Listas com 18 cards e "Ver mais" | âœ… pÃºblicas e dos painÃ©is (19/12) |
| PublicaÃ§Ã£o do site | âœ… CI e Deploy verdes |
| TÃ©cnico | âœ… shadcn/ui, React Hook Form + Zod e auditoria de acessibilidade (inclui `/orcamento` e `/validar-cupom`) fechados em 19/12 |
| CÃ³digo antigo | âœ… limpeza de 19/12: arquivos, cÃ³pias e CSS do protÃ³tipo sem uso removidos (ver CHANGELOG) |
| ProduÃ§Ã£o (backend, login, banco etc.) | [ ] nÃ£o comeÃ§ou |
| Cliente | â³ 15 itens aguardando resposta |

---

## 1. CONCLUÃDO âœ…

### Telas pÃºblicas em React

### InÃ­cio e institucionais
- [âœ…] [`/`](https://idedigitalbr.github.io/grupo-g/#/) Home: vÃ­deo de fundo, logo animada, "EM BREVE..."
- [âœ…] [`/sobre`](https://idedigitalbr.github.io/grupo-g/#/sobre) ApresentaÃ§Ã£o do ecossistema
- [âœ…] [`/termos`](https://idedigitalbr.github.io/grupo-g/#/termos) Termos de uso
- [âœ…] [`/privacidade`](https://idedigitalbr.github.io/grupo-g/#/privacidade) Privacidade e dados
- [âœ…] [`/divulgue-sua-marca`](https://idedigitalbr.github.io/grupo-g/#/divulgue-sua-marca) PÃ¡gina da IDE Digital
- [âœ…] [`/ajuda`](https://idedigitalbr.github.io/grupo-g/#/ajuda) Central de ajuda (FAQ)
- [âœ…] [`/contatos`](https://idedigitalbr.github.io/grupo-g/#/contatos) Fale com a equipe
- [âœ…] [`/entrar`](https://idedigitalbr.github.io/grupo-g/#/entrar) Login demonstrativo
- [âœ…] [`/cadastro`](https://idedigitalbr.github.io/grupo-g/#/cadastro) Cadastro demonstrativo
- [âœ…] PÃ¡gina 404

### Lojas
- [âœ…] [`/lojas`](https://idedigitalbr.github.io/grupo-g/#/lojas) DiretÃ³rio das 24 lojas, com busca e filtros
- [âœ…] [`/lojas`](https://idedigitalbr.github.io/grupo-g/#/lojas) Banner de publicidade a cada 3 linhas (demonstraÃ§Ã£o) em lojas, arquitetos, catÃ¡logo, benefÃ­cios, campanhas, agenda, Connect, dicas e nas subpÃ¡ginas de lojas e arquitetos
- [âœ…] [`/lojas/:loja`](https://idedigitalbr.github.io/grupo-g/#/lojas/breton) (vitrine) PÃ¡gina da loja no layout de referÃªncia: categorias, ajuda, tour em vÃ­deo, seleÃ§Ã£o, serviÃ§os, materiais, cupom e cashback
- [âœ…] [`/lojas/:loja`](https://idedigitalbr.github.io/grupo-g/#/lojas/breton) Barra lateral direita com botÃ£o: integrada ou flutuante (a escolha fica salva); engatada nos dois modos, sÃ³ o miolo rola e "Solicitar orÃ§amento" fica fixo embaixo (19/12)
- [âœ…] [`/lojas`](https://idedigitalbr.github.io/grupo-g/#/lojas) e [`/profissionais`](https://idedigitalbr.github.io/grupo-g/#/profissionais) Barra de filtros com tÃ­tulo fixo em cima, botÃ£o fixo embaixo e sÃ³ o miolo rola (tambÃ©m no catÃ¡logo); botÃ£o para encostar ou soltar a barra; "Limpar tudo" sÃ³ com filtro ativo
- [âœ…] [`/lojas`](https://idedigitalbr.github.io/grupo-g/#/lojas) Card da loja com nota em estrela e total de avaliaÃ§Ãµes (demonstrativo, igual ao da loja); ordenaÃ§Ã£o "Mais populares (melhores avaliaÃ§Ãµes)" em lojas e arquitetos
- [âœ…] Busca do header com o mesmo anel dourado arredondado da busca das listas
- [âœ…] Fundo creme como cor oficial do site no modo claro
- [âœ…] [`/lojas/:loja/produtos`](https://idedigitalbr.github.io/grupo-g/#/lojas/breton/produtos) Produtos e serviÃ§os da loja
- [âœ…] [`/lojas/:loja/cupons`](https://idedigitalbr.github.io/grupo-g/#/lojas/breton/cupons) Cupons da loja (cashback fica para depois)
- [âœ…] [`/lojas/:loja/dicas`](https://idedigitalbr.github.io/grupo-g/#/lojas/breton/dicas) Dicas da loja
- [âœ…] [`/lojas/:loja/sobre`](https://idedigitalbr.github.io/grupo-g/#/lojas/breton/sobre) HistÃ³ria, missÃ£o e valores

### Arquitetos / profissionais
- [âœ…] [`/profissionais`](https://idedigitalbr.github.io/grupo-g/#/profissionais) DiretÃ³rio com foto, busca e filtros
- [âœ…] [`/profissionais/:nome`](https://idedigitalbr.github.io/grupo-g/#/profissionais/marina-cavalcante) (vitrine) Perfil pÃºblico
- [âœ…] [`/profissionais/:nome/projetos`](https://idedigitalbr.github.io/grupo-g/#/profissionais/marina-cavalcante/projetos) Projetos
- [âœ…] [`/profissionais/:nome/produtos`](https://idedigitalbr.github.io/grupo-g/#/profissionais/marina-cavalcante/produtos) ServiÃ§os oferecidos
- [âœ…] [`/profissionais/:nome/portfolio`](https://idedigitalbr.github.io/grupo-g/#/profissionais/marina-cavalcante/portfolio) PortfÃ³lio em galeria
- [âœ…] [`/profissionais/:nome/dicas`](https://idedigitalbr.github.io/grupo-g/#/profissionais/marina-cavalcante/dicas) Dicas
- [âœ…] [`/profissionais/:nome/sobre`](https://idedigitalbr.github.io/grupo-g/#/profissionais/marina-cavalcante/sobre) Sobre o profissional
- [âœ”ï¸] [`/profissionais/:nome`](https://idedigitalbr.github.io/grupo-g/#/profissionais/marina-cavalcante) Card do diretÃ³rio sobe e vira o topo do perfil (falta ver a animaÃ§Ã£o no navegador)

### CatÃ¡logo e seleÃ§Ã£o
- [âœ…] [`/catalogo`](https://idedigitalbr.github.io/grupo-g/#/catalogo) CatÃ¡logo com filtros e categorias
- [âœ…] [`/produto/:id`](https://idedigitalbr.github.io/grupo-g/#/produto/ST-001) Galeria, descriÃ§Ã£o e seleÃ§Ã£o
- [âœ…] [`/comparar`](https://idedigitalbr.github.io/grupo-g/#/comparar) Comparar atÃ© 4 soluÃ§Ãµes
- [âœ…] [`/selecao`](https://idedigitalbr.github.io/grupo-g/#/selecao) Minha seleÃ§Ã£o, envio Ã s lojas (sem pagamento)
- [âœ…] [`/carrinho`](https://idedigitalbr.github.io/grupo-g/#/carrinho) e [`/checkout`](https://idedigitalbr.github.io/grupo-g/#/checkout) Atalhos que levam Ã  seleÃ§Ã£o

### ConteÃºdo e rede
- [âœ…] [`/dicas`](https://idedigitalbr.github.io/grupo-g/#/dicas) e [`/dicas/:id`](https://idedigitalbr.github.io/grupo-g/#/dicas/acabamentos) ConteÃºdo editorial
- [âœ…] [`/business`](https://idedigitalbr.github.io/grupo-g/#/business) Landing G+ Business
- [âœ…] [`/campanhas`](https://idedigitalbr.github.io/grupo-g/#/campanhas) Campanhas das lojas
- [âœ…] [`/beneficios`](https://idedigitalbr.github.io/grupo-g/#/beneficios) Clube de Parceiros
- [âœ…] [`/eventos`](https://idedigitalbr.github.io/grupo-g/#/eventos) Agenda G+
- [âœ…] [`/connect`](https://idedigitalbr.github.io/grupo-g/#/connect) G+ Connect
- [âœ…] Tema claro/escuro com alternador no cabeÃ§alho
- [âœ…] [`/orcamento`](https://idedigitalbr.github.io/grupo-g/#/orcamento) Briefing do projeto (tambÃ©m em `/cliente/projetos/novo`)
- [âœ…] [`/validar-cupom`](https://idedigitalbr.github.io/grupo-g/#/validar-cupom) ValidaÃ§Ã£o de voucher pelo parceiro

### Listas com 18 cards e "Ver mais"
- [âœ…] [Lojas](https://idedigitalbr.github.io/grupo-g/#/lojas), [profissionais](https://idedigitalbr.github.io/grupo-g/#/profissionais), [catÃ¡logo](https://idedigitalbr.github.io/grupo-g/#/catalogo) e [dicas](https://idedigitalbr.github.io/grupo-g/#/dicas)
- [âœ…] [Campanhas](https://idedigitalbr.github.io/grupo-g/#/campanhas), [benefÃ­cios](https://idedigitalbr.github.io/grupo-g/#/beneficios) e [eventos](https://idedigitalbr.github.io/grupo-g/#/eventos)
- [âœ…] Cupons da [loja](https://idedigitalbr.github.io/grupo-g/#/lojas/breton/cupons), com validade em destaque
- [âœ…] Cupons em formato de ticket (Ticket Gold com painel branco nos dois temas), em duas colunas, 8 de inÃ­cio + "Ver mais", na loja e no perfil do arquiteto
- [âœ…] Perfil da [loja](https://idedigitalbr.github.io/grupo-g/#/lojas/breton): produtos, cupons, avaliaÃ§Ãµes e dicas
- [âœ…] Perfil do [arquiteto](https://idedigitalbr.github.io/grupo-g/#/profissionais/marina-cavalcante): projetos, portfÃ³lio e dicas
- [âœ…] Cupons e [serviÃ§os](https://idedigitalbr.github.io/grupo-g/#/profissionais/marina-cavalcante/produtos) do arquiteto
- [âœ…] AvaliaÃ§Ãµes da loja; projetos, portfÃ³lio e dicas do arquiteto
- [âœ…] Agenda do [G+ Connect](https://idedigitalbr.github.io/grupo-g/#/connect)
- [âœ…] PainÃ©is (19/12): listas curtas completadas para 18 ou mais registros de exemplo (projetos do cliente, oportunidades, propostas, leads, portfÃ³lio, benefÃ­cios de colaborador, banners, cupons, campanhas e produtos da loja, conteÃºdo, usuÃ¡rios, parceiros, pesquisas e auditoria). Tabelas longas usam `<Table paged>` (18 linhas + "Ver mais"). Dados em `initialState.json`; quem jÃ¡ tinha dados salvos recebe os novos por `moreListsSeed` em `demoStore.ts`
- Fora dessa regra, por decisÃ£o: vitrine da loja e do arquiteto (layout fixo do print), carrossel de avaliaÃ§Ãµes (6), missÃµes, pontos e ranking (regras aguardam o cliente) e roadmap

### TÃ©cnico
- [âœ…] React 19 + TypeScript + Vite + HashRouter, com rotas no React Router
- [âœ…] Zustand com persistÃªncia e serviÃ§os simulados (`src/services/`)
- [âœ…] Design system Premium Gold e tema claro/escuro
- [âœ…] 106 testes unitÃ¡rios (21 arquivos)
- [âœ…] Auditoria de acessibilidade das telas pÃºblicas passa (`f48de47`)
- [âœ…] Testes E2E no navegador passam (o teste da loja jÃ¡ espera o card abrir em janela)
- [âœ…] CI verde e publicaÃ§Ã£o no GitHub Pages em dia
- [âœ…] Nomes "Legacy" saÃ­ram do cÃ³digo: `useLegacyData` virou `useDemoData` (`src/pages/useDemoData.ts`) e os tipos viraram `StoreRecord`, `ProfessionalRecord` etc.
- [âœ…] Destaque de hover e foco em todos os cards e blocos clicÃ¡veis
- [âœ…] Banners promocionais a cada 3 linhas, com campanhas em `src/data/campaigns.ts`
- [âœ…] Sem preÃ§o em nenhum lugar do site (cards, produto, seleÃ§Ã£o, janela da loja, cupons): o grupo nÃ£o trabalha com preÃ§os (19/12)
- [âœ…] Categorias dos cards viraram badge fino (`CategoryBadge`); vitrine da loja voltou ao mosaico: "SeleÃ§Ã£o especial" com 4 cards e o mosaico de "ServiÃ§os da loja" com 3 (um grande, dois menores) colado abaixo do banner "Do material ao projeto", sem cabeÃ§alho repetido "Produtos em destaque" (19/12), sem banner nem "Ver mais" entre seÃ§Ãµes; 18 + "Ver mais" fica sÃ³ nas listas (19/12)
- [âœ…] Chips de filtro (Todos, Planejados...) da aba Produtos/ServiÃ§os da loja ficam centralizados na mesma largura da grade de cards, no desktop (barra flutuante ou encostada) e no celular; com a barra lateral solta, o topo dela desce atÃ© o topo do primeiro bloco de cards da aba (Vitrine: cards de categorias; Produtos e ServiÃ§os: grade de cards; Cupons, Dicas e Sobre: topo do conteÃºdo). A distÃ¢ncia Ã© medida por `AsideAlign` a partir do elemento com `data-aside-anchor` (19/12)
- [âœ…] Aba ServiÃ§os da loja refeita (`StoreServices.tsx` + `store-services.css`): uma abertura sÃ³, num cartÃ£o: em cima, clara, a planta esfumada com "Do material ao projeto" centralizado; embaixo, painel escuro com borda curva (onda SVG com fio dourado e brilho que percorre) e "Como funciona" em 4 passos ligados por fio dourado, com entrada animada em sequÃªncia, fio que se desenha e zoom/brilho nos Ã­cones no hover (sem animaÃ§Ã£o com prefers-reduced-motion), tÃ­tulo "ConheÃ§a alguns projetos" centralizado e chips por tipo de serviÃ§o (Consultoria, Projeto, Obra, Reformas) centralizados, e a lista no estilo do mosaico da Vitrine (foto grande e limpa, cantos bem arredondados, degradÃª suave sÃ³ na base, seta redonda; sÃ³ 2 linhas de texto: tÃ­tulo em destaque e subtÃ­tulo curto apagado, sem badge sobre a foto; proporÃ§Ãµes 2,1:1 na linha de 2 e 1,46:1 na de 3; seta redonda sÃ³ no hover/foco (sempre visÃ­vel no toque), tambÃ©m no mosaico da Vitrine; gap Ãºnico de 18px na horizontal e na vertical; degradÃª escuro firme na base, atÃ© ~48% da altura): em ritmo de 11 cards que se repete: mosaico 1 grande + 2 menores, linha de 3, linha de 2 grandes e linha de 3 menores; abre com um ritmo (11 cards) e "Ver mais" carrega o prÃ³ximo (exceÃ§Ã£o Ã  regra de 18, sÃ³ nesta aba) (sem chamada final: a aba termina no "Ver mais"); sem preÃ§os; a barra lateral alinha com o topo do banner (19/12)
- [âœ…] SubpÃ¡ginas da loja (Produtos, ServiÃ§os, Cupons, Dicas, Sobre) e do arquiteto sem banner promocional no meio das listas; os banners ficam sÃ³ nos diretÃ³rios e listas gerais; 18 cards + "Ver mais" continua (19/12)
- [âœ…] Documentos de QA e assets atualizados (em `docs/`, sÃ³ no PC)

---

## 2. PAUSADO (continuar daqui)

- [x] **Publicar o site:** feito, CI e Deploy verdes (19/12)
- [âœ”ï¸] Cards da [loja](https://idedigitalbr.github.io/grupo-g/#/lojas/breton) abrindo em modal (SeleÃ§Ã£o especial, materiais, produtos, serviÃ§os e dicas): **feito, testado no navegador (claro, escuro e celular) e enviado**. PÃ¡gina da loja liberada para o shadcn/ui
- [x] shadcn/ui completo (19/12): todos os `<button>` viraram `Button` (variante `bare` quando a tela dÃ¡ o estilo), buscas viraram `Input`, opÃ§Ãµes redondas viraram `RadioGroup`, a barra do vÃ­deo virou `Slider` e a lista simples do `GSelect` virou `Select` (o mega menu segue prÃ³prio, por ser o padrÃ£o de modal do projeto). Lint, typecheck, 106 testes e 30 testes de navegador passam; conferido no navegador
- [x] Limpar o estilo antigo do topo do perfil do arquiteto (`professional-profile.css`): feito em 19/12, saÃ­ram o hero antigo, o retrato e as grades antigas de portfÃ³lio, serviÃ§os e dicas (cerca de 250 linhas sem uso, tambÃ©m em `theme.css` e `card-padding.css`)

---

## 3. PENDENTE
### DÃºvidas e pendÃªncias abertas (19/12)
- [ ] Perfil do arquiteto (one page): esperando mais prints do cliente
- [ ] Faixas "Vamos conversar sobre o seu projeto?" (perfil do arquiteto) e "Precisa de ajuda para o seu projeto?" (Vitrine da loja): o cliente sÃ³ mandou tirar da aba ServiÃ§os (feito); aguardando resposta se tira desses dois
- [âœ…] PadrÃ£o Ãºnico de tÃ­tulo de seÃ§Ã£o (38px/42px/600, rÃ³tulo dourado espaÃ§ado, linha dourada curta) aplicado na Vitrine, no "Como funciona" da aba ServiÃ§os, nas avaliaÃ§Ãµes e no arquiteto (19/12)
- [âœ…] Aba ServiÃ§os: chips e barra lateral idÃªnticos aos da aba Produtos (chips na linha de cima da grade, barra alinhada ao topo do primeiro mosaico), medido no navegador (19/12)
- [âœ…] Aba ServiÃ§os reorganizada (19/12): banner "Do material ao projeto" e tÃ­tulo da lista apagados; abre nos chips; "Como funciona" virou painel escuro prÃ³prio, no meio da lista, depois do primeiro mosaico e da primeira linha de 3 cards (Vidros e esquadrias, Projeto ArquitetÃ´nico, Reforma Completa)
- [ ] Conferir no navegador do cliente as animaÃ§Ãµes da abertura da aba ServiÃ§os (o navegador de teste estÃ¡ com "reduzir movimento" ligado)
- [âœ”ï¸] Carrossel de avaliaÃ§Ãµes: existe sÃ³ na aba Sobre da loja (6 demonstrativas, trÃªs por vez); a Vitrine nÃ£o tem avaliaÃ§Ãµes

Os painÃ©is e as prÃ©vias abaixo jÃ¡ estÃ£o todos em React, como demonstraÃ§Ã£o. O que falta Ã© a parte de ProduÃ§Ã£o.

### PAINEL DO CLIENTE (em React)
- [âœ…] [`/cliente`](https://idedigitalbr.github.io/grupo-g/#/cliente) VisÃ£o geral
- [âœ…] [`/cliente/projetos`](https://idedigitalbr.github.io/grupo-g/#/cliente/projetos) Lista de projetos
- [âœ…] [`/cliente/projetos/novo`](https://idedigitalbr.github.io/grupo-g/#/cliente/projetos/novo) Meu Projeto G+ (briefing em 3 etapas)
- [âœ…] `/cliente/projetos/:id` Detalhe e linha do tempo
- [âœ…] [`/cliente/solicitacoes`](https://idedigitalbr.github.io/grupo-g/#/cliente/solicitacoes) SolicitaÃ§Ãµes e propostas
- [âœ…] [`/cliente/orcamentos`](https://idedigitalbr.github.io/grupo-g/#/cliente/orcamentos) Acompanhamento da seleÃ§Ã£o enviada
- [âœ…] [`/cliente/mensagens`](https://idedigitalbr.github.io/grupo-g/#/cliente/mensagens) Conversas
- [âœ…] [`/cliente/favoritos`](https://idedigitalbr.github.io/grupo-g/#/cliente/favoritos) Lojas e profissionais salvos
- [âœ…] [`/cliente/beneficios`](https://idedigitalbr.github.io/grupo-g/#/cliente/beneficios) BenefÃ­cios
- [âœ…] [`/cliente/perfil`](https://idedigitalbr.github.io/grupo-g/#/cliente/perfil) Dados do cliente
- [âœ…] [`/cliente/privacidade`](https://idedigitalbr.github.io/grupo-g/#/cliente/privacidade) Consentimentos (LGPD)

### PAINEL DO ARQUITETO / PROFISSIONAL (em React)
- [âœ…] [`/profissional`](https://idedigitalbr.github.io/grupo-g/#/profissional) Dashboard
- [âœ…] [`/profissional/oportunidades`](https://idedigitalbr.github.io/grupo-g/#/profissional/oportunidades) Aceitar ou recusar pedidos
- [âœ…] [`/profissional/propostas`](https://idedigitalbr.github.io/grupo-g/#/profissional/propostas) Propostas e valores
- [âœ…] [`/profissional/portfolio`](https://idedigitalbr.github.io/grupo-g/#/profissional/portfolio) Editar portfÃ³lio
- [âœ…] [`/profissional/perfil`](https://idedigitalbr.github.io/grupo-g/#/profissional/perfil) Dados e especialidades
- [âœ…] [`/profissional/mensagens`](https://idedigitalbr.github.io/grupo-g/#/profissional/mensagens) Conversas com clientes
- [âœ…] [`/profissional/pontuacao`](https://idedigitalbr.github.io/grupo-g/#/profissional/pontuacao) Pontos e comprovantes
- [âœ…] [`/profissional/jogo`](https://idedigitalbr.github.io/grupo-g/#/profissional/jogo) Estrelas e missÃµes
- [âœ…] [`/profissional/ranking`](https://idedigitalbr.github.io/grupo-g/#/profissional/ranking) Top 10 bimestral
- [âœ…] [`/profissional/beneficios`](https://idedigitalbr.github.io/grupo-g/#/profissional/beneficios) Clube de Parceiros por nÃ­vel
- [âœ…] [`/profissional/cupom`](https://idedigitalbr.github.io/grupo-g/#/profissional/cupom) Voucher de 15 minutos
- [âœ…] [`/profissional/eventos`](https://idedigitalbr.github.io/grupo-g/#/profissional/eventos) RSVP e check-in
- [âœ…] [`/profissional/comunidade`](https://idedigitalbr.github.io/grupo-g/#/profissional/comunidade) G+ Connect
- [âœ…] [`/profissional/pesquisas`](https://idedigitalbr.github.io/grupo-g/#/profissional/pesquisas) NPS
- [âœ…] [`/profissional/selo`](https://idedigitalbr.github.io/grupo-g/#/profissional/selo) Selo digital SVG

### PAINEL DO LOJISTA (em React)
- [âœ…] [`/lojista`](https://idedigitalbr.github.io/grupo-g/#/lojista) Painel comercial
- [âœ…] [`/lojista/lojas`](https://idedigitalbr.github.io/grupo-g/#/lojista/lojas) Trocar de loja (multi-loja)
- [âœ…] [`/lojista/vitrine`](https://idedigitalbr.github.io/grupo-g/#/lojista/vitrine) Editar minissite
- [âœ…] [`/lojista/catalogo`](https://idedigitalbr.github.io/grupo-g/#/lojista/catalogo) Produtos e serviÃ§os
- [âœ…] [`/lojista/leads`](https://idedigitalbr.github.io/grupo-g/#/lojista/leads) CRM Kanban
- [âœ…] [`/lojista/campanhas`](https://idedigitalbr.github.io/grupo-g/#/lojista/campanhas) Campanhas
- [âœ…] [`/lojista/cupons`](https://idedigitalbr.github.io/grupo-g/#/lojista/cupons) Cupons e limites
- [âœ…] [`/lojista/pontuacao`](https://idedigitalbr.github.io/grupo-g/#/lojista/pontuacao) LanÃ§ar pontos e comprovantes
- [âœ…] [`/lojista/equipe`](https://idedigitalbr.github.io/grupo-g/#/lojista/equipe) Representantes e acessos
- [âœ…] [`/lojista/gamificacao`](https://idedigitalbr.github.io/grupo-g/#/lojista/gamificacao) ParticipaÃ§Ã£o da loja
- [âœ…] [`/lojista/indicadores`](https://idedigitalbr.github.io/grupo-g/#/lojista/indicadores) Funil e indicadores

### PAINEL DO PARCEIRO (em React)
- [âœ…] [`/parceiro`](https://idedigitalbr.github.io/grupo-g/#/parceiro) Dashboard
- [âœ…] [`/parceiro/beneficios`](https://idedigitalbr.github.io/grupo-g/#/parceiro/beneficios) Vantagens oferecidas
- [âœ…] [`/parceiro/resgates`](https://idedigitalbr.github.io/grupo-g/#/parceiro/resgates) Validar cÃ³digos
- [âœ…] [`/parceiro/relatorios`](https://idedigitalbr.github.io/grupo-g/#/parceiro/relatorios) RelatÃ³rios de resgates
- [âœ…] [`/parceiro/perfil`](https://idedigitalbr.github.io/grupo-g/#/parceiro/perfil) Dados do estabelecimento

### PAINEL DO COLABORADOR (em React)
- [âœ…] [`/colaborador`](https://idedigitalbr.github.io/grupo-g/#/colaborador) VisÃ£o geral
- [âœ…] [`/colaborador/beneficios`](https://idedigitalbr.github.io/grupo-g/#/colaborador/beneficios) EducaÃ§Ã£o, saÃºde, gastronomia e serviÃ§os
- [âœ…] [`/colaborador/voucher`](https://idedigitalbr.github.io/grupo-g/#/colaborador/voucher) Voucher temporÃ¡rio
- [âœ…] [`/colaborador/perfil`](https://idedigitalbr.github.io/grupo-g/#/colaborador/perfil) VÃ­nculo empresarial

### PAINEL ADMIN G+ (em React)
- [âœ…] [`/admin`](https://idedigitalbr.github.io/grupo-g/#/admin) Dashboard
- [âœ…] [`/admin/usuarios`](https://idedigitalbr.github.io/grupo-g/#/admin/usuarios) UsuÃ¡rios e acessos
- [âœ…] [`/admin/privacidade`](https://idedigitalbr.github.io/grupo-g/#/admin/privacidade) Pedidos de titulares (LGPD)
- [âœ…] [`/admin/empresas`](https://idedigitalbr.github.io/grupo-g/#/admin/empresas) As 24 lojas e grupos
- [âœ…] [`/admin/profissionais`](https://idedigitalbr.github.io/grupo-g/#/admin/profissionais) Aprovar perfis
- [âœ…] [`/admin/banners`](https://idedigitalbr.github.io/grupo-g/#/admin/banners) Banners da home
- [âœ…] [`/admin/conteudo`](https://idedigitalbr.github.io/grupo-g/#/admin/conteudo) ConteÃºdo e moderaÃ§Ã£o
- [âœ…] [`/admin/campanhas`](https://idedigitalbr.github.io/grupo-g/#/admin/campanhas) Campanhas
- [âœ…] [`/admin/cupons`](https://idedigitalbr.github.io/grupo-g/#/admin/cupons) Cupons e benefÃ­cios
- [âœ…] [`/admin/pontuacao`](https://idedigitalbr.github.io/grupo-g/#/admin/pontuacao) Comprovantes e estornos
- [âœ…] [`/admin/jogo`](https://idedigitalbr.github.io/grupo-g/#/admin/jogo) MissÃµes, nÃ­veis e ranking
- [âœ…] [`/admin/eventos`](https://idedigitalbr.github.io/grupo-g/#/admin/eventos) Eventos e check-in
- [âœ…] [`/admin/pesquisas`](https://idedigitalbr.github.io/grupo-g/#/admin/pesquisas) Pesquisas e NPS
- [âœ…] [`/admin/parceiros`](https://idedigitalbr.github.io/grupo-g/#/admin/parceiros) Parceiros externos
- [âœ…] [`/admin/colaboradores`](https://idedigitalbr.github.io/grupo-g/#/admin/colaboradores) Regras de colaboradores
- [âœ…] [`/admin/crm`](https://idedigitalbr.github.io/grupo-g/#/admin/crm) SegmentaÃ§Ã£o e comunicaÃ§Ã£o
- [âœ…] [`/admin/relatorios`](https://idedigitalbr.github.io/grupo-g/#/admin/relatorios) Indicadores e exportaÃ§Ã£o CSV
- [âœ…] [`/admin/migracao`](https://idedigitalbr.github.io/grupo-g/#/admin/migracao) CRM legado
- [âœ…] [`/admin/governanca`](https://idedigitalbr.github.io/grupo-g/#/admin/governanca) Rateio e premiaÃ§Ãµes
- [âœ…] [`/admin/roadmap`](https://idedigitalbr.github.io/grupo-g/#/admin/roadmap) MVP e 12 sprints
- [âœ…] [`/admin/monetizacao`](https://idedigitalbr.github.io/grupo-g/#/admin/monetizacao) Modelo econÃ´mico
- [âœ…] [`/admin/auditoria`](https://idedigitalbr.github.io/grupo-g/#/admin/auditoria) HistÃ³rico de aÃ§Ãµes
- [âœ…] [`/admin/configuracoes`](https://idedigitalbr.github.io/grupo-g/#/admin/configuracoes) ConfiguraÃ§Ãµes e reset da demo

### PRÃ‰VIAS PÃ“S-LANÃ‡AMENTO (em React)
- [âœ…] [`/evolucao/ia-visual`](https://idedigitalbr.github.io/grupo-g/#/evolucao/ia-visual)
- [âœ…] [`/evolucao/impacto`](https://idedigitalbr.github.io/grupo-g/#/evolucao/impacto)
- [âœ…] [`/evolucao/revista`](https://idedigitalbr.github.io/grupo-g/#/evolucao/revista)
- [âœ…] [`/evolucao/partner`](https://idedigitalbr.github.io/grupo-g/#/evolucao/partner)
- [âœ…] [`/evolucao/automacoes`](https://idedigitalbr.github.io/grupo-g/#/evolucao/automacoes)
- [âœ…] [`/evolucao/bi`](https://idedigitalbr.github.io/grupo-g/#/evolucao/bi)
- [âœ…] [`/evolucao/cashback-chat`](https://idedigitalbr.github.io/grupo-g/#/evolucao/cashback-chat)
- [âœ…] [`/evolucao/app`](https://idedigitalbr.github.io/grupo-g/#/evolucao/app)

### TÃ©cnico
- [âœ…] Tudo em React, dados no Zustand e motor antigo removido
- [âœ…] AÃ§Ãµes e janelas dos painÃ©is em React
- [âœ…] React Hook Form: contato, orÃ§amento, perfis e o briefing "Meu Projeto G+" (`ProjectWizard.tsx`, cada etapa valida sÃ³ os seus campos). Login e cadastro sÃ£o demonstrativos, com os campos desligados e a escolha de perfil, entÃ£o nÃ£o tÃªm validaÃ§Ã£o
- [âœ…] Zod
- [x] shadcn/ui (completo em 19/12)
- [âœ…] Mais testes unitÃ¡rios das telas React

### ProduÃ§Ã£o
- [ ] Backend e API
- [ ] Login real e permissÃµes no servidor
- [ ] Banco de dados (sair do `localStorage`)
- [ ] Envio de e-mail e WhatsApp
- [ ] Chat em tempo real
- [ ] Pagamentos e cobranÃ§a
- [ ] Logs
- [ ] Backups e recuperaÃ§Ã£o
- [â³] DomÃ­nio prÃ³prio
- [â³] Hospedagem definitiva (hoje: GitHub Pages)

---

## 4. AGUARDANDO O CLIENTE â³

Detalhes em `docs/PENDENCIAS-PARA-VALIDACAO.md`.
- [â³] VÃ­deo real do tour da loja e fotos em boa resoluÃ§Ã£o
- [â³] Logo vetorial oficial e manual de marca
- [â³] Lista oficial das 24 lojas e autorizaÃ§Ã£o de marca e imagens
- [â³] Dados de cada loja (endereÃ§o, WhatsApp, Instagram, catÃ¡logo)
- [â³] Representantes e nÃ­veis de acesso
- [â³] Jornadas e permissÃµes por perfil
- [â³] Regras de pontos (conversÃ£o de compra em pontos)
- [â³] Regras das 5 estrelas, missÃµes e ranking
- [â³] PrÃªmios e aspectos jurÃ­dicos
- [â³] Rateio: igual ou proporcional
- [â³] PreÃ§os, planos e mensalidade
- [â³] Regras de parceiros e colaboradores
- [â³] Acesso ao CRM legado
- [â³] LGPD e polÃ­tica de privacidade
- [â³] Cronograma das 12 sprints e ata da reuniÃ£o de 16/12

## AtualizaÃ§Ã£o: pÃ¡ginas completas de serviÃ§o, produto e dica (19/12)

- Clicar em um card de serviÃ§o, produto ou dica da loja abre um modal grande com rolagem, com conteÃºdo completo e layout prÃ³prio: **serviÃ§o** (dossiÃª escuro, linha do tempo, incluso e nÃ£o incluso, referÃªncias), **produto** (galeria, abas, especificaÃ§Ãµes, materiais, onde usar) e **dica** (artigo de blog com Ã­ndice, citaÃ§Ã£o e checklist).
- As rotas /produto/:id e /dicas/:id usam os mesmos componentes (src/components/detail/DetailViews.tsx); o texto de exemplo fica em src/content/ (serviceContent, productContent, tipContent). Sem preÃ§o.
- Falta: texto prÃ³prio por produto (hoje por famÃ­lia) e uma rota prÃ³pria para serviÃ§o.
- [âœ…] Topo do perfil do arquiteto: faixa sempre escura (nos dois temas) com a foto do projeto (cadeiras) escurecida ao fundo; o card fica sem fundo prÃ³prio
