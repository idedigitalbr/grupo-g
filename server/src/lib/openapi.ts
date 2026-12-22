import { z } from 'zod';
import { COLLECTIONS, COLLECTION_NAMES } from '@/lib/collections';
import { MAX_SYNC_OPERATIONS, syncRequestSchema } from '@/lib/api-v1';
import { MAX_PAGE_SIZE, PAGE_SIZE } from '@/lib/records';

/*
 * Especificação OpenAPI 3.1 da API v1, montada a partir do mesmo código que atende as rotas
 * (coleções e permissões de collections.ts, esquemas Zod de api-v1.ts). Serve ao /docs, à CLI,
 * ao servidor MCP e ao ChatGPT Actions.
 */

type Json = Record<string, unknown>;

const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` });
const jsonBody = (schema: Json, description?: string) => ({ description, content: { 'application/json': { schema } } });
const ok = (description: string, schema: Json) => jsonBody(schema, description);
const errorResponse = (description: string) => jsonBody(ref('Error'), description);
const bearer = [{ bearerAuth: [] }];
const bearerOrPublic = [{ bearerAuth: [] }, {}];

const collectionParam = { name: 'collection', in: 'path', required: true, description: 'Nome da coleção (veja GET /collections para as que o seu perfil enxerga).', schema: { type: 'string', enum: COLLECTION_NAMES } };
const idParam = { name: 'id', in: 'path', required: true, description: 'Identificador do registro (ou slug, em lojas e profissionais).', schema: { type: 'string' } };
const listParams = [
  { name: 'limit', in: 'query', description: `Quantos itens por página (padrão ${PAGE_SIZE}, máximo ${MAX_PAGE_SIZE}).`, schema: { type: 'integer', minimum: 1, maximum: MAX_PAGE_SIZE, default: PAGE_SIZE } },
  { name: 'after', in: 'query', description: 'Cursor: use o `nextCursor` da página anterior para carregar mais ("Ver mais").', schema: { type: 'integer', minimum: 0 } },
  { name: 'q', in: 'query', description: 'Busca por texto em qualquer campo do registro.', schema: { type: 'string', maxLength: 200 } },
];

const commonErrors = {
  '400': errorResponse('Requisição inválida.'),
  '401': errorResponse('Sem login ou chave inválida.'),
  '403': errorResponse('O seu perfil não pode fazer isto.'),
  '404': errorResponse('Não encontrado (também quando o registro existe mas não é seu).'),
  '429': errorResponse('Muitas requisições.'),
};

function paged(itemRef: Json, cursor: Json = { type: ['integer', 'null'] }) {
  return {
    type: 'object',
    required: ['items', 'total', 'nextCursor', 'pageSize'],
    properties: { items: { type: 'array', items: itemRef }, total: { type: 'integer', minimum: 0 }, nextCursor: cursor, pageSize: { type: 'integer', minimum: 1 } },
  };
}

function schemas(): Record<string, Json> {
  const sync = z.toJSONSchema(syncRequestSchema, { io: 'input', unrepresentable: 'any' }) as Json;
  delete sync.$schema;
  return {
    Error: {
      type: 'object',
      required: ['error'],
      properties: { error: { type: 'object', required: ['code', 'message'], properties: { code: { type: 'string', description: 'Código estável (ex.: nao_encontrado, sem_permissao).' }, message: { type: 'string' }, details: {} } } },
    },
    Record: {
      type: 'object',
      description: 'Um registro da coleção: os campos dele, mais `id` e `_meta`.',
      required: ['id', '_meta'],
      properties: {
        id: { type: 'string' },
        _meta: {
          type: 'object',
          required: ['ownerId', 'storeSlug', 'createdAt', 'updatedAt'],
          properties: { ownerId: { type: ['string', 'null'] }, storeSlug: { type: ['string', 'null'] }, createdAt: { type: 'string', format: 'date-time' }, updatedAt: { type: 'string', format: 'date-time' } },
        },
      },
      additionalProperties: true,
    },
    RecordInput: { type: 'object', description: 'Campos do registro. `id` é opcional ao criar. `_meta` só vale para a administração.', additionalProperties: true },
    RecordList: paged(ref('Record')),
    Deleted: { type: 'object', required: ['deleted', 'id'], properties: { deleted: { type: 'boolean' }, id: { type: 'string' } } },
    Me: {
      type: 'object',
      required: ['id', 'name', 'email', 'role', 'storeSlug', 'professionalSlug', 'via', 'scopes', 'collections'],
      properties: {
        id: { type: 'string' }, name: { type: 'string' }, email: { type: 'string' },
        role: { type: 'string', enum: ['CLIENTE', 'ARQUITETO', 'LOJISTA', 'PARCEIRO', 'COLABORADOR', 'ADMIN'] },
        storeSlug: { type: ['string', 'null'] }, professionalSlug: { type: ['string', 'null'] },
        via: { type: 'string', enum: ['site', 'api', 'cli', 'mcp', 'sistema'] },
        scopes: { type: 'array', items: { type: 'string' } },
        collections: { type: 'object', additionalProperties: { type: 'object', required: ['label', 'create', 'update', 'delete'], properties: { label: { type: 'string' }, create: { type: 'boolean' }, update: { type: 'boolean' }, delete: { type: 'boolean' } } } },
      },
    },
    CollectionList: {
      type: 'object',
      required: ['items'],
      properties: { items: { type: 'array', items: { type: 'object', required: ['name', 'label', 'public', 'create', 'update', 'delete'], properties: { name: { type: 'string' }, label: { type: 'string' }, public: { type: 'boolean' }, create: { type: 'boolean' }, update: { type: 'boolean' }, delete: { type: 'boolean' } } } } },
    },
    Dashboard: {
      type: 'object',
      required: ['role', 'name', 'storeSlug', 'professionalSlug', 'counts', 'pending'],
      properties: {
        role: { type: 'string' }, name: { type: 'string' }, storeSlug: { type: ['string', 'null'] }, professionalSlug: { type: ['string', 'null'] },
        counts: { type: 'object', additionalProperties: { type: 'integer', minimum: 0 } },
        pending: { type: 'object', required: ['unreadNotifications', 'unreadConversations'], properties: { unreadNotifications: { type: 'integer' }, unreadConversations: { type: 'integer' } } },
      },
    },
    StoreCatalog: { type: 'object', required: ['store', 'products', 'coupons', 'campaigns'], properties: { store: ref('Record'), products: ref('RecordList'), coupons: ref('RecordList'), campaigns: ref('RecordList') } },
    ProfessionalPortfolio: {
      type: 'object',
      required: ['professional', 'items', 'total', 'nextCursor', 'pageSize'],
      properties: { professional: ref('Record'), items: { type: 'array', items: ref('Record') }, total: { type: 'integer' }, nextCursor: { type: ['integer', 'null'] }, pageSize: { type: 'integer' } },
    },
    SyncRequest: { ...sync, description: `Envio em lote (até ${MAX_SYNC_OPERATIONS} operações). Use \`operations\` ou \`collections\`.` },
    SyncResponse: {
      type: 'object',
      required: ['results', 'summary'],
      properties: {
        results: {
          type: 'array',
          items: {
            type: 'object',
            required: ['index', 'ok', 'op', 'collection', 'id', 'status'],
            properties: { index: { type: 'integer' }, ok: { type: 'boolean' }, op: { type: 'string' }, collection: { type: 'string' }, id: { type: ['string', 'null'] }, status: { type: 'integer' }, error: { type: 'object', required: ['code', 'message'], properties: { code: { type: 'string' }, message: { type: 'string' } } } },
          },
        },
        summary: { type: 'object', required: ['total', 'ok', 'failed'], properties: { total: { type: 'integer' }, ok: { type: 'integer' }, failed: { type: 'integer' } } },
      },
    },
    ApiKey: {
      type: 'object',
      required: ['id', 'name', 'prefix', 'scopes'],
      properties: { id: { type: 'string' }, name: { type: 'string' }, prefix: { type: 'string' }, scopes: { type: 'array', items: { type: 'string' } }, expiresAt: { type: ['string', 'null'] }, lastUsedAt: { type: ['string', 'null'] }, revokedAt: { type: ['string', 'null'] }, createdAt: { type: 'string' } },
    },
    ApiKeyCreated: {
      type: 'object',
      required: ['key', 'id', 'prefix', 'name', 'scopes'],
      properties: { key: { type: 'string', description: 'Valor completo (gplus_...). Aparece só nesta resposta.' }, id: { type: 'string' }, prefix: { type: 'string' }, name: { type: 'string' }, scopes: { type: 'array', items: { type: 'string' } }, expiresAt: { type: ['string', 'null'] }, createdAt: { type: 'string' } },
    },
    ApiKeyInput: {
      type: 'object',
      required: ['name'],
      properties: { name: { type: 'string', minLength: 1, maxLength: 80 }, scopes: { type: 'array', items: { type: 'string' }, description: 'Ex.: projects:read, leads:write, *:read. Vazio = tudo o que o perfil pode.' }, expiresInDays: { type: 'integer', minimum: 1, maximum: 730 } },
    },
    AuditEntry: {
      type: 'object',
      required: ['id', 'at', 'actorRole', 'via', 'action', 'summary'],
      properties: { id: { type: 'string' }, at: { type: 'string', format: 'date-time' }, actorId: { type: ['string', 'null'] }, actorRole: { type: 'string' }, via: { type: 'string' }, action: { type: 'string' }, collection: { type: ['string', 'null'] }, recordKey: { type: ['string', 'null'] }, summary: { type: 'string' }, meta: {} },
    },
    AuditList: paged(ref('AuditEntry'), { type: ['string', 'null'] }),
    UserEntry: {
      type: 'object',
      required: ['id', 'name', 'email', 'role', 'status'],
      properties: { id: { type: 'string' }, name: { type: 'string' }, email: { type: 'string' }, role: { type: 'string' }, status: { type: 'string' }, storeSlug: { type: ['string', 'null'] }, professionalSlug: { type: ['string', 'null'] }, createdAt: { type: 'string', format: 'date-time' } },
    },
    UserList: paged(ref('UserEntry'), { type: ['string', 'null'] }),
  };
}

export function buildOpenApi(serverUrl = process.env.BETTER_AUTH_URL ?? 'http://localhost:3100'): Json {
  const collectionsDoc = COLLECTION_NAMES.map((n) => `- \`${n}\`: ${COLLECTIONS[n].label}${COLLECTIONS[n].read === 'public' ? ' (leitura pública)' : ''}`).join('\n');
  return {
    openapi: '3.1.0',
    info: {
      title: 'Grupo G+ API',
      version: '1.0.0',
      description:
        'API REST do Grupo G+. Cada pessoa usa a sua chave de acesso (`Authorization: Bearer gplus_...`) e só enxerga e altera o que o seu perfil permite. ' +
        'Listas trazem 18 itens por vez; use `nextCursor` em `after` para "Ver mais". Erros: `{ "error": { "code", "message" } }`. ' +
        'Ferramentas de linha de comando e IA devem enviar o cabeçalho `X-Gplus-Via: cli` ou `mcp` para a auditoria.\n\nColeções:\n' +
        collectionsDoc,
    },
    servers: [{ url: `${serverUrl.replace(/\/$/, '')}/api/v1` }],
    tags: [{ name: 'Coleções' }, { name: 'Domínio' }, { name: 'Conta e chaves' }, { name: 'Administração' }],
    security: bearer,
    paths: {
      '/{collection}': {
        parameters: [collectionParam],
        get: { operationId: 'listRecords', tags: ['Coleções'], summary: 'Listar registros de uma coleção', description: 'Qualquer outro parâmetro de consulta vira filtro de igualdade (ex.: `?status=Ativo&store=bontempo`).', security: bearerOrPublic, parameters: listParams, responses: { '200': ok('Página de registros.', ref('RecordList')), ...commonErrors } },
        post: { operationId: 'createRecord', tags: ['Coleções'], summary: 'Criar um registro', requestBody: { required: true, ...jsonBody(ref('RecordInput')) }, responses: { '201': ok('Registro criado.', ref('Record')), '409': errorResponse('Já existe um registro com esse id.'), ...commonErrors } },
      },
      '/{collection}/{id}': {
        parameters: [collectionParam, idParam],
        get: { operationId: 'getRecord', tags: ['Coleções'], summary: 'Ler um registro', security: bearerOrPublic, responses: { '200': ok('O registro.', ref('Record')), ...commonErrors } },
        patch: { operationId: 'updateRecord', tags: ['Coleções'], summary: 'Alterar campos de um registro (os outros ficam como estão)', requestBody: { required: true, ...jsonBody(ref('RecordInput')) }, responses: { '200': ok('Registro atualizado.', ref('Record')), ...commonErrors } },
        put: { operationId: 'replaceRecord', tags: ['Coleções'], summary: 'Substituir um registro inteiro', requestBody: { required: true, ...jsonBody(ref('RecordInput')) }, responses: { '200': ok('Registro substituído.', ref('Record')), ...commonErrors } },
        delete: { operationId: 'deleteRecord', tags: ['Coleções'], summary: 'Apagar um registro', responses: { '200': ok('Registro apagado.', ref('Deleted')), ...commonErrors } },
      },
      '/stores/{id}/catalog': {
        parameters: [{ ...idParam, description: 'Slug da loja.' }, listParams[0]],
        get: { operationId: 'getStoreCatalog', tags: ['Domínio'], summary: 'Vitrine da loja: produtos, cupons e campanhas', security: bearerOrPublic, responses: { '200': ok('Loja e o que ela publica.', ref('StoreCatalog')), ...commonErrors } },
      },
      '/professionals/{id}/portfolio': {
        parameters: [{ ...idParam, description: 'Slug do profissional.' }, listParams[0], listParams[1]],
        get: { operationId: 'getProfessionalPortfolio', tags: ['Domínio'], summary: 'Portfólio do profissional', security: bearerOrPublic, responses: { '200': ok('Profissional e projetos do portfólio.', ref('ProfessionalPortfolio')), ...commonErrors } },
      },
      '/notifications/{id}/read': {
        parameters: [idParam],
        post: { operationId: 'markNotificationRead', tags: ['Domínio'], summary: 'Marcar a notificação como lida', responses: { '200': ok('Notificação atualizada.', ref('Record')), ...commonErrors } },
      },
      '/dashboard': { get: { operationId: 'getDashboard', tags: ['Domínio'], summary: 'Resumo do painel do seu perfil', responses: { '200': ok('Contagens e pendências.', ref('Dashboard')), ...commonErrors } } },
      '/sync': {
        post: { operationId: 'syncBatch', tags: ['Domínio'], summary: 'Enviar várias alterações de uma vez', description: 'Não é transação: cada operação tem o seu resultado e uma falha não desfaz as outras.', requestBody: { required: true, ...jsonBody(ref('SyncRequest')) }, responses: { '200': ok('Resultado de cada operação.', ref('SyncResponse')), ...commonErrors } },
      },
      '/me': { get: { operationId: 'getMe', tags: ['Conta e chaves'], summary: 'Quem sou eu, o perfil e as coleções que posso usar', responses: { '200': ok('A sua conta.', ref('Me')), ...commonErrors } } },
      '/collections': { get: { operationId: 'listCollections', tags: ['Conta e chaves'], summary: 'Coleções que o seu perfil enxerga e o que pode fazer em cada uma', security: bearerOrPublic, responses: { '200': ok('Lista de coleções.', ref('CollectionList')), ...commonErrors } } },
      '/keys': {
        get: { operationId: 'listKeys', tags: ['Conta e chaves'], summary: 'Listar as suas chaves de acesso', responses: { '200': ok('Chaves (sem o valor).', { type: 'object', required: ['items'], properties: { items: { type: 'array', items: ref('ApiKey') } } }), ...commonErrors } },
        post: { operationId: 'createKey', tags: ['Conta e chaves'], summary: 'Criar uma chave (só com a sessão do site)', requestBody: { required: true, ...jsonBody(ref('ApiKeyInput')) }, responses: { '201': ok('Chave criada. O valor aparece só aqui.', ref('ApiKeyCreated')), ...commonErrors } },
      },
      '/keys/{id}': {
        parameters: [idParam],
        delete: { operationId: 'revokeKey', tags: ['Conta e chaves'], summary: 'Revogar uma chave', responses: { '200': ok('Chave revogada.', { type: 'object', required: ['revoked', 'id'], properties: { revoked: { type: 'boolean' }, id: { type: 'string' } } }), ...commonErrors } },
      },
      '/admin/audit': {
        get: {
          operationId: 'listAudit', tags: ['Administração'], summary: 'Trilha de auditoria (só administração)',
          parameters: [listParams[0], { name: 'after', in: 'query', description: 'Cursor (`nextCursor` da página anterior).', schema: { type: 'string' } }, ...['action', 'via', 'collection', 'actorId'].map((name) => ({ name, in: 'query', schema: { type: 'string' } }))],
          responses: { '200': ok('Página da auditoria, da mais recente para a mais antiga.', ref('AuditList')), ...commonErrors },
        },
      },
      '/admin/users': {
        get: {
          operationId: 'listUsers', tags: ['Administração'], summary: 'Contas cadastradas (só administração)',
          parameters: [listParams[0], { name: 'after', in: 'query', description: 'Cursor (`nextCursor` da página anterior).', schema: { type: 'string' } }, { name: 'role', in: 'query', schema: { type: 'string' } }, { name: 'status', in: 'query', schema: { type: 'string' } }],
          responses: { '200': ok('Página de contas.', ref('UserList')), ...commonErrors },
        },
      },
    },
    components: {
      securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', description: 'Chave de acesso `gplus_...` criada em GET/POST /keys.' } },
      schemas: schemas(),
    },
  };
}
