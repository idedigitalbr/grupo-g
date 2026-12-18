# GRUPO G+ | CHECKLIST DO PROJETO

Atualizado em 18/12/2026. Usar este arquivo para ir marcando o avanço.

- **Site online:** https://idedigitalbr.github.io/grupo-g/
- **Local:** `npm run dev` e abrir http://localhost:5173/grupo-g/
- Os links das rotas abrem o site online. Exemplos usados: loja `breton`, arquiteta `marina-cavalcante`, produto `ST-001`, dica `acabamentos`.

**Legenda:**
- [✅] totalmente concluído (pronto em React)
- [✔] parcialmente concluído (funciona no protótipo, mas ainda no motor legado ou incompleto)
- [⏳] aguardando feedback humano / decisão do cliente
- [ ] não começou

---

## 1. PÁGINAS PÚBLICAS

### Início e institucionais
- [✅] [`/`](https://idedigitalbr.github.io/grupo-g/#/) Home: vídeo de fundo, logo animada, "EM BREVE..."
- [✅] [`/sobre`](https://idedigitalbr.github.io/grupo-g/#/sobre) Apresentação do ecossistema
- [✅] [`/termos`](https://idedigitalbr.github.io/grupo-g/#/termos) Termos de uso
- [✅] [`/privacidade`](https://idedigitalbr.github.io/grupo-g/#/privacidade) Privacidade e dados
- [✅] [`/divulgue-sua-marca`](https://idedigitalbr.github.io/grupo-g/#/divulgue-sua-marca) Página da IDE Digital
- [✅] [`/ajuda`](https://idedigitalbr.github.io/grupo-g/#/ajuda) Central de ajuda (FAQ)
- [✅] [`/contatos`](https://idedigitalbr.github.io/grupo-g/#/contatos) Fale com a equipe
- [✅] [`/entrar`](https://idedigitalbr.github.io/grupo-g/#/entrar) Login demonstrativo
- [✅] [`/cadastro`](https://idedigitalbr.github.io/grupo-g/#/cadastro) Cadastro demonstrativo
- [✅] Página 404

### Lojas
- [✅] [`/lojas`](https://idedigitalbr.github.io/grupo-g/#/lojas) Diretório das 24 lojas, com busca e filtros
- [✅] [`/lojas/:loja`](https://idedigitalbr.github.io/grupo-g/#/lojas/breton) (vitrine) Página da loja fiel ao Stitch
- [✅] [`/lojas/:loja/produtos`](https://idedigitalbr.github.io/grupo-g/#/lojas/breton/produtos) Produtos e serviços da loja
- [✅] [`/lojas/:loja/cupons`](https://idedigitalbr.github.io/grupo-g/#/lojas/breton/cupons) Cupons da loja (cashback fica para depois)
- [✅] [`/lojas/:loja/dicas`](https://idedigitalbr.github.io/grupo-g/#/lojas/breton/dicas) Dicas da loja
- [✅] [`/lojas/:loja/sobre`](https://idedigitalbr.github.io/grupo-g/#/lojas/breton/sobre) História, missão e valores

### Arquitetos / profissionais
- [✅] [`/profissionais`](https://idedigitalbr.github.io/grupo-g/#/profissionais) Diretório com foto, busca e filtros
- [✅] [`/profissionais/:nome`](https://idedigitalbr.github.io/grupo-g/#/profissionais/marina-cavalcante) (vitrine) Perfil público
- [✅] [`/profissionais/:nome/projetos`](https://idedigitalbr.github.io/grupo-g/#/profissionais/marina-cavalcante/projetos) Projetos
- [✅] [`/profissionais/:nome/produtos`](https://idedigitalbr.github.io/grupo-g/#/profissionais/marina-cavalcante/produtos) Serviços oferecidos
- [✅] [`/profissionais/:nome/portfolio`](https://idedigitalbr.github.io/grupo-g/#/profissionais/marina-cavalcante/portfolio) Portfólio em galeria
- [✅] [`/profissionais/:nome/dicas`](https://idedigitalbr.github.io/grupo-g/#/profissionais/marina-cavalcante/dicas) Dicas
- [✅] [`/profissionais/:nome/sobre`](https://idedigitalbr.github.io/grupo-g/#/profissionais/marina-cavalcante/sobre) Sobre o profissional

### Catálogo e seleção
- [✅] [`/catalogo`](https://idedigitalbr.github.io/grupo-g/#/catalogo) Catálogo com filtros e categorias
- [✅] [`/produto/:id`](https://idedigitalbr.github.io/grupo-g/#/produto/ST-001) Galeria, descrição e seleção
- [✅] [`/comparar`](https://idedigitalbr.github.io/grupo-g/#/comparar) Comparar até 4 soluções
- [✅] [`/selecao`](https://idedigitalbr.github.io/grupo-g/#/selecao) Minha seleção, envio às lojas (sem pagamento)
- [✅] [`/carrinho`](https://idedigitalbr.github.io/grupo-g/#/carrinho) e [`/checkout`](https://idedigitalbr.github.io/grupo-g/#/checkout) Atalhos que levam à seleção
- [✔] [`/orcamento`](https://idedigitalbr.github.io/grupo-g/#/orcamento) Briefing do projeto (ainda legado; estouro de 12 px em 768 px corrigido)

### Conteúdo e rede
- [✅] [`/dicas`](https://idedigitalbr.github.io/grupo-g/#/dicas) e [`/dicas/:id`](https://idedigitalbr.github.io/grupo-g/#/dicas/acabamentos) Conteúdo editorial
- [✅] [`/business`](https://idedigitalbr.github.io/grupo-g/#/business) Landing G+ Business
- [✅] [`/campanhas`](https://idedigitalbr.github.io/grupo-g/#/campanhas) Campanhas das lojas
- [✅] [`/beneficios`](https://idedigitalbr.github.io/grupo-g/#/beneficios) Clube de Parceiros
- [✅] [`/eventos`](https://idedigitalbr.github.io/grupo-g/#/eventos) Agenda G+
- [✅] [`/connect`](https://idedigitalbr.github.io/grupo-g/#/connect) G+ Connect
- [✔] [`/validar-cupom`](https://idedigitalbr.github.io/grupo-g/#/validar-cupom) Validação de voucher pelo parceiro (ainda legado)
- [✅] Tema claro/escuro com alternador no cabeçalho

---

## 2. PAINEL DO CLIENTE (ainda legado)
- [✔] [`/cliente`](https://idedigitalbr.github.io/grupo-g/#/cliente) Visão geral
- [✔] [`/cliente/projetos`](https://idedigitalbr.github.io/grupo-g/#/cliente/projetos) Lista de projetos
- [✔] [`/cliente/projetos/novo`](https://idedigitalbr.github.io/grupo-g/#/cliente/projetos/novo) Meu Projeto G+ (briefing em 3 etapas)
- [✔] `/cliente/projetos/:id` Detalhe e linha do tempo
- [✔] [`/cliente/solicitacoes`](https://idedigitalbr.github.io/grupo-g/#/cliente/solicitacoes) Solicitações e propostas
- [✔] [`/cliente/orcamentos`](https://idedigitalbr.github.io/grupo-g/#/cliente/orcamentos) Acompanhamento da seleção enviada
- [✔] [`/cliente/mensagens`](https://idedigitalbr.github.io/grupo-g/#/cliente/mensagens) Conversas
- [✔] [`/cliente/favoritos`](https://idedigitalbr.github.io/grupo-g/#/cliente/favoritos) Lojas e profissionais salvos
- [✔] [`/cliente/beneficios`](https://idedigitalbr.github.io/grupo-g/#/cliente/beneficios) Benefícios
- [✔] [`/cliente/perfil`](https://idedigitalbr.github.io/grupo-g/#/cliente/perfil) Dados do cliente
- [✔] [`/cliente/privacidade`](https://idedigitalbr.github.io/grupo-g/#/cliente/privacidade) Consentimentos (LGPD)

## 3. PAINEL DO ARQUITETO / PROFISSIONAL (ainda legado)
- [✔] [`/profissional`](https://idedigitalbr.github.io/grupo-g/#/profissional) Dashboard
- [✔] [`/profissional/oportunidades`](https://idedigitalbr.github.io/grupo-g/#/profissional/oportunidades) Aceitar ou recusar pedidos
- [✔] [`/profissional/propostas`](https://idedigitalbr.github.io/grupo-g/#/profissional/propostas) Propostas e valores
- [✔] [`/profissional/portfolio`](https://idedigitalbr.github.io/grupo-g/#/profissional/portfolio) Editar portfólio
- [✔] [`/profissional/perfil`](https://idedigitalbr.github.io/grupo-g/#/profissional/perfil) Dados e especialidades
- [✔] [`/profissional/mensagens`](https://idedigitalbr.github.io/grupo-g/#/profissional/mensagens) Conversas com clientes
- [✔] [`/profissional/pontuacao`](https://idedigitalbr.github.io/grupo-g/#/profissional/pontuacao) Pontos e comprovantes
- [✔] [`/profissional/jogo`](https://idedigitalbr.github.io/grupo-g/#/profissional/jogo) Estrelas e missões
- [✔] [`/profissional/ranking`](https://idedigitalbr.github.io/grupo-g/#/profissional/ranking) Top 10 bimestral
- [✔] [`/profissional/beneficios`](https://idedigitalbr.github.io/grupo-g/#/profissional/beneficios) Clube de Parceiros por nível
- [✔] [`/profissional/cupom`](https://idedigitalbr.github.io/grupo-g/#/profissional/cupom) Voucher de 15 minutos
- [✔] [`/profissional/eventos`](https://idedigitalbr.github.io/grupo-g/#/profissional/eventos) RSVP e check-in
- [✔] [`/profissional/comunidade`](https://idedigitalbr.github.io/grupo-g/#/profissional/comunidade) G+ Connect
- [✔] [`/profissional/pesquisas`](https://idedigitalbr.github.io/grupo-g/#/profissional/pesquisas) NPS
- [✔] [`/profissional/selo`](https://idedigitalbr.github.io/grupo-g/#/profissional/selo) Selo digital SVG

## 4. PAINEL DO LOJISTA (ainda legado)
- [✔] [`/lojista`](https://idedigitalbr.github.io/grupo-g/#/lojista) Painel comercial
- [✔] [`/lojista/lojas`](https://idedigitalbr.github.io/grupo-g/#/lojista/lojas) Trocar de loja (multi-loja)
- [✔] [`/lojista/vitrine`](https://idedigitalbr.github.io/grupo-g/#/lojista/vitrine) Editar minissite
- [✔] [`/lojista/catalogo`](https://idedigitalbr.github.io/grupo-g/#/lojista/catalogo) Produtos e serviços
- [✔] [`/lojista/leads`](https://idedigitalbr.github.io/grupo-g/#/lojista/leads) CRM Kanban
- [✔] [`/lojista/campanhas`](https://idedigitalbr.github.io/grupo-g/#/lojista/campanhas) Campanhas
- [✔] [`/lojista/cupons`](https://idedigitalbr.github.io/grupo-g/#/lojista/cupons) Cupons e limites
- [✔] [`/lojista/pontuacao`](https://idedigitalbr.github.io/grupo-g/#/lojista/pontuacao) Lançar pontos e comprovantes
- [✔] [`/lojista/equipe`](https://idedigitalbr.github.io/grupo-g/#/lojista/equipe) Representantes e acessos
- [✔] [`/lojista/gamificacao`](https://idedigitalbr.github.io/grupo-g/#/lojista/gamificacao) Participação da loja
- [✔] [`/lojista/indicadores`](https://idedigitalbr.github.io/grupo-g/#/lojista/indicadores) Funil e indicadores

## 5. PAINEL DO PARCEIRO (ainda legado)
- [✔] [`/parceiro`](https://idedigitalbr.github.io/grupo-g/#/parceiro) Dashboard
- [✔] [`/parceiro/beneficios`](https://idedigitalbr.github.io/grupo-g/#/parceiro/beneficios) Vantagens oferecidas
- [✔] [`/parceiro/resgates`](https://idedigitalbr.github.io/grupo-g/#/parceiro/resgates) Validar códigos
- [✔] [`/parceiro/relatorios`](https://idedigitalbr.github.io/grupo-g/#/parceiro/relatorios) Relatórios de resgates
- [✔] [`/parceiro/perfil`](https://idedigitalbr.github.io/grupo-g/#/parceiro/perfil) Dados do estabelecimento

## 6. PAINEL DO COLABORADOR (ainda legado)
- [✔] [`/colaborador`](https://idedigitalbr.github.io/grupo-g/#/colaborador) Visão geral
- [✔] [`/colaborador/beneficios`](https://idedigitalbr.github.io/grupo-g/#/colaborador/beneficios) Educação, saúde, gastronomia e serviços
- [✔] [`/colaborador/voucher`](https://idedigitalbr.github.io/grupo-g/#/colaborador/voucher) Voucher temporário
- [✔] [`/colaborador/perfil`](https://idedigitalbr.github.io/grupo-g/#/colaborador/perfil) Vínculo empresarial

## 7. PAINEL ADMIN G+ (ainda legado)
- [✔] [`/admin`](https://idedigitalbr.github.io/grupo-g/#/admin) Dashboard
- [✔] [`/admin/usuarios`](https://idedigitalbr.github.io/grupo-g/#/admin/usuarios) Usuários e acessos
- [✔] [`/admin/privacidade`](https://idedigitalbr.github.io/grupo-g/#/admin/privacidade) Pedidos de titulares (LGPD)
- [✔] [`/admin/empresas`](https://idedigitalbr.github.io/grupo-g/#/admin/empresas) As 24 lojas e grupos
- [✔] [`/admin/profissionais`](https://idedigitalbr.github.io/grupo-g/#/admin/profissionais) Aprovar perfis
- [✔] [`/admin/banners`](https://idedigitalbr.github.io/grupo-g/#/admin/banners) Banners da home
- [✔] [`/admin/conteudo`](https://idedigitalbr.github.io/grupo-g/#/admin/conteudo) Conteúdo e moderação
- [✔] [`/admin/campanhas`](https://idedigitalbr.github.io/grupo-g/#/admin/campanhas) Campanhas
- [✔] [`/admin/cupons`](https://idedigitalbr.github.io/grupo-g/#/admin/cupons) Cupons e benefícios
- [✔] [`/admin/pontuacao`](https://idedigitalbr.github.io/grupo-g/#/admin/pontuacao) Comprovantes e estornos
- [✔] [`/admin/jogo`](https://idedigitalbr.github.io/grupo-g/#/admin/jogo) Missões, níveis e ranking
- [✔] [`/admin/eventos`](https://idedigitalbr.github.io/grupo-g/#/admin/eventos) Eventos e check-in
- [✔] [`/admin/pesquisas`](https://idedigitalbr.github.io/grupo-g/#/admin/pesquisas) Pesquisas e NPS
- [✔] [`/admin/parceiros`](https://idedigitalbr.github.io/grupo-g/#/admin/parceiros) Parceiros externos
- [✔] [`/admin/colaboradores`](https://idedigitalbr.github.io/grupo-g/#/admin/colaboradores) Regras de colaboradores
- [✔] [`/admin/crm`](https://idedigitalbr.github.io/grupo-g/#/admin/crm) Segmentação e comunicação
- [✔] [`/admin/relatorios`](https://idedigitalbr.github.io/grupo-g/#/admin/relatorios) Indicadores e exportação CSV
- [✔] [`/admin/migracao`](https://idedigitalbr.github.io/grupo-g/#/admin/migracao) CRM legado
- [✔] [`/admin/governanca`](https://idedigitalbr.github.io/grupo-g/#/admin/governanca) Rateio e premiações
- [✔] [`/admin/roadmap`](https://idedigitalbr.github.io/grupo-g/#/admin/roadmap) MVP e 12 sprints
- [✔] [`/admin/monetizacao`](https://idedigitalbr.github.io/grupo-g/#/admin/monetizacao) Modelo econômico
- [✔] [`/admin/auditoria`](https://idedigitalbr.github.io/grupo-g/#/admin/auditoria) Histórico de ações
- [✔] [`/admin/configuracoes`](https://idedigitalbr.github.io/grupo-g/#/admin/configuracoes) Configurações e reset da demo

## 8. PRÉVIAS PÓS-LANÇAMENTO (ainda legado)
- [✔] [`/evolucao/ia-visual`](https://idedigitalbr.github.io/grupo-g/#/evolucao/ia-visual)
- [✔] [`/evolucao/impacto`](https://idedigitalbr.github.io/grupo-g/#/evolucao/impacto)
- [✔] [`/evolucao/revista`](https://idedigitalbr.github.io/grupo-g/#/evolucao/revista)
- [✔] [`/evolucao/partner`](https://idedigitalbr.github.io/grupo-g/#/evolucao/partner)
- [✔] [`/evolucao/automacoes`](https://idedigitalbr.github.io/grupo-g/#/evolucao/automacoes)
- [✔] [`/evolucao/bi`](https://idedigitalbr.github.io/grupo-g/#/evolucao/bi)
- [✔] [`/evolucao/cashback-chat`](https://idedigitalbr.github.io/grupo-g/#/evolucao/cashback-chat)
- [✔] [`/evolucao/app`](https://idedigitalbr.github.io/grupo-g/#/evolucao/app)

---

## 9. TÉCNICO
- [✅] React 19 + TypeScript + Vite + HashRouter
- [✅] Zustand com persistência versionada
- [✅] Serviços simulados (`src/services/`)
- [✅] Design system Premium Gold
- [✅] Teste de rotas (264 rotas, 29 modais, 24 lojas)
- [✅] E2E Playwright e auditorias de acessibilidade e layout
- [✅] CI e deploy automático no GitHub Pages
- [✅] Tema claro/escuro commitado e publicado
- [✅] E2E "abas de loja e profissional" corrigido (título do portfólio virou heading)
- [✅] Estouro de 12 px no `/orcamento` corrigido e rota de volta na auditoria
- [✔] Migrar os painéis para React e remover a ponte com o legado
- [✔] Rotas declarativas no React Router para cada tela
- [ ] React Hook Form + Zod + shadcn/ui
- [✔] Mais testes unitários dos componentes React (hoje: 67 unitários + 29 E2E)
- [✅] `VALIDACAO-QA.md` e `ASSETS-E-DEPENDENCIAS.md` atualizados para React/Vite (ficam em `docs/`, só local)

## 10. PRODUÇÃO (não começou)
- [ ] Backend e API
- [ ] Login real e permissões no servidor
- [ ] Banco de dados (sair do `localStorage`)
- [ ] Envio de e-mail e WhatsApp
- [ ] Chat em tempo real
- [ ] Pagamentos / cobrança
- [ ] Logs, backups e recuperação
- [⏳] Domínio próprio e hospedagem definitiva

## 11. VALIDAÇÕES COM O CLIENTE
Detalhes em `docs/PENDENCIAS-PARA-VALIDACAO.md`.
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
