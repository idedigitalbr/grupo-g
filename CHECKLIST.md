# GRUPO G+ | CHECKLIST DO PROJETO

Atualizado em 22/12/2026, conferido no código. Usar este arquivo para ir marcando o avanço. Para continuar o trabalho, ler antes o [CONTEXTO.md](CONTEXTO.md).

> **GitHub Pages desligado (23/12):** o site deixou de ser publicado no GitHub Pages e o workflow de deploy foi removido. A `main` está em dia no GitHub (só o CI de testes roda a cada push). A próxima etapa é publicar em uma VPS (ver o bloco "Preparar para a VPS" no fim deste arquivo).

- **Site online:** nenhum por enquanto (o endereço antigo do GitHub Pages saiu do ar; o novo virá com a VPS)
- **Local:** `npm run dev` e abrir http://localhost:5173/grupo-g/
- Os links das rotas abaixo abrem o site local (porta 5173; se o `npm run dev` estiver em outra porta, trocar o número). Exemplos usados: loja `breton`, arquiteta `marina-cavalcante`, produto `ST-001`, dica `acabamentos`.

**Legenda:** ✅ concluído · ✔️ parcial · ⏳ aguardando cliente · [ ] não começou

## RESUMO

| Parte | Situação |
|---|---|
| Telas públicas | ✅ todas em React |
| Painéis e prévias | ✅ os 6 painéis e as prévias `/evolucao` em React com shadcn/ui, rotas no React Router (motor antigo já removido) |
| Endereços dos painéis | ✅ `/painel/<perfil>` (cliente, profissional, lojista, parceiro, colaborador, admin) e CRMs por baixo, sem `#`; links antigos redirecionam; `404.html` no Pages (22/12) |
| Trocar de perfil só para a administração ("entrar como") | ✅ 23/12: item some para todo perfil que não é admin (também no menu do site); a administração escolhe o tipo, busca uma pessoa real (lista de 18 com "Ver mais") e entra no painel dela, com faixa "Você está vendo como …" e botão "Voltar ao admin". Servidor: `POST /api/v1/admin/impersonate` (só ADMIN pela sessão do site; 403 para os demais, chave de acesso, outra administração e conta inativa), `POST …/impersonate/stop`, cookie httpOnly preso à sessão do admin e ao banco (tabela `impersonation`, prazo de 2 h), auditoria de início, fim e das ações feitas no meio; sem criar chave de acesso nem escolher tipo de conta durante o acesso. Testes de permissão em `server/tests/impersonation.test.ts`. Sem API (demonstração), só o perfil admin de exemplo vê o seletor antigo |
| CRM kanban e moldura dos painéis | ✅ 23/12 (colunas sem rolagem interna e barra lateral fixa no rodapé; "+" no topo da etapa; "Adicionar novo" entre cards e botão de criar etapa entre colunas (mouse parado ~1 s, com esqueleto); etapas renomeáveis, criáveis e recolhíveis, salvas no navegador; topo e filtros responsivos com o menu aberto ou fechado; layout do CRM igual ao alvo do cliente: título, indicadores compactos, barra de abas e filtros, colunas pastel com avatar; menu recolhido estilo ChatGPT; menu reorganizado: um único item "CRM" por perfil (arquiteto e lojista); no arquiteto, Oportunidades e Propostas viraram abas do CRM, ao lado de Funil, Contatos, Pós-venda e Relatórios): kanban com arrastar (@dnd-kit: mouse, dedo e teclado) no CRM do arquiteto, funil do admin e leads da loja; menu lateral escuro com seções e header com a conta da pessoa (referência: CRM Bio). Abas Funil, Contatos e Pós-venda (?aba=) prontas. Filtros (busca, etapa, ordem, só com valor) prontos. Ficha do card (clique ou botão de ampliar) e aba Relatórios prontas. **Empresas e contatos e Pós-venda prontas e gravando no banco (23/12):** agenda de empresas e pessoas (cadastro, ficha, busca, filtro Empresas/Pessoas, quem veio do funil entra como "Do funil" e pode ser salvo) e Pós-venda (todo atendimento concluído, pedir avaliação, nota, retorno marcado, anotações, filtro por situação); anotação salva no card do funil (ficha). Coleções `crmContacts` e `afterSales` na API (arquiteto = o que é dele, lojista = o da loja). Falta: relatórios com mais cortes, importar contatos por planilha |
| Listas com 18 cards e "Ver mais" | ✅ públicas e dos painéis (19/12) |
| Publicação do site | ⏳ GitHub Pages desligado em 23/12; falta publicar na VPS |
| Técnico | ✅ shadcn/ui, React Hook Form + Zod e auditoria de acessibilidade (inclui `/orcamento` e `/validar-cupom`) fechados em 19/12 |
| Código antigo | ✅ limpeza de 19/12: arquivos, cópias e CSS do protótipo sem uso removidos (ver CHANGELOG) |
| Stack com banco, API, CLI e IA (local, `server/`) | ✔️ em andamento desde 22/12: ver o bloco "Stack backend" no fim deste arquivo e `docs/PLANO-STACK.md` |
| Selo "Verificado" (23/12) | ✅ lojas e arquitetos com conta real no banco ganham o selo dourado com a dica "Conta verificada" (cards, topo da loja, perfil do arquiteto). O servidor calcula (`_meta.verified`: existe usuário ativo ligado à loja/perfil), então quem ganha conta recebe o selo sozinho; quem é só exemplo continua sem selo |
| Painel do arquiteto grava o perfil (23/12) | ✅ `/painel/profissional/perfil` (com API e conta real) edita foto, capa, sobre, formação, especialidades, cidade/UF, telefone, e-mail, Instagram e registro, e `/painel/profissional/portfolio` publica, edita e apaga projetos com foto enviada ao servidor. Grava com `PATCH /api/v1/professionals/<id>` e a cópia local troca na hora: `/profissionais` e o perfil público mostram a mudança sem recarregar (Instagram e WhatsApp do perfil público viram links reais). Servidor: o dono só edita o próprio perfil (conta ligada por `professionalSlug` ou dona do registro) e só os campos de apresentação; pontos, estrelas, nota e situação seguem da equipe G+. Sem API (demonstração) o painel continua como antes |
| 19 profissionais completos (23/12) | ✅ cada perfil com apresentação, especialidades, 6 serviços, contato de exemplo, foto, capa e portfólio gravados no banco (seed idempotente `npm run seed:professionals`, aplicado no deploy). Imagens e créditos em `CREDITOS-profissionais.md`. **Pendente (informação do cliente):** dados, fotos e contatos reais de cada profissional; registro CAU/CREA; trocar as imagens por fotos de banco gratuito com crédito ou as reais. Perfis marcados internamente (`contentSeed.demonstrativo`) |
| 24 lojas completas (23/12) | ✅ cada loja tem logo, fachada, 2 fotos de ambiente, slogan, história, missão/visão/valores, contato, horário, bairro, produtos (5 a 20), serviços e 2 cupons, gravados NO BANCO (collection `stores`, `products`, `coupons`). **Conteúdo demonstrativo** (`demoContent: true`; telefones com prefixo 90000 e e-mails `.example`): trocar pelos dados e fotos do cliente. Imagens próprias (ilustrações vetoriais) em `public/assets/img/lojas/<loja>/`, sem fotos de terceiros; origem em `CREDITOS-lojas.md`. Gerador: `tools/lojas/` (`node tools/lojas/build.mjs --images`). Banco: `npm run seed:lojas` (aceita `-- --dry-run` e `-- --force`), idempotente, só completa o que falta e nunca sobrescreve texto que a loja editou; roda sozinho no `deploy/deploy.sh`. A loja edita slogan, WhatsApp e horário em "Minha vitrine". Pendente: foto real e dados oficiais do cliente |
| Cliente | ⏳ 15 itens aguardando resposta |

---

## 1. CONCLUÍDO ✅

### Telas públicas em React

### Início e institucionais
- [✅] [`/`](http://localhost:5173/grupo-g/) Home: vídeo de fundo, logo animada, "EM BREVE..."
- [✅] [`/sobre`](http://localhost:5173/grupo-g/sobre) Apresentação do ecossistema
- [✅] [`/termos`](http://localhost:5173/grupo-g/termos) Termos de uso
- [✅] [`/privacidade`](http://localhost:5173/grupo-g/privacidade) Privacidade e dados
- [✅] [`/divulgue-sua-marca`](http://localhost:5173/grupo-g/divulgue-sua-marca) Página da IDE Digital
- [✅] [`/ajuda`](http://localhost:5173/grupo-g/ajuda) Central de ajuda (FAQ)
- [✅] [`/contatos`](http://localhost:5173/grupo-g/contatos) Fale com a equipe
- [✅] [`/entrar`](http://localhost:5173/grupo-g/entrar) Login demonstrativo
- [✅] [`/cadastro`](http://localhost:5173/grupo-g/cadastro) Cadastro demonstrativo
- [✅] Página 404

### Lojas
- [✅] [`/lojas`](http://localhost:5173/grupo-g/lojas) Diretório das 24 lojas, com busca e filtros
- [✅] [`/lojas`](http://localhost:5173/grupo-g/lojas) Banner de publicidade a cada 3 linhas (demonstração) em lojas, arquitetos, catálogo, benefícios, campanhas, agenda, Connect, dicas e nas subpáginas de lojas e arquitetos
- [✅] [`/lojas/:loja`](http://localhost:5173/grupo-g/lojas/breton) (vitrine) Página da loja no layout de referência: categorias, ajuda, tour em vídeo, seleção, serviços, materiais, cupom e cashback
- [✅] [`/lojas/:loja`](http://localhost:5173/grupo-g/lojas/breton) Barra lateral direita com botão: integrada ou flutuante (a escolha fica salva); engatada nos dois modos, só o miolo rola e "Solicitar orçamento" fica fixo embaixo (19/12)
- [✅] [`/lojas`](http://localhost:5173/grupo-g/lojas) e [`/profissionais`](http://localhost:5173/grupo-g/profissionais) Barra de filtros com título fixo em cima, botão fixo embaixo e só o miolo rola (também no catálogo); botão para encostar ou soltar a barra; "Limpar tudo" só com filtro ativo
- [✅] [`/lojas`](http://localhost:5173/grupo-g/lojas) Card da loja com nota em estrela e total de avaliações (demonstrativo, igual ao da loja); ordenação "Mais populares (melhores avaliações)" em lojas e arquitetos
- [✅] Busca do header com o mesmo anel dourado arredondado da busca das listas
- [✅] Fundo creme como cor oficial do site no modo claro
- [✅] [`/lojas/:loja/produtos`](http://localhost:5173/grupo-g/lojas/breton/produtos) Produtos e serviços da loja
- [✅] [`/lojas/:loja/cupons`](http://localhost:5173/grupo-g/lojas/breton/cupons) Cupons da loja (cashback fica para depois)
- [✅] [`/lojas/:loja/dicas`](http://localhost:5173/grupo-g/lojas/breton/dicas) Dicas da loja
- [✅] [`/lojas/:loja/sobre`](http://localhost:5173/grupo-g/lojas/breton/sobre) História, missão e valores

### Arquitetos / profissionais
- [✅] [`/profissionais`](http://localhost:5173/grupo-g/profissionais) Diretório com foto, busca e filtros
- [✅] [`/profissionais/:nome`](http://localhost:5173/grupo-g/profissionais/marina-cavalcante) (vitrine) Perfil público
- [✅] [`/profissionais/:nome/projetos`](http://localhost:5173/grupo-g/profissionais/marina-cavalcante/projetos) Projetos
- [✅] [`/profissionais/:nome/produtos`](http://localhost:5173/grupo-g/profissionais/marina-cavalcante/produtos) Serviços oferecidos
- [✅] [`/profissionais/:nome/portfolio`](http://localhost:5173/grupo-g/profissionais/marina-cavalcante/portfolio) Portfólio em galeria
- [✅] [`/profissionais/:nome/dicas`](http://localhost:5173/grupo-g/profissionais/marina-cavalcante/dicas) Dicas
- [✅] [`/profissionais/:nome/sobre`](http://localhost:5173/grupo-g/profissionais/marina-cavalcante/sobre) Sobre o profissional
- [✔️] [`/profissionais/:nome`](http://localhost:5173/grupo-g/profissionais/marina-cavalcante) Card do diretório sobe e vira o topo do perfil (falta ver a animação no navegador)

### Catálogo e seleção
- [✅] [`/catalogo`](http://localhost:5173/grupo-g/catalogo) Catálogo com filtros e categorias
- [✅] [`/produto/:id`](http://localhost:5173/grupo-g/produto/ST-001) Galeria, descrição e seleção
- [✅] [`/comparar`](http://localhost:5173/grupo-g/comparar) Comparar até 4 soluções
- [✅] [`/selecao`](http://localhost:5173/grupo-g/selecao) Minha seleção, envio às lojas (sem pagamento)
- [✅] [`/carrinho`](http://localhost:5173/grupo-g/carrinho) e [`/checkout`](http://localhost:5173/grupo-g/checkout) Atalhos que levam à seleção

### Conteúdo e rede
- [✅] [`/dicas`](http://localhost:5173/grupo-g/dicas) e [`/dicas/:id`](http://localhost:5173/grupo-g/dicas/acabamentos) Conteúdo editorial
- [✅] [`/business`](http://localhost:5173/grupo-g/business) Landing G+ Business
- [✅] [`/campanhas`](http://localhost:5173/grupo-g/campanhas) Campanhas das lojas
- [✅] [`/beneficios`](http://localhost:5173/grupo-g/beneficios) Clube de Parceiros
- [✅] [`/eventos`](http://localhost:5173/grupo-g/eventos) Agenda G+
- [✅] [`/connect`](http://localhost:5173/grupo-g/connect) G+ Connect
- [✅] Tema claro/escuro com alternador no cabeçalho
- [✅] [`/orcamento`](http://localhost:5173/grupo-g/orcamento) Briefing do projeto (também em `/painel/cliente/projetos/novo`)
- [✅] [`/validar-cupom`](http://localhost:5173/grupo-g/validar-cupom) Validação de voucher pelo parceiro

### Listas com 18 cards e "Ver mais"
- [✅] [Lojas](http://localhost:5173/grupo-g/lojas), [profissionais](http://localhost:5173/grupo-g/profissionais), [catálogo](http://localhost:5173/grupo-g/catalogo) e [dicas](http://localhost:5173/grupo-g/dicas)
- [✅] [Campanhas](http://localhost:5173/grupo-g/campanhas), [benefícios](http://localhost:5173/grupo-g/beneficios) e [eventos](http://localhost:5173/grupo-g/eventos)
- [✅] Cupons da [loja](http://localhost:5173/grupo-g/lojas/breton/cupons), com validade em destaque
- [✅] Cupons em formato de ticket (Ticket Gold com painel branco nos dois temas), em duas colunas, 8 de início + "Ver mais", na loja e no perfil do arquiteto; Cupom de Boas-Vindas e Cashback da Vitrine da loja usam o mesmo ticket (cupom antigo removido)
- [✅] Perfil da [loja](http://localhost:5173/grupo-g/lojas/breton): produtos, cupons, avaliações e dicas
- [✅] Perfil do [arquiteto](http://localhost:5173/grupo-g/profissionais/marina-cavalcante): projetos, portfólio e dicas
- [✅] Cupons e [serviços](http://localhost:5173/grupo-g/profissionais/marina-cavalcante/produtos) do arquiteto
- [✅] Avaliações da loja; projetos, portfólio e dicas do arquiteto
- [✅] Agenda do [G+ Connect](http://localhost:5173/grupo-g/connect)
- [✅] Painéis (19/12): listas curtas completadas para 18 ou mais registros de exemplo (projetos do cliente, oportunidades, propostas, leads, portfólio, benefícios de colaborador, banners, cupons, campanhas e produtos da loja, conteúdo, usuários, parceiros, pesquisas e auditoria). Tabelas longas usam `<Table paged>` (18 linhas + "Ver mais"). Dados em `initialState.json`; quem já tinha dados salvos recebe os novos por `moreListsSeed` em `demoStore.ts`
- Fora dessa regra, por decisão: vitrine da loja e do arquiteto (layout fixo do print), carrossel de avaliações (6), missões, pontos e ranking (regras aguardam o cliente) e roadmap

### Técnico
- [✅] React 19 + TypeScript + Vite + React Router com endereços normais (sem `#`); painéis em `/painel/<perfil>`
- [✅] Zustand com persistência e serviços simulados (`src/services/`)
- [✅] Design system Premium Gold e tema claro/escuro
- [✅] 106 testes unitários (21 arquivos)
- [✅] Auditoria de acessibilidade das telas públicas passa (`f48de47`)
- [✅] Testes E2E no navegador passam (o teste da loja já espera o card abrir em janela)
- [✅] CI verde e publicação no GitHub Pages em dia
- [✅] Nomes "Legacy" saíram do código: `useLegacyData` virou `useDemoData` (`src/pages/useDemoData.ts`) e os tipos viraram `StoreRecord`, `ProfessionalRecord` etc.
- [✅] Destaque de hover e foco em todos os cards e blocos clicáveis
- [✅] Banners promocionais a cada 3 linhas, com campanhas em `src/data/campaigns.ts`
- [✅] Sem preço em nenhum lugar do site (cards, produto, seleção, janela da loja, cupons): o grupo não trabalha com preços (19/12)
- [✅] Categorias dos cards viraram badge fino (`CategoryBadge`); vitrine da loja voltou ao mosaico: "Seleção especial" com 4 cards e o mosaico de "Serviços da loja" com 3 (um grande, dois menores) colado abaixo do banner "Do material ao projeto", sem cabeçalho repetido "Produtos em destaque" (19/12), sem banner nem "Ver mais" entre seções; 18 + "Ver mais" fica só nas listas (19/12)
- [✅] Chips de filtro (Todos, Planejados...) da aba Produtos/Serviços da loja ficam centralizados na mesma largura da grade de cards, no desktop (barra flutuante ou encostada) e no celular; com a barra lateral solta, o topo dela desce até o topo do primeiro bloco de cards da aba (Vitrine: cards de categorias; Produtos e Serviços: grade de cards; Cupons, Dicas e Sobre: topo do conteúdo). A distância é medida por `AsideAlign` a partir do elemento com `data-aside-anchor` (19/12)
- [✅] Aba Serviços da loja refeita (`StoreServices.tsx` + `store-services.css`): uma abertura só, num cartão: em cima, clara, a planta esfumada com "Do material ao projeto" centralizado; embaixo, painel escuro com borda curva (onda SVG com fio dourado e brilho que percorre) e "Como funciona" em 4 passos ligados por fio dourado, com entrada animada em sequência, fio que se desenha e zoom/brilho nos ícones no hover (sem animação com prefers-reduced-motion), título "Conheça alguns projetos" centralizado e chips por tipo de serviço (Consultoria, Projeto, Obra, Reformas) centralizados, e a lista no estilo do mosaico da Vitrine (foto grande e limpa, cantos bem arredondados, degradê suave só na base, seta redonda; só 2 linhas de texto: título em destaque e subtítulo curto apagado, sem badge sobre a foto; proporções 2,1:1 na linha de 2 e 1,46:1 na de 3; seta redonda só no hover/foco (sempre visível no toque), também no mosaico da Vitrine; gap único de 18px na horizontal e na vertical; degradê escuro firme na base, até ~48% da altura): em ritmo de 11 cards que se repete: mosaico 1 grande + 2 menores, linha de 3, linha de 2 grandes e linha de 3 menores; abre com um ritmo (11 cards) e "Ver mais" carrega o próximo (exceção à regra de 18, só nesta aba) (sem chamada final: a aba termina no "Ver mais"); sem preços; a barra lateral alinha com o topo do banner (19/12)
- [✅] Subpáginas da loja (Produtos, Serviços, Cupons, Dicas, Sobre) e do arquiteto sem banner promocional no meio das listas; os banners ficam só nos diretórios e listas gerais; 18 cards + "Ver mais" continua (19/12)
- [✅] Documentos de QA e assets atualizados (em `docs/`, só no PC)

---

## 2. PAUSADO (continuar daqui)

- [x] **Publicar o site:** feito, CI e Deploy verdes (19/12)
- [✔️] Cards da [loja](http://localhost:5173/grupo-g/lojas/breton) abrindo em modal (Seleção especial, materiais, produtos, serviços e dicas): **feito, testado no navegador (claro, escuro e celular) e enviado**. Página da loja liberada para o shadcn/ui
- [x] shadcn/ui completo (19/12): todos os `<button>` viraram `Button` (variante `bare` quando a tela dá o estilo), buscas viraram `Input`, opções redondas viraram `RadioGroup`, a barra do vídeo virou `Slider` e a lista simples do `GSelect` virou `Select` (o mega menu segue próprio, por ser o padrão de modal do projeto). Lint, typecheck, 106 testes e 30 testes de navegador passam; conferido no navegador
- [x] Limpar o estilo antigo do topo do perfil do arquiteto (`professional-profile.css`): feito em 19/12, saíram o hero antigo, o retrato e as grades antigas de portfólio, serviços e dicas (cerca de 250 linhas sem uso, também em `theme.css` e `card-padding.css`)

---

## 3. PENDENTE
### Dúvidas e pendências abertas (19/12)
- [ ] Perfil do arquiteto (one page): esperando mais prints do cliente
- [ ] Faixas "Vamos conversar sobre o seu projeto?" (perfil do arquiteto) e "Precisa de ajuda para o seu projeto?" (Vitrine da loja): o cliente só mandou tirar da aba Serviços (feito); aguardando resposta se tira desses dois
- [✅] Padrão único de título de seção (38px/42px/600, rótulo dourado espaçado, linha dourada curta) aplicado na Vitrine, no "Como funciona" da aba Serviços, nas avaliações e no arquiteto (19/12)
- [✅] Aba Serviços: chips e barra lateral idênticos aos da aba Produtos (chips na linha de cima da grade, barra alinhada ao topo do primeiro mosaico), medido no navegador (19/12)
- [✅] Aba Serviços reorganizada (19/12): banner "Do material ao projeto" e título da lista apagados; abre nos chips; "Como funciona" virou painel escuro próprio, no meio da lista, depois do primeiro mosaico e da primeira linha de 3 cards (Vidros e esquadrias, Projeto Arquitetônico, Reforma Completa)
- [ ] Conferir no navegador do cliente as animações da abertura da aba Serviços (o navegador de teste está com "reduzir movimento" ligado)
- [✅] Aba Sobre da loja recriada igual à referência do cliente (`StoreAbout.tsx` + `store-about.css`, prefixo `gsa-`): cartão com foto grande + 2 fotos, logo, local e título; texto de apresentação; faixa creme com 4 números e "Dados ilustrativos"; cards escuros Missão e Visão com foto à direita (ícone em Liquid Glass); ficha cadastral em colunas com ícones; avaliações do Google com `gps-sec-head`, setas e pontos. Claro, escuro e celular (19/12)
- [✔️] Carrossel de avaliações: existe só na aba Sobre da loja (6 demonstrativas, três por vez); a Vitrine não tem avaliações

Os painéis e as prévias abaixo já estão todos em React, como demonstração. O que falta é a parte de Produção.

### PAINEL DO CLIENTE (em React)
- [✅] [`/painel/cliente`](http://localhost:5173/grupo-g/painel/cliente) Visão geral
- [✅] [`/painel/cliente/projetos`](http://localhost:5173/grupo-g/painel/cliente/projetos) Lista de projetos
- [✅] [`/painel/cliente/projetos/novo`](http://localhost:5173/grupo-g/painel/cliente/projetos/novo) Meu Projeto G+ (briefing em 3 etapas)
- [✅] `/painel/cliente/projetos/:id` Detalhe e linha do tempo
- [✅] [`/painel/cliente/solicitacoes`](http://localhost:5173/grupo-g/painel/cliente/solicitacoes) Solicitações e propostas
- [✅] [`/painel/cliente/orcamentos`](http://localhost:5173/grupo-g/painel/cliente/orcamentos) Acompanhamento da seleção enviada
- [✅] [`/painel/cliente/mensagens`](http://localhost:5173/grupo-g/painel/cliente/mensagens) Conversas
- [✅] [`/painel/cliente/favoritos`](http://localhost:5173/grupo-g/painel/cliente/favoritos) Lojas e profissionais salvos
- [✅] [`/painel/cliente/beneficios`](http://localhost:5173/grupo-g/painel/cliente/beneficios) Benefícios
- [✅] [`/painel/cliente/perfil`](http://localhost:5173/grupo-g/painel/cliente/perfil) Dados do cliente
- [✅] [`/painel/cliente/privacidade`](http://localhost:5173/grupo-g/painel/cliente/privacidade) Consentimentos (LGPD)

### PAINEL DO ARQUITETO / PROFISSIONAL (em React)
- [✅] [`/painel/profissional`](http://localhost:5173/grupo-g/painel/profissional) Dashboard
- [✅] [`/painel/profissional/crm?aba=oportunidades`](http://localhost:5173/grupo-g/painel/profissional/crm?aba=oportunidades) (a rota antiga `/oportunidades` redireciona para cá) Aceitar ou recusar pedidos
- [✅] [`/painel/profissional/crm?aba=propostas`](http://localhost:5173/grupo-g/painel/profissional/crm?aba=propostas) (a rota antiga `/propostas` redireciona para cá) Propostas e valores
- [✅] [`/painel/profissional/portfolio`](http://localhost:5173/grupo-g/painel/profissional/portfolio) Editar portfólio
- [✅] [`/painel/profissional/perfil`](http://localhost:5173/grupo-g/painel/profissional/perfil) Dados e especialidades
- [✅] [`/painel/profissional/mensagens`](http://localhost:5173/grupo-g/painel/profissional/mensagens) Conversas com clientes
- [✅] [`/painel/profissional/pontuacao`](http://localhost:5173/grupo-g/painel/profissional/pontuacao) Pontos e comprovantes
- [✅] [`/painel/profissional/jogo`](http://localhost:5173/grupo-g/painel/profissional/jogo) Estrelas e missões
- [✅] [`/painel/profissional/ranking`](http://localhost:5173/grupo-g/painel/profissional/ranking) Top 10 bimestral
- [✅] [`/painel/profissional/beneficios`](http://localhost:5173/grupo-g/painel/profissional/beneficios) Clube de Parceiros por nível
- [✅] [`/painel/profissional/cupom`](http://localhost:5173/grupo-g/painel/profissional/cupom) Voucher de 15 minutos
- [✅] [`/painel/profissional/eventos`](http://localhost:5173/grupo-g/painel/profissional/eventos) RSVP e check-in
- [✅] [`/painel/profissional/comunidade`](http://localhost:5173/grupo-g/painel/profissional/comunidade) G+ Connect
- [✅] [`/painel/profissional/pesquisas`](http://localhost:5173/grupo-g/painel/profissional/pesquisas) NPS
- [✅] [`/painel/profissional/selo`](http://localhost:5173/grupo-g/painel/profissional/selo) Selo digital SVG

### PAINEL DO LOJISTA (em React)
- [✅] [`/painel/lojista`](http://localhost:5173/grupo-g/painel/lojista) Painel comercial
- [✅] [`/painel/lojista/lojas`](http://localhost:5173/grupo-g/painel/lojista/lojas) Trocar de loja (multi-loja)
- [✅] [`/painel/lojista/vitrine`](http://localhost:5173/grupo-g/painel/lojista/vitrine) Editar minissite
- [✅] [`/painel/lojista/catalogo`](http://localhost:5173/grupo-g/painel/lojista/catalogo) Produtos e serviços
- [✅] [`/painel/lojista/leads`](http://localhost:5173/grupo-g/painel/lojista/leads) CRM Kanban
- [✅] [`/painel/lojista/campanhas`](http://localhost:5173/grupo-g/painel/lojista/campanhas) Campanhas
- [✅] [`/painel/lojista/cupons`](http://localhost:5173/grupo-g/painel/lojista/cupons) Cupons e limites
- [✅] [`/painel/lojista/pontuacao`](http://localhost:5173/grupo-g/painel/lojista/pontuacao) Lançar pontos e comprovantes
- [✅] [`/painel/lojista/equipe`](http://localhost:5173/grupo-g/painel/lojista/equipe) Representantes e acessos
- [✅] [`/painel/lojista/gamificacao`](http://localhost:5173/grupo-g/painel/lojista/gamificacao) Participação da loja
- [✅] [`/painel/lojista/indicadores`](http://localhost:5173/grupo-g/painel/lojista/indicadores) Funil e indicadores

### PAINEL DO PARCEIRO (em React)
- [✅] [`/painel/parceiro`](http://localhost:5173/grupo-g/painel/parceiro) Dashboard
- [✅] [`/painel/parceiro/beneficios`](http://localhost:5173/grupo-g/painel/parceiro/beneficios) Vantagens oferecidas
- [✅] [`/painel/parceiro/resgates`](http://localhost:5173/grupo-g/painel/parceiro/resgates) Validar códigos
- [✅] [`/painel/parceiro/relatorios`](http://localhost:5173/grupo-g/painel/parceiro/relatorios) Relatórios de resgates
- [✅] [`/painel/parceiro/perfil`](http://localhost:5173/grupo-g/painel/parceiro/perfil) Dados do estabelecimento

### PAINEL DO COLABORADOR (em React)
- [✅] [`/painel/colaborador`](http://localhost:5173/grupo-g/painel/colaborador) Visão geral
- [✅] [`/painel/colaborador/beneficios`](http://localhost:5173/grupo-g/painel/colaborador/beneficios) Educação, saúde, gastronomia e serviços
- [✅] [`/painel/colaborador/voucher`](http://localhost:5173/grupo-g/painel/colaborador/voucher) Voucher temporário
- [✅] [`/painel/colaborador/perfil`](http://localhost:5173/grupo-g/painel/colaborador/perfil) Vínculo empresarial

### PAINEL ADMIN G+ (em React)
- [✅] [`/painel/admin`](http://localhost:5173/grupo-g/painel/admin) Dashboard
- [✅] [`/painel/admin/usuarios`](http://localhost:5173/grupo-g/painel/admin/usuarios) Usuários e acessos
- [✅] [`/painel/admin/privacidade`](http://localhost:5173/grupo-g/painel/admin/privacidade) Pedidos de titulares (LGPD)
- [✅] [`/painel/admin/empresas`](http://localhost:5173/grupo-g/painel/admin/empresas) As 24 lojas e grupos
- [✅] [`/painel/admin/profissionais`](http://localhost:5173/grupo-g/painel/admin/profissionais) Aprovar perfis
- [✅] [`/painel/admin/banners`](http://localhost:5173/grupo-g/painel/admin/banners) Banners da home
- [✅] [`/painel/admin/conteudo`](http://localhost:5173/grupo-g/painel/admin/conteudo) Conteúdo e moderação
- [✅] [`/painel/admin/campanhas`](http://localhost:5173/grupo-g/painel/admin/campanhas) Campanhas
- [✅] [`/painel/admin/cupons`](http://localhost:5173/grupo-g/painel/admin/cupons) Cupons e benefícios
- [✅] [`/painel/admin/pontuacao`](http://localhost:5173/grupo-g/painel/admin/pontuacao) Comprovantes e estornos
- [✅] [`/painel/admin/jogo`](http://localhost:5173/grupo-g/painel/admin/jogo) Missões, níveis e ranking
- [✅] [`/painel/admin/eventos`](http://localhost:5173/grupo-g/painel/admin/eventos) Eventos e check-in
- [✅] [`/painel/admin/pesquisas`](http://localhost:5173/grupo-g/painel/admin/pesquisas) Pesquisas e NPS
- [✅] [`/painel/admin/parceiros`](http://localhost:5173/grupo-g/painel/admin/parceiros) Parceiros externos
- [✅] [`/painel/admin/colaboradores`](http://localhost:5173/grupo-g/painel/admin/colaboradores) Regras de colaboradores
- [✅] [`/painel/admin/crm`](http://localhost:5173/grupo-g/painel/admin/crm) Segmentação e comunicação
- [✅] [`/painel/admin/relatorios`](http://localhost:5173/grupo-g/painel/admin/relatorios) Indicadores e exportação CSV
- [✅] [`/painel/admin/migracao`](http://localhost:5173/grupo-g/painel/admin/migracao) CRM legado
- [✅] [`/painel/admin/governanca`](http://localhost:5173/grupo-g/painel/admin/governanca) Rateio e premiações
- [✅] [`/painel/admin/roadmap`](http://localhost:5173/grupo-g/painel/admin/roadmap) MVP e 12 sprints
- [✅] [`/painel/admin/monetizacao`](http://localhost:5173/grupo-g/painel/admin/monetizacao) Modelo econômico
- [✅] [`/painel/admin/auditoria`](http://localhost:5173/grupo-g/painel/admin/auditoria) Histórico de ações
- [✅] [`/painel/admin/configuracoes`](http://localhost:5173/grupo-g/painel/admin/configuracoes) Configurações e reset da demo

### PRÉVIAS PÓS-LANÇAMENTO (em React)
- [✅] [`/evolucao/ia-visual`](http://localhost:5173/grupo-g/evolucao/ia-visual)
- [✅] [`/evolucao/impacto`](http://localhost:5173/grupo-g/evolucao/impacto)
- [✅] [`/evolucao/revista`](http://localhost:5173/grupo-g/evolucao/revista)
- [✅] [`/evolucao/partner`](http://localhost:5173/grupo-g/evolucao/partner)
- [✅] [`/evolucao/automacoes`](http://localhost:5173/grupo-g/evolucao/automacoes)
- [✅] [`/evolucao/bi`](http://localhost:5173/grupo-g/evolucao/bi)
- [✅] [`/evolucao/cashback-chat`](http://localhost:5173/grupo-g/evolucao/cashback-chat)
- [✅] [`/evolucao/app`](http://localhost:5173/grupo-g/evolucao/app)

### Técnico
- [✅] Tudo em React, dados no Zustand e motor antigo removido
- [✅] Ações e janelas dos painéis em React
- [✅] React Hook Form: contato, orçamento, perfis e o briefing "Meu Projeto G+" (`ProjectWizard.tsx`, cada etapa valida só os seus campos). Login e cadastro são demonstrativos, com os campos desligados e a escolha de perfil, então não têm validação
- [✅] Zod
- [x] shadcn/ui (completo em 19/12)
- [✅] Mais testes unitários das telas React

### Produção
- [ ] Backend e API
- [ ] Login real e permissões no servidor
- [ ] Banco de dados (sair do `localStorage`)
- [ ] Envio de e-mail e WhatsApp
- [ ] Chat em tempo real
- [ ] Pagamentos e cobrança
- [ ] Logs
- [ ] Backups e recuperação
- [⏳] Domínio próprio
- [⏳] Hospedagem definitiva (VPS; o GitHub Pages foi desligado em 23/12)

---

## 4. AGUARDANDO O CLIENTE ⏳

Detalhes em `docs/PENDENCIAS-PARA-VALIDACAO.md`.
- [⏳] Vídeo real do tour da loja e fotos em boa resolução
- [⏳] Logo vetorial oficial e manual de marca
- [⏳] Lista oficial das 24 lojas e autorização de marca e imagens
- [⏳] Dados de cada loja (endereço, WhatsApp, Instagram, catálogo)
- [⏳] Representantes e níveis de acesso
- [⏳] Jornadas e permissões por perfil
- [⏳] Regras de pontos (conversão de compra em pontos)
- [⏳] Regras das 5 estrelas, missões e ranking
- [⏳] Prêmios e aspectos jurídicos
- [⏳] Rateio: igual ou proporcional
- [⏳] Preços, planos e mensalidade
- [⏳] Regras de parceiros e colaboradores
- [⏳] Acesso ao CRM legado
- [⏳] LGPD e política de privacidade
- [⏳] Cronograma das 12 sprints e ata da reunião de 16/12

## Atualização: páginas completas de serviço, produto e dica (19/12)

- Clicar em um card de serviço, produto ou dica da loja abre um modal grande com rolagem, com conteúdo completo e layout próprio: **serviço** (dossiê escuro, linha do tempo, incluso e não incluso, referências), **produto** (galeria, abas, especificações, materiais, onde usar) e **dica** (artigo de blog com índice, citação e checklist).
- As rotas /produto/:id e /dicas/:id usam os mesmos componentes (src/components/detail/DetailViews.tsx); o texto de exemplo fica em src/content/ (serviceContent, productContent, tipContent). Sem preço.
- Feito em 22/12: texto próprio dos 37 produtos e rota própria do serviço (`/lojas/:loja/servicos/:servico`). Produto novo do lojista continua com o texto por família.
- [✅] Liquid Glass virou padrão da identidade visual (19/12): classe reutilizável `.lg-glass` (`src/liquid-glass.css`), regras de FPS no `DESIGN.md`. Aplicado em: topo do arquiteto, busca do hero dos diretórios, setas do slider da loja e badge de categoria sobre foto (sem blur)
- [✔️] Liquid Glass: modais (botão de fechar), painel lateral e menu da conta feitos em 22/12; falta só o mega menu (ainda não existe), sempre com FPS alto. Header segue opaco por decisão do layout aprovado
- [✅] Topo do perfil do arquiteto: faixa sempre escura (nos dois temas) com a foto do projeto (cadeiras) escurecida ao fundo; o card tem fundo escuro em degradê (esquerda para direita), filtro da foto mais claro à direita, nome menor e efeito Liquid Glass no card

## Layout da loja no perfil do arquiteto (19/12, feito)

Pedido do cliente: no perfil do arquiteto (`src/pages/ProfessionalProfilePage.tsx`), o **rodapé, header, topo e o banner** que já fizemos **ficam fixos** (iguais no claro e no escuro). Só o **conteúdo** muda: trazer o mesmo layout aprovado da loja (**Vitrine, Produtos, Serviços, Cupons, Dicas e Sobre**) e substituir o que está lá hoje, só adaptando o texto (loja → profissional/escritório). O perfil do arquiteto já não tem sidebar (é one page): manter assim, sem trazer a sidebar da loja.

- [x] Componentes da loja aceitam modo "profissional" (sem quebrar a loja; `tsc` passando): `DetailViews.tsx` (props `contact` e `owner`), `StoreCardModal.tsx` (repassa `contact`/`owner`), `StoreServices.tsx` (`getType`, `showSteps`, `label`, `detailKind`), `StoreVitrine.tsx` (textos do tour parametrizados, "Tour pelo escritório")
- [x] Usar `StoreVitrine`, `StoreProducts`/produtos, `StoreServices`, cupons (ticket novo), dicas e a aba Sobre nova dentro de `ProfessionalProfilePage.tsx`, sem sidebar
- [x] Não trazer a sidebar da loja (o perfil já é one page, sem sidebar)
- [x] `tsc`, lint e 106 testes passando
- [x] Conferir no navegador claro/escuro, mobile e as 6 abas (22/12, local na porta 3001: sem erros no console, sem rolagem lateral no celular, fundo creme #F7E7CC no claro e header escuro)
- [x] Atualizar `CHANGELOG.md` e push no main
- [x] Validar no GitHub Pages (CI e Deploy verdes no commit `769c723`, 19/12 às 20:52)

Também já feitos antes desta pausa: cupons antigos substituídos pelo ticket novo (`c0ce946`) e aba Sobre da loja recriada igual à referência (`1cfe735`).

Passagem para outra conta: ver `HANDOFF.md`.

## Conferência de 22/12/2026

- [x] `main` sincronizada com o GitHub (último commit `769c723`), sem trabalho pendente em outras conversas
- [x] Lint, typecheck e 106 testes passando
- [x] Perfil do arquiteto (banner + layout da loja) conferido no navegador
- [x] Servidor local rodando oculto em http://localhost:3001/grupo-g/ (`npm run dev -- --port 3001`)
- [x] Testes de navegador (Playwright) rodados local em 22/12: 30 de 30 passando (`npx playwright test --trace off`, sobe build e preview na 4173)
- [x] Texto próprio dos 37 produtos do catálogo (`src/content/productOverrides.ts`, 22/12); produto novo do lojista continua com o texto por família
- [x] Rota própria do serviço: `/lojas/:loja/servicos/:servico` (22/12, testado no navegador: abrir pelo card, link direto e fechar)
- [x] Liquid Glass no botão de fechar dos cards da loja e no painel lateral do header (cotação, favoritos e conta), claro e escuro (22/12)
- [x] Liquid Glass também no menu flutuante da conta (22/12)
- [ ] Liquid Glass: o header fica **opaco** de propósito (teste aprovado exige `rgb(14, 13, 11)`; foi testado com vidro e desfeito); a home é só vídeo + EM BREVE, sem cards; o mega menu ainda não existe no código (quando for criado, nasce com `.lg-glass`)
- [x] Carrossel de avaliações fica só na aba Sobre (decidido em 22/12: não vai para a Vitrine)
- [x] Botão verde "Pedir orçamento" removido da aba Sobre (loja e perfil do arquiteto, componente único `StoreAbout.tsx`); o CSS `.gps-btn-whatsapp` e `.gsa-reviews-cta` saiu junto. O pedido fica no "Solicitar orçamento" da sidebar
- [x] Aba Sobre com 3 cards: Missão, Visão e Valores (22/12), em grade por largura do bloco: 3 colunas (arquiteto), 2 + Valores em faixa inteira (loja com sidebar) e 1 no celular. Conferido em claro, escuro e celular. Valores com texto ilustrativo, sem preço
- [x] Auditoria com a Impeccable (22/12): `impeccable detect` em 11 telas (perfil do arquiteto e abas, loja, diretórios). 189 achados no início, 78 depois das correções. Restam: kickers acima de título (19, mantidos por decisão do padrão), contraste em tickets de cupom e rótulos (16), gradiente dourado no texto dos tickets (10), textos de 10px ou menos em poucos pontos
- [x] Aba Vitrine do arquiteto: "Especialidades" com maiúscula, no padrão de título de seção (38/42/600, rótulo dourado e linha dourada), tiles com texto de 11px
- [x] Cards de especialidade e de serviço do arquiteto com o mesmo hover dos cards do diretório (borda dourada girando, brilho, zoom no ícone); respeita "reduzir movimento"
- [x] "Conheça mais": tirado o "Ver mais" do alto, mais espaço depois de "Ver todos os projetos", botão "Sobre nós" embaixo do vídeo (leva à aba Sobre; texto trocado em 22/12)
- [x] Texto mínimo de 11px nos chips de arquiteto, tags de loja, nota de filtro e tag do ticket de cupom
- [x] Skills da Impeccable instaladas só neste projeto (22/12, com o 'sim' do usuário), sem hooks: `.claude/skills/impeccable` e `.claude/agents`. Auditoria rodada com o detector em 14 telas, desktop e celular; textos abaixo de 11px zerados no perfil do arquiteto
- [x] Decisões (via coordenador, 22/12): manter os rótulos dourados acima dos títulos e não mexer na aparência aprovada dos tickets de cupom
- [x] 2ª rodada da auditoria (22/12): texto de no mínimo 11px também nas etiquetas de categoria, 'em breve', filtro de nota, convite aos arquitetos, nota do perfil e rótulos do canhoto do ticket. Os 'contraste baixo' dos tickets são falso positivo do detector (fundo em degradê) e o ouro dos rótulos no claro (#A47B1B) ficou como aprovado
- [ ] Contraste do ouro dos rótulos no modo claro (3,2:1; precisaria escurecer para #7F5C0C): muda a cor aprovada, só com ok do usuário- [x] Rota própria do serviço também no perfil do arquiteto: `/profissionais/:nome/produtos/:servico` (22/12, testado: abrir pelo card, link direto, fechar volta para a lista)
- [x] Texto próprio de todos os serviços do catálogo (26 novos em `src/content/serviceOverrides.ts`: 7 da loja e 19 do arquiteto) e das 20 dicas (já tinham texto próprio); teste garante a cobertura
- [x] Animações conferidas com movimento ligado (Playwright com `reducedMotion: no-preference`): glow e zoom nos cards de especialidade e serviço, glow no card do diretório, chegada do topo do perfil (`gpa-arrive`). Obs.: o navegador do painel está com 'reduzir movimento', por isso não mostra as animações
- [x] Foto errada trocada (22/12): `photo-04.webp` era um logo verde escrito 'LEEROY JENKINS' (paródia de marca) usado no card 'Sofá modular linho', na dica 'Como escolher o sofá' e em outros cards; agora é a mesma foto de ambiente do projeto (cópia da `photo-05.webp`). Conferido na loja, no catálogo e nas dicas. Reversível pelo git
- [ ] Trocar as fotos repetidas por fotos reais de cada produto (hoje várias peças compartilham as mesmas imagens ilustrativas; aguarda as fotos do cliente)
- [x] Animações **aprovadas pelo usuário em 22/12** (hover dourado dos cards, zoom do ícone, topo do perfil que sobe do diretório). Não mexer sem pedido
- [x] Cards Missão, Visão e Valores reajustados (22/12): em 3 colunas e no celular a foto vira o topo do cartão (visível, com fade para o preto), ícone de vidro e texto embaixo; a linha dourada do rodapé fica alinhada entre os cartões; com 2 colunas (loja com sidebar) Valores ocupa a faixa inteira
- [ ] **Nada disto foi enviado ao GitHub.** Combinado em 22/12: trabalhar só em localhost; o push só quando o cliente mandar
- [x] Decidido em 22/12 pelo usuário: as faixas "Vamos conversar sobre o seu projeto?" (arquiteto) e "Precisa de ajuda para o seu projeto?" (loja) **ficam**. Não mexer nelas
- [⏳] Os 15 itens do cliente da seção 4 continuam aguardando resposta
- [x] Cards Missão, Visão e Valores minimalistas e centralizados, com fotos do tema (22/12)
- [x] Perfil do arquiteto: redes sociais no Sobre o profissional, Especialidades à esquerda sem vazio, nota demonstrativa removida (22/12)
- [x] Foto do Sofá modular linho trocada para a `photo-13.webp`, que mostra um sofá de verdade (22/12)
- [x] Auditoria Impeccable 2 (22/12): 122 achados no início (14 telas no computador), 42 no fim. Contraste do ouro no modo claro, textos de 11px, aviso de cupom, viúvas, títulos balanceados, cartão dentro de cartão e bordas grossas corrigidos. Sobram só kickers aprovados (20) e os numerais dourados, listras e brilho do ticket/home (22), registrados como exceção
- [x] Impeccable à risca (22/12): rótulos pequenos acima dos títulos removidos em todas as telas, ticket e EM BREVE lisos, sem brilhos, cinza de texto com contraste, fontes mínimas de 11px, sem cartão dentro de cartão. Varredura final: 0 achados em 61 telas no computador e 0 em 25 no celular
- [x] Enviado ao GitHub em 22/12 (commit `0537ccb`): perfil do arquiteto, aba Sobre, tickets, painéis e a Impeccable à risca. CI e Deploy verdes

## Stack backend (22/12/2026, só local, nada enviado ao GitHub)

Plano completo e estado de cada pedaço: [docs/PLANO-STACK.md](docs/PLANO-STACK.md). O site (Vite + GitHub Pages) não mudou; a nova pasta server/ é um app Next.js com API, login, banco PostgreSQL e backup.

- [✅] Fase 1: projeto server/, PostgreSQL local sem Docker (
pm run db:start), Prisma, Compose e Dockerfile (Compose ainda não testado: sem Docker neste PC)
- [✅] Fase 2: seed dos dados de demonstração como coleções e 6 contas de demonstração (uma por perfil)
- [✅] Fase 3: login (Better Auth), chaves de acesso gplus_... por pessoa, limites e erros padronizados
- [✅] Fase 4: permissões por perfil (can() única), testes de isolamento e auditoria
- [✅] Fase 5: API REST com "Ver mais" de 18, envio em lote, OpenAPI 3.1 e /docs
- [✅] Fase 6: backup (JSON ou pg_dump) com manifesto e checksum, restauração com confirmação e cópia de segurança, retenção, API de administração
- [✅] Fases 7 e 8: CLI `gplus` (inclui `users set`), servidor MCP e guia para ChatGPT, Codex e Claude (`docs/IA-E-API.md`, `/llms.txt`)
- [✅] Fase 9: site lendo e gravando no banco (painéis e páginas públicas)
- [✅] Fase 10: testes de navegador por perfil com a API (`npm run test:e2e:api`, 11 testes), revisão de segurança e documentação final (ver `docs/PLANO-STACK.md`)
- [ ] Depois, a pedido: VPS, e-mail, upload de imagens, chat em tempo real, Google/2FA, WhatsApp, pagamentos

## Fase 9: site lendo e gravando no banco (branch fase-9-front, só local)

- [✅] 9.1 Camada `src/api/` (cliente HTTP, `VITE_API_URL`, sessão por cookie) com volta automática para a demonstração se não houver API ou se ela cair
- [✅] 9.2 Entrar e Cadastrar com login real quando a API está ligada (cadastro cria Cliente; sem API continua a escolha de perfil de demonstração)
- [✅] 9.3 `demoStore` hidratado pelo banco (GET /api/v1/sync) e `commit()` enviando só o que mudou em lote (POST /api/v1/sync), com fila guardada no navegador se a API cair
- [✅] 9.4 a 9.6 Os 6 perfis entram, abrem todas as telas dos painéis sem erro e cada painel só abre para o perfil certo (administração abre todos)
- [✅] 9.7 Lojas, arquitetos, catálogo, cupons, eventos e dicas públicos lidos do banco (visitante sem login), "Ver mais" de 18 mantido
- [✅] Resolvido na integração (22/12): cada pessoa grava as próprias notificações no banco; registros criados depois da carga inicial voltam primeiro ao recarregar (`recentFirst` em `src/api/sync.ts`).
- [ ] Pendente: edição de loja e de perfil (`storeOverrides`) ainda é local; `stores` e `professionals` do banco são só leitura no site.

## Fases 7 e 8: CLI gplus, servidor MCP e acesso por IA (22/12/2026, só local, branch fase-78-cli-ia)

Guia: [docs/IA-E-API.md](docs/IA-E-API.md). Código em server/cli/.

- [✅] CLI `gplus`: login (token ou e-mail e senha), logout, whoami, config, collections, list ("Ver mais" de 18), get, create, update, delete, export, import (inclui lote com --upsert), dashboard, keys, users, audit, backup, restore, seed, mcp, actions
- [✅] Servidor MCP por stdio, sem dependência nova: 7 ferramentas (whoami, coleções, listar, ler, criar, alterar, apagar com confirm), cada pessoa na sua chave, auditoria com meio "mcp"
- [✅] Pacote ChatGPT (Actions): `gplus actions` gera openapi.json (genérico ou do servidor), instruções do GPT e passo a passo
- [✅] `server/AGENTS.md`, `server/llms.txt` e docs/IA-E-API.md (ChatGPT, Codex, Claude, scripts, regras de segurança das chaves)
- [✅] Testes: servidor simulado, integração real com os 6 perfis (isolamento, escopos, revogação, auditoria cli e mcp, export e import, backup e restauração) e protocolo MCP
- [ ] Falta (depende de decisão ou da VPS): testar o pacote ChatGPT de verdade (exige endereço público com https), publicar a CLI como pacote npm, editar perfil de uma conta pela CLI (a API ainda não tem PATCH em /admin/users)
- [✅] CRM de ponta a ponta (23/12): pedido do cliente vira lead da loja, projeto do cliente vira oportunidade do arquiteto e a etapa volta; testado no navegador com a API (
pm run test:e2e:api, 12 testes) e no servidor (server/tests/flows.test.ts)
- [ ] CRM da administração (/admin/crm: segmentos, campanhas, importação) ainda é só tela demonstrativa; visitante sem login não consegue enviar pedido de orçamento ao banco

---

## PREPARAR PARA A VPS (23/12/2026)

- [✅] Tudo do PC enviado ao GitHub (main em dia); GitHub Pages desligado e workflow de deploy removido
- [✅] Já existe: server/Dockerfile, server/docker-compose.yml, .env.example (raiz e server), server/README.md (passo a passo), CI do site e do servidor
- [ ] Testar o docker compose up de verdade (nunca rodou por falta de Docker no PC)
- [ ] Container (ou arquivos estáticos) para servir o site Vite
- [ ] Proxy com HTTPS (Caddy ou Nginx): site na raiz e a API em /api ou em subdomínio
- [ ] Tirar o /grupo-g/ fixo (ite.config.ts, src/lib/routes.ts, testes) e trocar o 404.html do Pages por reescrita para index.html no servidor
- [ ] Domínio, DNS, BETTER_AUTH_URL, CORS_ORIGINS e segredos de produção (fora do Git)
- [ ] Definir a entrega (CI publica por SSH, imagem em registry ou pull na VPS) e o backup do banco fora da máquina

### Pacote de publicação na VPS (23/12/2026) — pronto, ainda não subido
- [✅] Base do site configurável: VITE_BASE=/ publica na raiz (padrão continua /grupo-g/ em dev, testes e CI). Build com base / conferido.
- [✅] Pasta deploy/: docker-compose.yml (Postgres, API e site nginx com limite de memória), web.Dockerfile, 
ginx.conf, .env.example, deploy.sh (cria o .env com segredos aleatórios, sobe tudo, espera a API, roda o seed de demonstração com --seed) e README.md. O .env real nunca vai ao Git.
- [✅] Cookie de login só ganha o atributo Secure quando BETTER_AUTH_URL é https (em http puro, ex.: acesso por IP, o navegador descartaria o cookie).
- [ ] **Falta:** a VPS nova (a antiga está com RAM e swap quase cheios; não foi mexida). O compose ainda não foi testado com Docker de verdade (não há Docker neste PC); o primeiro ./deploy.sh na VPS é o teste. Domínio, HTTPS e backup fora da máquina continuam pendentes.
### G+ no ar na VPS (23/12/2026)
- [✅] https://grupog.appide.site (G+ completo: site + API + PostgreSQL, login real, 6 contas de demonstração). Detalhes, containers e como atualizar: `deploy/README.md`. A loja da VPS (Comercial do Norte) não foi alterada.
- [✅] Corrigidos no caminho: `server/Dockerfile` (npm ci sem scripts + openssl) e `deploy.sh` (aceitava `--seed` como se fosse o endereço).
- [ ] Falta: rotina de backup do banco para fora da VPS, trocar a senha SSH e usar chave, definir o domínio definitivo, ajuste fino do limite de login (429) se a apresentação pedir.- [✅] Teste do G+ no ar e na bateria automática (23/12/2026): no ar, site, API, banco (24 lojas), /docs, celular e permissões do cliente funcionaram; local com API e banco de verdade, `npm run test:e2e:api` 12/12, site 39/39, testes do site 181 e do servidor 154/155 (o 1 que falha é só pg_dump 16 contra banco 17 neste container de teste, não do projeto). Teste do CRM do lojista corrigido para o card novo do kanban.
- [ ] Falta testar no ar, com login: lojista (CRM: arrastar card e recarregar), arquiteto, parceiro, colaborador e admin. Quem digita a senha é a pessoa (regra de segurança do testador).
- [✅] 23/12 Cadastro por tipo de conta (API ligada): em /cadastro a pessoa escolhe primeiro Cliente, Arquiteto ou Lojista (atalhos com ícone; ?tipo=lojista já vem marcado) e só então aparece o formulário; usuário simples vira @gplus.local. Arquiteto e lojista caem num passo a passo obrigatório no painel (4 passos, barra de progresso, sem fechar) e o resto do painel fica bloqueado até concluir; ao concluir nasce a loja ou o perfil, ligado à conta, com selo Verificado. Servidor: POST /api/v1/me/account-type (só ARQUITETO ou LOJISTA, nunca outro papel) e POST /api/v1/onboarding; /me devolve onboarding. Falta: trocar o envio de imagem (hoje reduzida no navegador e enviada junto) pelo upload de arquivos da outra conversa
- [✅] 23/12 Tema padrão por seção: lojas sempre claro, arquitetos (e home) sempre escuro; o botão do tema vale só na seção e na visita atual (não persiste). Teste em `src/lib/theme.test.ts` e conferido no navegador.

- [✅] 23/12 Backup: o instantâneo JSON do servidor (`server/src/lib/backup.ts`) agora inclui a tabela `upload` (imagens em base64) e restaura byte a byte; backups antigos sem imagens continuam restaurando sem apagar as imagens atuais; testes novos em `server/tests/backup.test.ts`.
- [✅] 23/12 Backup automático do Postgres na VPS: `deploy/backup-db.sh` (pg_dump custom, confere com pg_restore, mantém 7), `deploy/restore-test.sh` (restaura num banco temporário e compara contagens) e `deploy/install-backup-cron.sh` (cron diário 03:30). Testado local com Postgres 16; **falta ativar na VPS** (`sudo ./install-backup-cron.sh`) e a cópia para fora da VPS.


### Deploy automático na VPS (23/12/2026)
- [✅] `.github/workflows/deploy-vps.yml`: publica a `main` na VPS depois do CI verde (site e servidor), um deploy por vez, com dump do banco antes e checagem de saúde no fim. Chave dedicada (Secret `DEPLOY_SSH_KEY`).
- [ ] Falta: backup copiado para fora da VPS, trocar a senha SSH do usuário `dev`, notificação quando um deploy falhar.

### Parceiro e colaborador: cadastro próprio (23/12/2026)
- [✅] Tipos Parceiro e Colaborador no cadastro, passo a passo obrigatório (4 e 2 passos), cadastro "Em análise" e aprovação pela equipe G+ em `/painel/admin/aprovacoes`. Servidor trava quem espera aprovação; cada um edita só o próprio cadastro; autocadastro nunca vira admin. Migration `20261223200000` com backfill das contas existentes. Perfis de demonstração (`parceiro@`, `colaborador@`) completos e aprovados. Testes: servidor (`partner-employee.test.ts`), site (`PartnerOnboarding.test.tsx`) e navegador com API real (`partner-employee.spec.ts`). Detalhes em CONTEXTO.md.
- [ ] Falta (cliente): regra real de elegibilidade do colaborador por empresa, categorias finais do Clube, e-mail de aviso na aprovação (hoje só notificação no painel).

### Limite de visitantes e marcadores (23/12/2026)
- [✅] Visitante sem login lendo: 300 por minuto por IP (antes 60); escrita anônima segue 60; login segue 3 a cada 10 s. Teste `rate-limit-http.test.ts`.
- [✅] "A confirmar" some da tela pública (ficha, card, Instagram do arquiteto, categoria de filtro). CAU nunca aparece em tela pública.
- [ ] Nota e avaliações dos cards: mantidas como estão por decisão do usuário (23/12).
- [ ] `/llms.txt` na VPS: precisa de uma linha no Caddyfile (ver deploy/README.md); não feito para não mexer no Caddy compartilhado com a loja.
