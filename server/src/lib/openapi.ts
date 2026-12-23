import { COLLECTIONS, COLLECTION_NAMES, type Rule } from '@/lib/collections';
import { PAGE_SIZE, MAX_PAGE_SIZE } from '@/lib/records';

/* Especificação OpenAPI 3.1 da API do Grupo G+, montada do mesmo registro de coleções que as rotas usam. */

const ROLES = ['CLIENTE', 'ARQUITETO', 'LOJISTA', 'PARCEIRO', 'COLABORADOR', 'ADMIN'] as const;

function rulesToText(rules: Rule[] | 'public'): Record<string, string> {
  if (rules === 'public') return Object.fromEntries(ROLES.map((r) => [r, 'qualquer']));
  const out: Record<string, string> = { ADMIN: 'qualquer' };
  for (const rule of rules) for (const r of rule.roles) out[r] = rule.scope === 'any' ? 'qualquer' : rule.scope === 'own' ? 'só os próprios' : rule.scope === 'store' ? 'só da própria loja' : 'próprios ou da loja';
  return out;
}

/** Matriz legível: coleção → ação → perfil → alcance. Usada na página /docs e no x-collections da especificação. */
export function permissionMatrix() {
  return COLLECTION_NAMES.map((name) => {
    const def = COLLECTIONS[name];
    return {
      name,
      label: def.label,
      public: def.read === 'public',
      read: rulesToText(def.read),
      create: rulesToText(def.create),
      update: rulesToText(def.update),
      delete: rulesToText(def.delete),
    };
  });
}

const errorResponses = {
  '401': { description: 'Sem login ou chave inválida', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
  '403': { description: 'O perfil não pode fazer isto', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
  '404': { description: 'Não encontrado (ou sem permissão para saber que existe)', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
  '429': { description: 'Muitas requisições', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
};

const ok = (schema: unknown, description = 'Sucesso') => ({ description, content: { 'application/json': { schema } } });
const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` });
const collectionParam = { name: 'collection', in: 'path', required: true, description: 'Nome da coleção (veja /collections).', schema: { type: 'string', enum: COLLECTION_NAMES } };
const idParam = { name: 'id', in: 'path', required: true, description: 'Identificador do registro (ex.: PRJ-0248 ou o slug da loja).', schema: { type: 'string' } };
const bodyRecord = { required: true, content: { 'application/json': { schema: ref('RecordInput') } } };

export function buildOpenApi(baseUrl = process.env.BETTER_AUTH_URL ?? 'http://localhost:3100') {
  return {
    openapi: '3.1.0',
    info: {
      title: 'API do Grupo G+',
      version: '1.0.0',
      description:
        'Operar a plataforma Grupo G+ por API, CLI ou ferramentas de IA. Cada pessoa usa a própria chave (`Authorization: Bearer gplus_...`) e só enxerga e altera o que o seu perfil permite (cliente, arquiteto, lojista, parceiro, colaborador ou administração). ' +
        'Listas devolvem 18 registros por vez; use `nextCursor` no parâmetro `after` para "Ver mais". A matriz completa de permissões está em `x-collections`.',
    },
    servers: [{ url: baseUrl }],
    security: [{ bearerAuth: [] }],
    tags: [{ name: 'Conta' }, { name: 'Dados' }, { name: 'Chaves' }, { name: 'Site' }, { name: 'Administração' }],
    paths: {
      '/api/v1/me': {
        get: { tags: ['Conta'], operationId: 'whoAmI', summary: 'Quem sou eu e o que meu perfil pode fazer', responses: { '200': ok(ref('Me')), '401': errorResponses['401'] } },
      },
      '/api/v1/me/account-type': {
        post: {
          tags: ['Conta'], operationId: 'chooseAccountType', summary: 'Escolher ser ARQUITETO ou LOJISTA logo depois do cadastro (só quem ainda é cliente e não tem loja nem perfil)',
          requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['type'], properties: { type: { type: 'string', enum: ['ARQUITETO', 'LOJISTA'] } } } } } },
          responses: { '200': ok({ type: 'object', properties: { role: { type: 'string' }, onboarding: { type: 'object' } } }), '401': errorResponses['401'], '403': errorResponses['403'] },
        },
      },
      '/api/v1/onboarding': {
        post: {
          tags: ['Conta'], operationId: 'completeOnboarding', summary: 'Cadastro obrigatório do primeiro acesso: cria a loja (lojista) ou o perfil (arquiteto) da própria conta',
          requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', additionalProperties: true } } } },
          responses: { '201': ok({ type: 'object', properties: { type: { type: 'string' }, slug: { type: 'string' }, onboarding: { type: 'object' } } }), '400': errorResponses['403'], '401': errorResponses['401'], '403': errorResponses['403'], '409': errorResponses['403'] },
        },
      },
      '/api/v1/collections': {
        get: { tags: ['Dados'], operationId: 'listCollections', summary: 'Coleções que posso ler, com permissões de escrita', security: [{ bearerAuth: [] }, {}], responses: { '200': ok({ type: 'object', properties: { items: { type: 'array', items: { type: 'object' } } } }) } },
      },
      '/api/v1/{collection}': {
        parameters: [collectionParam],
        get: {
          tags: ['Dados'], operationId: 'listRecords', summary: 'Listar registros (18 por vez)', security: [{ bearerAuth: [] }, {}],
          parameters: [
            { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: MAX_PAGE_SIZE, default: PAGE_SIZE } },
            { name: 'after', in: 'query', description: '`nextCursor` da página anterior ("Ver mais").', schema: { type: 'integer' } },
            { name: 'q', in: 'query', description: 'Busca de texto em qualquer campo.', schema: { type: 'string' } },
            { name: 'campo', in: 'query', description: 'Qualquer outro parâmetro filtra por igualdade num campo do registro (ex.: `?store=breton`).', schema: { type: 'string' } },
          ],
          responses: { '200': ok(ref('RecordList')), '401': errorResponses['401'], '403': errorResponses['403'], '404': errorResponses['404'] },
        },
        post: {
          tags: ['Dados'], operationId: 'createRecord', summary: 'Criar registro', requestBody: bodyRecord,
          responses: { '201': ok(ref('Record'), 'Criado'), '400': errorResponses['403'], '401': errorResponses['401'], '403': errorResponses['403'], '409': { description: 'Já existe um registro com este id' } },
        },
      },
      '/api/v1/{collection}/{id}': {
        parameters: [collectionParam, idParam],
        get: { tags: ['Dados'], operationId: 'getRecord', summary: 'Ler um registro', security: [{ bearerAuth: [] }, {}], responses: { '200': ok(ref('Record')), ...errorResponses } },
        patch: { tags: ['Dados'], operationId: 'updateRecord', summary: 'Alterar só os campos enviados', requestBody: bodyRecord, responses: { '200': ok(ref('Record')), ...errorResponses } },
        put: { tags: ['Dados'], operationId: 'replaceRecord', summary: 'Substituir o registro inteiro', requestBody: bodyRecord, responses: { '200': ok(ref('Record')), ...errorResponses } },
        delete: { tags: ['Dados'], operationId: 'deleteRecord', summary: 'Apagar registro', responses: { '200': ok({ type: 'object', properties: { deleted: { type: 'boolean' }, id: { type: 'string' } } }), ...errorResponses } },
      },
      '/api/v1/{collection}/{id}/{action}': {
        parameters: [
          { name: 'collection', in: 'path', required: true, schema: { type: 'string', enum: ['stores', 'professionals', 'notifications'] }, description: '`stores` + `catalog`, `professionals` + `portfolio` ou `notifications` + `read`.' },
          idParam,
          { name: 'action', in: 'path', required: true, schema: { type: 'string', enum: ['catalog', 'portfolio', 'read'] } },
        ],
        get: { tags: ['Dados'], operationId: 'domainRead', summary: 'Vitrine da loja (catalog) ou portfólio do profissional (portfolio)', security: [{ bearerAuth: [] }, {}], parameters: [{ name: 'limit', in: 'query', schema: { type: 'integer' } }, { name: 'after', in: 'query', schema: { type: 'integer' } }], responses: { '200': ok({ type: 'object', additionalProperties: true }), '404': errorResponses['404'] } },
        post: { tags: ['Dados'], operationId: 'markNotificationRead', summary: 'Marcar notificação própria como lida (`notifications/{id}/read`)', responses: { '200': ok(ref('Record')), ...errorResponses } },
      },
      '/api/v1/admin/audit': {
        get: {
          tags: ['Administração'], operationId: 'adminAudit', summary: 'Trilha de auditoria (só administração)',
          parameters: [
            { name: 'limit', in: 'query', schema: { type: 'integer' } },
            { name: 'after', in: 'query', description: '`nextCursor` da página anterior.', schema: { type: 'string' } },
            { name: 'action', in: 'query', schema: { type: 'string' } },
            { name: 'via', in: 'query', schema: { type: 'string', enum: ['site', 'api', 'cli', 'mcp', 'sistema'] } },
            { name: 'collection', in: 'query', schema: { type: 'string' } },
            { name: 'actorId', in: 'query', schema: { type: 'string' } },
          ],
          responses: { '200': ok({ type: 'object', properties: { items: { type: 'array', items: { type: 'object' } }, total: { type: 'integer' }, nextCursor: { type: ['string', 'null'] }, pageSize: { type: 'integer' } } }), '401': errorResponses['401'], '403': errorResponses['403'] },
        },
      },
      '/api/v1/admin/users': {
        get: {
          tags: ['Administração'], operationId: 'adminUsers', summary: 'Contas cadastradas, sem senha (só administração)',
          parameters: [
            { name: 'limit', in: 'query', schema: { type: 'integer' } },
            { name: 'after', in: 'query', schema: { type: 'string' } },
            { name: 'role', in: 'query', schema: { type: 'string', enum: [...ROLES] } },
            { name: 'status', in: 'query', schema: { type: 'string' } },
            { name: 'q', in: 'query', description: 'Busca por nome ou e-mail', schema: { type: 'string' } },
          ],
          responses: { '200': ok({ type: 'object', properties: { items: { type: 'array', items: { type: 'object' } }, total: { type: 'integer' }, nextCursor: { type: ['string', 'null'] }, pageSize: { type: 'integer' } } }), '401': errorResponses['401'], '403': errorResponses['403'] },
        },
      },
      '/api/v1/admin/impersonate': {
        post: {
          tags: ['Administração'], operationId: 'adminImpersonate', summary: 'Administração entra no painel de outra pessoa (só pela sessão do site; auditado; nunca outra administração)',
          requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['userId'], additionalProperties: false, properties: { userId: { type: 'string' } } } } } },
          responses: { '200': ok({ type: 'object' }, 'Cookie gplus_imp definido'), '400': errorResponses['403'], '401': errorResponses['401'], '403': errorResponses['403'], '404': errorResponses['404'] },
        },
      },
      '/api/v1/admin/impersonate/stop': {
        post: {
          tags: ['Administração'], operationId: 'adminImpersonateStop', summary: 'Voltar para a própria conta da administração (auditado)',
          responses: { '200': ok({ type: 'object' }), '400': errorResponses['403'], '401': errorResponses['401'] },
        },
      },
      '/api/v1/admin/users/{id}': {
        patch: {
          tags: ['Administração'], operationId: 'adminUpdateUser', summary: 'Mudar papel, status ou vínculos de uma conta (só administração; auditado)',
          parameters: [idParam],
          requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', additionalProperties: false, properties: { role: { type: 'string', enum: [...ROLES] }, status: { type: 'string', enum: ['ativo', 'pendente', 'suspenso'] }, storeSlug: { type: ['string', 'null'] }, professionalSlug: { type: ['string', 'null'] } } } } } },
          responses: { '200': ok({ type: 'object' }), '400': errorResponses['403'], '401': errorResponses['401'], '403': errorResponses['403'], '404': errorResponses['404'] },
        },
      },
      '/api/v1/dashboard': {
        get: { tags: ['Conta'], operationId: 'dashboard', summary: 'Resumo do painel do meu perfil', responses: { '200': ok({ type: 'object', properties: { role: { type: 'string' }, counts: { type: 'object', additionalProperties: { type: 'integer' } }, unreadNotifications: { type: 'integer' } } }), '401': errorResponses['401'] } },
      },
      '/api/v1/files': {
        post: { tags: ['Site'], operationId: 'uploadImage', summary: 'Enviar uma imagem (PNG, JPG ou WebP, até 1,5 MB) no corpo; devolve o endereço público', requestBody: { required: true, content: { 'image/png': { schema: { type: 'string', format: 'binary' } }, 'image/jpeg': { schema: { type: 'string', format: 'binary' } }, 'image/webp': { schema: { type: 'string', format: 'binary' } } } }, responses: { '201': ok({ type: 'object', properties: { id: { type: 'string' }, url: { type: 'string' }, mime: { type: 'string' }, size: { type: 'integer' } } }, 'Enviada'), '400': errorResponses['403'], '401': errorResponses['401'], '413': errorResponses['403'], '415': errorResponses['403'], '429': errorResponses['403'] } },
      },
      '/api/v1/files/{id}': {
        get: { tags: ['Site'], operationId: 'getImage', summary: 'Baixar uma imagem enviada (público, cache longo)', security: [{}], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'A imagem', content: { 'image/*': { schema: { type: 'string', format: 'binary' } } } }, '404': errorResponses['403'] } },
      },
      '/api/v1/sync': {
        get: { tags: ['Site'], operationId: 'snapshot', summary: 'Tudo o que posso ver, por coleção (hidratação do site)', security: [{ bearerAuth: [] }, {}], responses: { '200': ok({ type: 'object', properties: { collections: { type: 'object', additionalProperties: { type: 'array', items: ref('Record') } } } }) } },
        post: { tags: ['Site'], operationId: 'syncBatch', summary: 'Enviar várias alterações de uma vez (até 500)', requestBody: { required: true, content: { 'application/json': { schema: ref('SyncRequest') } } }, responses: { '200': ok(ref('SyncResponse')), '400': errorResponses['403'], '401': errorResponses['401'] } },
      },
      '/api/v1/keys': {
        get: { tags: ['Chaves'], operationId: 'listKeys', summary: 'Minhas chaves de acesso (sem o valor)', responses: { '200': ok({ type: 'object', properties: { items: { type: 'array', items: ref('KeyInfo') } } }), '401': errorResponses['401'] } },
        post: { tags: ['Chaves'], operationId: 'createKey', summary: 'Criar chave (só pela sessão do site; o valor aparece uma vez)', requestBody: { required: true, content: { 'application/json': { schema: ref('KeyCreate') } } }, responses: { '201': ok(ref('KeyCreated'), 'Criada'), '401': errorResponses['401'], '403': errorResponses['403'] } },
      },
      '/api/v1/keys/{id}': {
        delete: { tags: ['Chaves'], operationId: 'revokeKey', summary: 'Revogar chave', parameters: [idParam], responses: { '200': ok({ type: 'object' }), '404': errorResponses['404'] } },
      },
      '/api/v1/admin/backups': {
        get: { tags: ['Administração'], operationId: 'listBackups', summary: 'Listar backups (só administração)', responses: { '200': ok({ type: 'object', properties: { items: { type: 'array', items: { type: 'object' } }, pgDump: { type: 'boolean' } } }), '401': errorResponses['401'], '403': errorResponses['403'] } },
        post: { tags: ['Administração'], operationId: 'createBackup', summary: 'Criar backup agora, com manifesto e checksum (só administração)', requestBody: { content: { 'application/json': { schema: { type: 'object', properties: { note: { type: 'string' }, kind: { type: 'string', enum: ['json', 'pg_dump', 'auto'] } } } } } }, responses: { '201': ok({ type: 'object' }, 'Criado'), '401': errorResponses['401'], '403': errorResponses['403'] } },
      },
      '/api/v1/admin/backups/{id}': {
        get: { tags: ['Administração'], operationId: 'getBackup', summary: 'Detalhes e conferência de integridade de um backup', parameters: [idParam], responses: { '200': ok({ type: 'object' }), '403': errorResponses['403'], '404': errorResponses['404'] } },
      },
      '/api/v1/admin/backups/{id}/restore': {
        post: { tags: ['Administração'], operationId: 'restoreBackup', summary: 'Restaurar um backup (exige confirm = "RESTAURAR <id>"; dryRun só simula)', parameters: [idParam], requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', properties: { confirm: { type: 'string' }, dryRun: { type: 'boolean' } } } } } }, responses: { '200': ok({ type: 'object' }), '400': errorResponses['403'], '403': errorResponses['403'], '404': errorResponses['404'], '409': errorResponses['403'] } },
      },
      '/api/saude': { get: { tags: ['Site'], operationId: 'health', summary: 'Saúde do servidor e do banco', security: [], responses: { '200': ok({ type: 'object' }), '503': { description: 'Banco fora do ar' } } } },
    },
    components: {
      securitySchemes: {
        bearerAuth: { type: 'http', scheme: 'bearer', description: 'Chave de acesso `gplus_...` criada em /api/v1/keys (ou pela CLI).' },
        cookieAuth: { type: 'apiKey', in: 'cookie', name: 'better-auth.session_token', description: 'Sessão do site (login por e-mail e senha em /api/auth).' },
      },
      schemas: {
        Error: { type: 'object', properties: { error: { type: 'object', properties: { code: { type: 'string' }, message: { type: 'string' }, details: {} }, required: ['code', 'message'] } } },
        Record: {
          type: 'object', additionalProperties: true, required: ['id', '_meta'],
          properties: {
            id: { type: 'string' },
            _meta: { type: 'object', properties: { ownerId: { type: ['string', 'null'] }, storeSlug: { type: ['string', 'null'] }, createdAt: { type: 'string', format: 'date-time' }, updatedAt: { type: 'string', format: 'date-time' } } },
          },
        },
        RecordInput: { type: 'object', additionalProperties: true, description: 'Campos livres do registro. `id` é opcional na criação. A administração pode enviar `_meta: { ownerId, storeSlug }`.', properties: { id: { type: 'string' } } },
        RecordList: { type: 'object', required: ['items', 'total', 'nextCursor', 'pageSize'], properties: { items: { type: 'array', items: ref('Record') }, total: { type: 'integer' }, nextCursor: { type: ['integer', 'null'] }, pageSize: { type: 'integer' } } },
        Me: { type: 'object', properties: { id: { type: 'string' }, name: { type: 'string' }, email: { type: 'string' }, role: { type: 'string', enum: [...ROLES] }, storeSlug: { type: ['string', 'null'] }, professionalSlug: { type: ['string', 'null'] }, via: { type: 'string' }, scopes: { type: 'array', items: { type: 'string' } }, onboarding: { type: 'object', properties: { required: { type: 'boolean' }, type: { type: ['string', 'null'] } } }, collections: { type: 'object' } } },
        SyncRequest: { type: 'object', required: ['ops'], properties: { ops: { type: 'array', maxItems: 500, items: { type: 'object', required: ['op', 'collection', 'id'], properties: { op: { type: 'string', enum: ['upsert', 'delete'] }, collection: { type: 'string' }, id: { type: 'string' }, data: { type: 'object', additionalProperties: true } } } } } },
        SyncResponse: { type: 'object', properties: { results: { type: 'array', items: { type: 'object', properties: { collection: { type: 'string' }, id: { type: 'string' }, ok: { type: 'boolean' }, status: { type: 'integer' }, code: { type: 'string' }, message: { type: 'string' } } } }, failed: { type: 'integer' } } },
        KeyCreate: { type: 'object', required: ['name'], properties: { name: { type: 'string', maxLength: 80 }, scopes: { type: 'array', items: { type: 'string', examples: ['projects:read', 'products:write', '*:read'] } }, expiresInDays: { type: 'integer', minimum: 1, maximum: 730 } } },
        KeyCreated: { type: 'object', properties: { key: { type: 'string', description: 'Valor completo, mostrado só agora.' }, id: { type: 'string' }, prefix: { type: 'string' }, name: { type: 'string' }, scopes: { type: 'array', items: { type: 'string' } }, expiresAt: { type: ['string', 'null'] }, createdAt: { type: 'string' } } },
        KeyInfo: { type: 'object', properties: { id: { type: 'string' }, name: { type: 'string' }, prefix: { type: 'string' }, scopes: { type: 'array', items: { type: 'string' } }, expiresAt: { type: ['string', 'null'] }, lastUsedAt: { type: ['string', 'null'] }, revokedAt: { type: ['string', 'null'] }, createdAt: { type: 'string' } } },
      },
    },
    'x-collections': permissionMatrix(),
  };
}
