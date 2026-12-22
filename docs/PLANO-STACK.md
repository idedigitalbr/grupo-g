# PLANO-STACK: Grupo G+ com banco, API, CLI e acesso por IA

Criado em 22/12/2026. Base: a proposta aprovada "Grupo G+: stack Next.js + PostgreSQL (local primeiro, VPS depois)" (sem Supabase).

**Regras desta execução:** só localhost; o envio ao GitHub foi liberado pelo usuário em 22/12 (push direto na main, com lint, typecheck e testes verdes e CI/Deploy conferidos); comandos ocultos; o site atual (Vite + GitHub Pages) continua funcionando sem mudar; nenhum dado de cliente inventado (o banco nasce dos dados de demonstração que já existem); cada pedaço termina com lint, typecheck e testes verdes e um commit local (ponto de restauração).

Legenda: `[ ]` a fazer · `[x]` feito · `[c]` depende do cliente (não começar).

## Decisões de arquitetura (já tomadas, para não perguntar de novo)

1. **O site Vite não é tocado.** O GitHub Pages continua publicando o mesmo build. O novo app Next.js fica em `server/` (projeto independente, com `package.json` próprio) e vira a API, o login e a documentação. Quando o usuário quiser, o Next passa a hospedar também o site (fase 1 da proposta, "SPA dentro do Next"). Isso é a Fase 12 e não bloqueia nada.
2. **O front funciona nos dois modos.** Sem `VITE_API_URL`, usa os dados de exemplo do navegador (como hoje, é o que o Pages mostra). Com `VITE_API_URL`, entra com login real e lê e grava no banco.
3. **Banco: PostgreSQL.** Neste PC não há Docker nem Postgres, então o desenvolvimento local usa um PostgreSQL real embutido (pacote `embedded-postgres`, sem instalar nada, sem janela). O `docker-compose.yml` fica pronto para quem for subir na VPS (mesmo Postgres 17, mesmo Prisma, mesmas migrações).
4. **Dados: tabelas tipadas onde há regra fixa (usuários, papéis, chaves de acesso, auditoria, backups) e "coleções" JSON versionadas para o resto** (projetos, propostas, leads, cupons, produtos, campanhas, eventos etc.). Os dados de exemplo de hoje não têm esquema fixo e as regras de negócio (pontos, ranking, planos) ainda aguardam o cliente. Cada coleção tem permissão própria e pode virar tabela tipada depois, sem mudar a API.
5. **Login: Better Auth** (e-mail e senha, sessão por cookie). **Chaves de acesso (tokens) são próprias**: prefixo `gplus_`, guardadas só como hash, ligadas a um usuário, herdam o papel dele, com escopos opcionais, validade e revogação.
6. **Uma única função de autorização** (`can(ator, ação, coleção, registro)`) usada por API, CLI e MCP. Cliente só vê o que é seu, lojista só a sua loja, parceiro e colaborador só o que lhes cabe, administração tudo (com auditoria).
7. **Tudo exposto por API REST (OpenAPI 3.1) + CLI `gplus` + servidor MCP**, para ChatGPT (Actions/OpenAPI), Codex, Claude e qualquer script operarem a plataforma, cada um no seu perfil e com a sua chave.
8. **Backup e restauração fazem parte do núcleo**: `pg_dump` quando existir, instantâneo lógico em JSON compactado quando não existir; sempre com manifesto e checksum; restauração testada por teste automático.

## Fase 0: decisões e plano

- [x] 0.1 Ler CONTEXTO, CHECKLIST, DESIGN, ARCHITECTURE e a proposta aprovada. (10 min)
- [x] 0.2 Escrever este plano. (15 min)

## Fase 1: projeto `server/` e banco local (5 pedaços)

- [x] 1.1 Criar `server/` com Next.js (App Router), TypeScript estrito, ESLint, Vitest, scripts ocultos; ajustar `.gitignore` e liberar este plano no Git. (20 min)
- [x] 1.2 PostgreSQL local sem Docker: scripts `db:start`, `db:stop`, `db:status` (pasta de dados em `server/.data/`, fora do Git). (20 min)
- [x] 1.3 `docker-compose.yml` (db, mailpit, web), `.env.example`, `README` "do zero ao site" e `Dockerfile` do app. (25 min)
- [x] 1.4 Prisma instalado e ligado ao banco local; esquema inicial (usuário, sessão, conta, verificação, chave de acesso, registro, auditoria, backup); primeira migração. (25 min)
- [x] 1.5 Teste de fumaça: banco sobe, migra e responde; `/api/saude` retorna ok. (15 min)

## Fase 2: dados reais no banco (seed)

- [x] 2.1 Seed dos dados de demonstração existentes (`initialState.json`, `stores.json`, `professionals.json`) como coleções, sem inventar nada. (25 min)
- [x] 2.2 Contas de demonstração, uma por perfil (cliente, arquiteto, lojista, parceiro, colaborador, administração), com senha de teste só local, e vínculo conta-loja (lojista) e conta-profissional (arquiteto). (20 min)
- [x] 2.3 Comando único `npm run setup` (sobe banco, migra, semeia) e `npm run db:reset`. (15 min)

## Fase 3: login e chaves de acesso

- [x] 3.1 Better Auth: cadastro, entrada, saída e sessão com e-mail e senha, papel no usuário. (30 min)
- [x] 3.2 Resolvedor de ator único: aceita cookie de sessão **ou** `Authorization: Bearer gplus_...`. (20 min)
- [x] 3.3 Chaves de acesso: criar (mostra o valor uma vez), listar, revogar, validade e escopos; uso grava "último uso". (30 min)
- [x] 3.4 Limite de tentativas e de requisições por chave/IP; erros padronizados em JSON. (20 min)

## Fase 4: permissões e auditoria

- [x] 4.1 Matriz papel × coleção × ação (ler, criar, editar, apagar) e escopo (próprio, da loja, público, tudo); função `can()`. (30 min)
- [x] 4.2 Testes de isolamento: cliente não lê dado de outro cliente, lojista não lê outra loja, arquiteto não edita loja, chave de um perfil não faz o que o perfil não pode. (25 min)
- [x] 4.3 Auditoria automática de toda escrita (quem, o quê, por qual meio: site, API, CLI, IA). (20 min)

## Fase 5: API REST

- [x] 5.1 CRUD genérico por coleção em `/api/v1/{coleção}` com validação (Zod), busca, filtros, ordenação e paginação "Ver mais" (18 por vez). (30 min)
- [x] 5.2 Rotas de domínio: `/me`, `/stores/{slug}`, `/professionals/{slug}`, resumo do painel por perfil, marcar notificação como lida, envio em lote para sincronizar o front. (30 min)
- [x] 5.3 Especificação OpenAPI 3.1 gerada do mesmo código, em `/api/v1/openapi.json`, com página de documentação em `/docs`. (30 min)
- [x] 5.4 CORS para o front local (Vite) e testes de contrato (a resposta bate com a especificação). (20 min)

## Fase 6: backup e restauração

- [x] 6.1 `backup`: usa `pg_dump` quando existe, senão instantâneo lógico JSON compactado; manifesto com versão do esquema, contagens e checksum; pasta `server/backups/` fora do Git. (30 min)
- [x] 6.2 `restore`: valida o manifesto, faz cópia de segurança antes, restaura em transação e confere as contagens. Teste automático "backup, apagar, restaurar, comparar". (30 min)
- [x] 6.3 Rotina diária oculta (Agendador de Tarefas do Windows e `cron` na VPS) com retenção (7 diários, 4 semanais); API de administração `/api/v1/admin/backups` (listar, criar, restaurar). (25 min)

## Fase 7: CLI `gplus`

- [x] 7.1 CLI base: `login --token`, `whoami`, `config`; saída legível e `--json`. (25 min)
- [x] 7.2 Comandos de dados: `list`, `get`, `create`, `update`, `delete`, `export`, `import` por coleção. (30 min)
- [x] 7.3 Comandos de administração: `keys` (criar, listar, revogar), `users`, `backup`, `restore`, `seed`, `audit`. (25 min)
- [x] 7.4 Testes da CLI contra a API local. (20 min)

## Fase 8: IA (ChatGPT, Codex, Claude e outros)

- [x] 8.1 Servidor MCP (`gplus mcp`): ferramentas por coleção (listar, ler, criar, editar, apagar), sempre com a chave e o perfil de quem conectou. (30 min)
- [x] 8.2 Pacote para ChatGPT (Actions: OpenAPI + esquema de autenticação por chave) e para agentes de código (`AGENTS.md` e `llms.txt` do servidor). (20 min)
- [x] 8.3 `docs/IA-E-API.md`: guia passo a passo para ligar ChatGPT, Codex, Claude e scripts, com exemplos por perfil e regras de segurança (uma chave por pessoa e por ferramenta, escopo mínimo, revogar sempre que sair). (25 min)
- [x] 8.4 Teste de ponta a ponta: chave de cada um dos 6 perfis opera dentro do seu limite via API, CLI e MCP. (25 min)

## Fase 9: front lê e grava no banco (site continua funcionando sem API)

- [x] 9.1 Camada `src/api/` (cliente HTTP tipado, `VITE_API_URL`, sessão) com fallback para o modo demonstração. (25 min)
- [x] 9.2 Tela de entrar e cadastrar com login real quando a API está ligada (visual igual, sem mudar o que está aprovado). (30 min)
- [x] 9.3 `demoStore` hidratado pelo banco e `commit()` gravando as mudanças por coleção (envio em lote, com fila se a API cair). Todos os painéis passam a operar no banco sem reescrever as telas. (30 min)
- [x] 9.4 Painéis do cliente e do arquiteto conferidos no navegador, lendo e gravando no banco. (30 min)
- [x] 9.5 Painéis do lojista e do parceiro conferidos. (30 min)
- [x] 9.6 Painéis do colaborador e da administração (usuários, auditoria, backups) conferidos. (30 min)
- [x] 9.7 Páginas públicas (lojas, arquitetos, catálogo, cupons, eventos, dicas) lendo do banco com "Ver mais" de 18. (30 min)

## Fase 10: fechamento da primeira entrega

- [x] 10.1 Testes de navegador por perfil com a API e o banco de verdade (`npm run test:e2e:api`, 11 testes: os 6 perfis entram, abrem o próprio painel e são devolvidos ao tentar o de outro; visitante barrado; senha errada; lojista grava contato com a loja certa e o cliente não o vê; cliente e arquiteto isolados; administração lê auditoria). O modo demonstração (GitHub Pages) segue verde nos 30 testes de `npm run test:e2e`. (30 min)
- [x] 10.2 Revisão de segurança (segredos, CORS, limites, SQL, permissões) e correções. (30 min)
- [x] 10.3 README e `docs/` atualizados; `CHECKLIST.md` e `CONTEXTO.md` atualizados. (20 min)

## Fase 11: extras (depois, a pedido; subir na VPS foi cancelado pelo usuário em 22/12)

- [ ] 11.2 Worker com fila (pg-boss), e-mails com Mailpit no PC e SMTP na VPS. (30 min)
- [ ] 11.3 Upload de imagens (pasta e S3) com `sharp`. (30 min)
- [ ] 11.4 Chat em tempo real (SSE + Postgres). (30 min)
- [x] 11.5 CI para o `server/` no GitHub Actions (`.github/workflows/server-ci.yml`). (20 min)
- [ ] 11.6 Login com Google, 2FA da administração, recuperar senha. (30 min)

## Fase 12: Next hospedando o site (opcional, só quando o usuário decidir)

- [ ] 12.1 Rodar o site atual dentro do Next (modo SPA) e trocar rotas tela por tela. Decisão sobre o GitHub Pages fica com o usuário.

## Aguardando o cliente (não começar)

- [c] Vídeo e fotos reais, logos, as 24 lojas oficiais, regras de pontos e ranking, preços e planos, LGPD, acesso ao CRM antigo.
- [c] Pagamentos (Asaas), WhatsApp oficial, moderação e retenção do chat.

## Tamanho

Fases 1 a 10: 40 pedaços de até 30 minutos (cerca de 18 horas se fosse ritmo humano); em ritmo de IA a estimativa é de 5 a 7 horas de execução contínua. A Fase 11 vem depois e a 12 só com decisão do usuário.

## Revisão de segurança (10.2, 22/12/2026)

Feito e testado:
- Permissões numa função só (can/eadFilter), com testes de isolamento entre clientes, entre lojas e entre perfis; registro alheio responde 404 (não revela que existe).
- Chaves gplus_...: só o hash é guardado, valor mostrado uma vez, revogação, validade, escopos, e uma chave não cria outra chave. Conta suspensa perde sessões e chaves.
- Sessão por cookie: proteção contra CSRF (origem não autorizada recebe 403 em qualquer escrita) e CORS só para as origens de CORS_ORIGINS.
- Limite de requisições por chave ou IP; cabeçalhos de segurança (nosniff, DENY, Referrer-Policy, Permissions-Policy); erros padronizados sem detalhe interno.
- Em produção o servidor se recusa a subir com BETTER_AUTH_SECRET curta ou igual à de exemplo, e o seed de demonstração é bloqueado (só com SEED_DEMO=1).
- Backup: restaurar exige a frase de confirmação com o id, cópia de segurança antes, transação única; a API só aceita o id (nunca caminho de arquivo); pasta fora do Git.
- Texto de busca usa SQL parametrizado; filtros só aceitam nomes de campo simples.

Riscos conhecidos e aceitos por enquanto:
- 
pm audit aponta 3 avisos altos em effect (ReDoS), usado só pela ferramenta de linha de comando do Prisma (migrações), sem entrada de usuário. O mysql2 que vem junto do Better Auth foi fixado na versão corrigida (3.27.0) por overrides. Reavaliar ao atualizar o Prisma.
- O limite de requisições fica em memória (uma réplica) e confia no cabeçalho X-Forwarded-For: na VPS o servidor deve ficar atrás do Caddy e nunca exposto direto.
- Cadastro público cria só CLIENTE; qualquer pessoa pode criar conta (sem confirmação de e-mail ainda: fase 11.2/11.6). Recuperar senha, 2FA da administração e login com Google também ficam para a fase 11.
- Conversas e mensagens têm um dono só (chat de verdade na fase 11.4).
- Compose e Dockerfile nunca foram executados (sem Docker neste PC).
