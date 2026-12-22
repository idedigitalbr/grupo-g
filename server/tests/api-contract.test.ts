import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import Ajv2020 from 'ajv/dist/2020';
import addFormats from 'ajv-formats';
import { db } from '@/lib/db';
import { seedDemo } from '@/lib/seed';
import { createApiKey } from '@/lib/apikeys';
import { resetRateLimits } from '@/lib/ratelimit';
import { buildOpenApi } from '@/lib/openapi';
import { GET as listGet, POST as collectionPost, OPTIONS as collectionOptions } from '@/app/api/v1/[collection]/route';
import { GET as itemGet, PATCH as itemPatch, PUT as itemPut, DELETE as itemDelete } from '@/app/api/v1/[collection]/[id]/route';
import { GET as actionGet, POST as actionPost } from '@/app/api/v1/[collection]/[id]/[action]/route';
import { POST as syncPost } from '@/app/api/v1/sync/route';
import { GET as dashboardGet } from '@/app/api/v1/dashboard/route';
import { GET as collectionsGet } from '@/app/api/v1/collections/route';
import { GET as auditGet } from '@/app/api/v1/admin/audit/route';
import { GET as usersGet } from '@/app/api/v1/admin/users/route';
import { GET as meGet } from '@/app/api/v1/me/route';
import { GET as openapiGet } from '@/app/api/v1/openapi.json/route';
import { actorByEmail, extraUser, req } from './helpers';

/* Contrato da API v1: formato das respostas, códigos, permissões por perfil e conformidade com o OpenAPI. */

const spec = buildOpenApi('http://localhost:3101');
const ajv = new Ajv2020({ strict: false, allErrors: true });
addFormats(ajv);
ajv.addSchema({ $id: 'http://gplus.local/spec', components: spec.components } as object);

function conforms(schema: string, data: unknown): void {
  const validate = ajv.compile({ $ref: `http://gplus.local/spec#/components/schemas/${schema}` });
  if (!validate(data)) throw new Error(`Resposta fora do contrato ${schema}: ${ajv.errorsText(validate.errors)}\n${JSON.stringify(data).slice(0, 400)}`);
}

type Handler = (req: Request, ctx?: { params: Promise<never> }) => Promise<Response> | Response;
const ctx = (p: Record<string, string>) => ({ params: Promise.resolve(p) }) as never;
async function call(handler: Handler, path: string, init: RequestInit & { key?: string } = {}, params?: Record<string, string>) {
  const res = await handler(req(path, init), params ? ctx(params) : undefined);
  const text = await res.text();
  return { status: res.status, headers: res.headers, body: (text ? JSON.parse(text) : null) as Record<string, any> }; // eslint-disable-line @typescript-eslint/no-explicit-any
}
const send = (method: string, body: unknown, extra: Record<string, string> = {}) => ({ method, body: JSON.stringify(body), headers: extra });

const keys: Record<string, string> = {};

beforeAll(async () => {
  await seedDemo();
  for (const n of ['cliente', 'arquiteto', 'lojista', 'parceiro', 'colaborador', 'admin']) {
    keys[n] = (await createApiKey({ userId: (await actorByEmail(`${n}@gplus.local`)).id, name: `contrato ${n}` })).key;
  }
  const outro = await extraUser('contrato.outro@gplus.local', 'CLIENTE');
  keys.outro = (await createApiKey({ userId: outro.id, name: 'contrato outro cliente' })).key;
});
beforeEach(() => resetRateLimits());
afterAll(async () => { await db.$disconnect(); });

describe('OpenAPI', () => {
  it('é público, 3.1 e tem operationId único', async () => {
    const r = await call(openapiGet as Handler, '/api/v1/openapi.json');
    expect(r.status).toBe(200);
    expect(r.body.openapi).toBe('3.1.0');
    const ids = Object.values(r.body.paths as Record<string, Record<string, { operationId?: string }>>).flatMap((item) => Object.values(item)).map((o) => o.operationId).filter(Boolean);
    expect(ids.length).toBeGreaterThan(15);
    expect(new Set(ids).size).toBe(ids.length);
    expect(r.body.components.securitySchemes.bearerAuth.scheme).toBe('bearer');
  });
  it('o corpo do envio em lote do exemplo bate com o esquema SyncRequest', () => {
    conforms('SyncRequest', { operations: [{ op: 'upsert', collection: 'projects', id: 'X-1', data: { name: 'a' } }, { op: 'delete', collection: 'projects', id: 'X-1' }] });
    conforms('SyncRequest', { collections: { projects: [{ id: 'X-2', name: 'b' }] } });
  });
});

describe('listagem: {items,total,nextCursor,pageSize}', () => {
  it('visitante lê coleção pública: 18 por página e "Ver mais" até acabar', async () => {
    const first = await call(listGet as Handler, '/api/v1/stores', {}, { collection: 'stores' });
    expect(first.status).toBe(200);
    conforms('RecordList', first.body);
    expect(first.body.pageSize).toBe(18);
    expect(first.body.items).toHaveLength(18);
    expect(typeof first.body.nextCursor).toBe('number');
    expect(first.body.total).toBeGreaterThanOrEqual(24);

    const seen = new Set<string>(first.body.items.map((i: { id: string }) => i.id));
    let cursor: number | null = first.body.nextCursor;
    while (cursor !== null) {
      const page = await call(listGet as Handler, `/api/v1/stores?after=${cursor}`, {}, { collection: 'stores' });
      conforms('RecordList', page.body);
      for (const i of page.body.items) seen.add(i.id);
      cursor = page.body.nextCursor;
    }
    expect(seen.size).toBe(first.body.total);
  });
  it('limit, busca e filtros por campo', async () => {
    const small = await call(listGet as Handler, '/api/v1/products?limit=5', {}, { collection: 'products' });
    expect(small.body.items).toHaveLength(5);
    expect(small.body.pageSize).toBe(5);
    const byStore = await call(listGet as Handler, '/api/v1/products?store=breton&limit=100', {}, { collection: 'products' });
    expect(byStore.body.items.length).toBeGreaterThan(0);
    expect(byStore.body.items.every((p: { store: string }) => p.store === 'breton')).toBe(true);
    const search = await call(listGet as Handler, '/api/v1/stores?q=actual', {}, { collection: 'stores' });
    expect(search.body.items.some((s: { id: string }) => s.id === 'actual-home')).toBe(true);
    const none = await call(listGet as Handler, '/api/v1/stores?q=zzzz-nao-existe', {}, { collection: 'stores' });
    expect(none.body).toMatchObject({ items: [], total: 0, nextCursor: null });
  });
  it('parâmetros inválidos dão 400 no formato de erro', async () => {
    for (const q of ['limit=0', 'limit=abc', 'limit=1000', 'after=-1', 'campo-invalido=1']) {
      const r = await call(listGet as Handler, `/api/v1/stores?${q}`, {}, { collection: 'stores' });
      expect(r.status, q).toBe(400);
      conforms('Error', r.body);
      expect(r.body.error.code).toBe('requisicao_invalida');
    }
  });
});

describe('CRUD de uma coleção privada (projects, perfil cliente)', () => {
  it('POST 201, GET, PATCH mescla, PUT substitui, DELETE e 404 depois', async () => {
    const created = await call(collectionPost as Handler, '/api/v1/projects', { ...send('POST', { id: 'CT-001', name: 'Casa de teste', type: 'Interiores' }), key: keys.cliente }, { collection: 'projects' });
    expect(created.status).toBe(201);
    conforms('Record', created.body);
    expect(created.body.id).toBe('CT-001');

    const got = await call(itemGet as Handler, '/api/v1/projects/CT-001', { key: keys.cliente }, { collection: 'projects', id: 'CT-001' });
    expect(got.status).toBe(200);
    expect(got.body.name).toBe('Casa de teste');

    const patched = await call(itemPatch as Handler, '/api/v1/projects/CT-001', { ...send('PATCH', { status: 'Em andamento' }), key: keys.cliente }, { collection: 'projects', id: 'CT-001' });
    expect(patched.status).toBe(200);
    expect(patched.body).toMatchObject({ name: 'Casa de teste', type: 'Interiores', status: 'Em andamento' });

    const put = await call(itemPut as Handler, '/api/v1/projects/CT-001', { ...send('PUT', { name: 'Só o nome' }), key: keys.cliente }, { collection: 'projects', id: 'CT-001' });
    expect(put.status).toBe(200);
    expect(put.body.name).toBe('Só o nome');
    expect(put.body.type).toBeUndefined();
    expect(put.body.id).toBe('CT-001');

    const del = await call(itemDelete as Handler, '/api/v1/projects/CT-001', { method: 'DELETE', key: keys.cliente }, { collection: 'projects', id: 'CT-001' });
    expect(del.status).toBe(200);
    conforms('Deleted', del.body);
    const gone = await call(itemGet as Handler, '/api/v1/projects/CT-001', { key: keys.cliente }, { collection: 'projects', id: 'CT-001' });
    expect(gone.status).toBe(404);
    conforms('Error', gone.body);
  });
  it('POST sem id gera um; id repetido dá 409; corpo que não é objeto dá 400', async () => {
    const a = await call(collectionPost as Handler, '/api/v1/projects', { ...send('POST', { name: 'Sem id' }), key: keys.cliente }, { collection: 'projects' });
    expect(a.status).toBe(201);
    expect(a.body.id).toMatch(/^PRO-/);
    const dup = await call(collectionPost as Handler, '/api/v1/projects', { ...send('POST', { id: a.body.id, name: 'repetido' }), key: keys.cliente }, { collection: 'projects' });
    expect(dup.status).toBe(409);
    expect(dup.body.error.code).toBe('ja_existe');
    const bad = await call(collectionPost as Handler, '/api/v1/projects', { ...send('POST', [1, 2]), key: keys.cliente }, { collection: 'projects' });
    expect(bad.status).toBe(400);
    const notJson = await call(collectionPost as Handler, '/api/v1/projects', { method: 'POST', body: '{quebrado', key: keys.cliente }, { collection: 'projects' });
    expect(notJson.status).toBe(400);
    expect(notJson.body.error.code).toBe('json_invalido');
  });
});

describe('permissões pelo perfil da chave', () => {
  it('sem chave: 401 para privado e para escrever; coleção desconhecida: 404', async () => {
    const priv = await call(listGet as Handler, '/api/v1/projects', {}, { collection: 'projects' });
    expect(priv.status).toBe(401);
    expect(priv.body.error.code).toBe('nao_autenticado');
    const write = await call(collectionPost as Handler, '/api/v1/stores', send('POST', { name: 'x' }), { collection: 'stores' });
    expect(write.status).toBe(401);
    const unknown = await call(listGet as Handler, '/api/v1/nada', { key: keys.admin }, { collection: 'nada' });
    expect(unknown.status).toBe(404);
    expect(unknown.body.error.code).toBe('colecao_desconhecida');
    const badKey = await call(listGet as Handler, '/api/v1/stores', { key: 'gplus_invalida' }, { collection: 'stores' });
    expect(badKey.status).toBe(401);
  });
  it('arquiteto não cria loja (403); cliente não vê coleção de lojista (403) nem o registro do outro (404)', async () => {
    const r = await call(collectionPost as Handler, '/api/v1/stores', { ...send('POST', { name: 'x' }), key: keys.arquiteto }, { collection: 'stores' });
    expect(r.status).toBe(403);
    expect(r.body.error.code).toBe('sem_permissao');
    const leads = await call(listGet as Handler, '/api/v1/leads', { key: keys.cliente }, { collection: 'leads' });
    expect(leads.status).toBe(403);
    const mine = await call(listGet as Handler, '/api/v1/projects?limit=1', { key: keys.cliente }, { collection: 'projects' });
    const id = mine.body.items[0].id as string;
    const other = await call(itemGet as Handler, `/api/v1/projects/${id}`, { key: keys.outro }, { collection: 'projects', id });
    expect(other.status).toBe(404);
  });
  it('escopo da chave limita mais que o perfil', async () => {
    const cliente = await actorByEmail('cliente@gplus.local');
    const ro = (await createApiKey({ userId: cliente.id, name: 'só leitura', scopes: ['projects:read'] })).key;
    expect((await call(listGet as Handler, '/api/v1/projects', { key: ro }, { collection: 'projects' })).status).toBe(200);
    expect((await call(collectionPost as Handler, '/api/v1/projects', { ...send('POST', { name: 'x' }), key: ro }, { collection: 'projects' })).status).toBe(403);
    expect((await call(listGet as Handler, '/api/v1/supportRequests', { key: ro }, { collection: 'supportRequests' })).status).toBe(403);
  });
  it('lojista só enxerga leads da sua loja', async () => {
    const r = await call(listGet as Handler, '/api/v1/leads?limit=100', { key: keys.lojista }, { collection: 'leads' });
    expect(r.status).toBe(200);
    expect(r.body.items.length).toBeGreaterThan(0);
    expect(r.body.items.every((l: { _meta: { storeSlug: string } }) => l._meta.storeSlug === 'bontempo')).toBe(true);
  });
  it('/me e /collections descrevem o perfil', async () => {
    const me = await call(meGet as Handler, '/api/v1/me', { key: keys.lojista });
    conforms('Me', me.body);
    const cols = await call(collectionsGet as Handler, '/api/v1/collections', { key: keys.cliente });
    conforms('CollectionList', cols.body);
    expect(cols.body.items.find((c: { name: string }) => c.name === 'projects')).toMatchObject({ create: true, public: false });
    const visitor = await call(collectionsGet as Handler, '/api/v1/collections');
    expect(visitor.body.items.every((c: { public: boolean }) => c.public)).toBe(true);
  });
});

describe('auditoria do meio usado', () => {
  it('X-Gplus-Via cli e mcp ficam registrados; sem o cabeçalho, api', async () => {
    for (const via of ['cli', 'mcp', undefined] as const) {
      const id = `CT-VIA-${via ?? 'api'}`;
      const r = await call(collectionPost as Handler, '/api/v1/projects', { ...send('POST', { id, name: 'via' }, via ? { 'x-gplus-via': via } : {}), key: keys.cliente }, { collection: 'projects' });
      expect(r.status).toBe(201);
      const entry = await db.auditLog.findFirstOrThrow({ where: { recordKey: id, action: 'create' } });
      expect(entry.via).toBe(via ?? 'api');
    }
  });
});

describe('rotas de domínio', () => {
  it('vitrine da loja e portfólio do profissional são públicos', async () => {
    const store = await call(actionGet as Handler, '/api/v1/stores/bontempo/catalog', {}, { collection: 'stores', id: 'bontempo', action: 'catalog' });
    expect(store.status).toBe(200);
    conforms('StoreCatalog', store.body);
    expect(store.body.store.id).toBe('bontempo');
    expect(store.body.products.items.every((p: { store: string }) => p.store === 'bontempo')).toBe(true);
    expect(store.body.coupons.total).toBeGreaterThan(0);

    const pro = await call(actionGet as Handler, '/api/v1/professionals/marina-cavalcante/portfolio', {}, { collection: 'professionals', id: 'marina-cavalcante', action: 'portfolio' });
    expect(pro.status).toBe(200);
    conforms('ProfessionalPortfolio', pro.body);
    expect(pro.body.total).toBeGreaterThanOrEqual(20);
    expect(pro.body.items).toHaveLength(18);
    const page2 = await call(actionGet as Handler, `/api/v1/professionals/marina-cavalcante/portfolio?after=${pro.body.nextCursor}`, {}, { collection: 'professionals', id: 'marina-cavalcante', action: 'portfolio' });
    expect(page2.body.items.length).toBe(pro.body.total - 18);

    const noStore = await call(actionGet as Handler, '/api/v1/stores/nao-existe/catalog', {}, { collection: 'stores', id: 'nao-existe', action: 'catalog' });
    expect(noStore.status).toBe(404);
    const noRoute = await call(actionGet as Handler, '/api/v1/stores/bontempo/outra', {}, { collection: 'stores', id: 'bontempo', action: 'outra' });
    expect(noRoute.status).toBe(404);
  });
  it('marca notificação como lida (só a própria)', async () => {
    const r = await call(actionPost as Handler, '/api/v1/notifications/NT-01/read', { method: 'POST', key: keys.arquiteto }, { collection: 'notifications', id: 'NT-01', action: 'read' });
    expect(r.status).toBe(200);
    expect(r.body.read).toBe(true);
    const other = await call(actionPost as Handler, '/api/v1/notifications/NT-02/read', { method: 'POST', key: keys.cliente }, { collection: 'notifications', id: 'NT-02', action: 'read' });
    expect(other.status).toBe(404);
  });
  it('painel de cada perfil segue o contrato e respeita o que o perfil lê', async () => {
    for (const role of ['cliente', 'arquiteto', 'lojista', 'parceiro', 'colaborador', 'admin']) {
      const r = await call(dashboardGet as Handler, '/api/v1/dashboard', { key: keys[role] });
      expect(r.status, role).toBe(200);
      conforms('Dashboard', r.body);
    }
    const lojista = await call(dashboardGet as Handler, '/api/v1/dashboard', { key: keys.lojista });
    expect(lojista.body.counts.leads).toBeGreaterThan(0);
    expect(lojista.body.counts.users).toBeUndefined();
    expect((await call(dashboardGet as Handler, '/api/v1/dashboard')).status).toBe(401);
  });
});

describe('envio em lote (/sync)', () => {
  it('executa operações, devolve o resultado de cada uma e não derruba as outras', async () => {
    const body = {
      operations: [
        { op: 'create', collection: 'projects', id: 'CT-SYNC-1', data: { name: 'Um' } },
        { op: 'upsert', collection: 'projects', id: 'CT-SYNC-1', data: { name: 'Um (trocado)' } },
        { op: 'upsert', collection: 'projects', id: 'CT-SYNC-2', data: { name: 'Dois' } },
        { op: 'update', collection: 'projects', id: 'CT-SYNC-2', data: { status: 'Concluído' } },
        { op: 'delete', collection: 'projects', id: 'CT-SYNC-1' },
        { op: 'create', collection: 'stores', data: { name: 'proibido ao cliente' } },
        { op: 'update', collection: 'projects', id: 'CT-NAO-EXISTE', data: { a: 1 } },
        { op: 'create', collection: 'colecao-que-nao-existe', data: {} },
      ],
    };
    const r = await call(syncPost as Handler, '/api/v1/sync', { ...send('POST', body), key: keys.cliente });
    expect(r.status).toBe(200);
    conforms('SyncResponse', r.body);
    expect(r.body.summary).toEqual({ total: 8, ok: 5, failed: 3 });
    expect(r.body.results.map((x: { status: number }) => x.status)).toEqual([201, 200, 201, 200, 200, 403, 404, 404]);
    const two = await call(itemGet as Handler, '/api/v1/projects/CT-SYNC-2', { key: keys.cliente }, { collection: 'projects', id: 'CT-SYNC-2' });
    expect(two.body).toMatchObject({ name: 'Dois', status: 'Concluído' });
    expect((await call(itemGet as Handler, '/api/v1/projects/CT-SYNC-1', { key: keys.cliente }, { collection: 'projects', id: 'CT-SYNC-1' })).status).toBe(404);
  });
  it('aceita o formato por coleção (estado do front) e é repetível', async () => {
    const body = { collections: { projects: [{ id: 'CT-SYNC-3', name: 'Três' }, { id: 'CT-SYNC-4', name: 'Quatro' }] } };
    const first = await call(syncPost as Handler, '/api/v1/sync', { ...send('POST', body), key: keys.cliente });
    expect(first.body.summary).toEqual({ total: 2, ok: 2, failed: 0 });
    expect(first.body.results.map((x: { status: number }) => x.status)).toEqual([201, 201]);
    const again = await call(syncPost as Handler, '/api/v1/sync', { ...send('POST', body), key: keys.cliente });
    expect(again.body.results.map((x: { status: number }) => x.status)).toEqual([200, 200]);
  });
  it('recusa corpo inválido, lote grande demais e visitante', async () => {
    expect((await call(syncPost as Handler, '/api/v1/sync', { ...send('POST', {}), key: keys.cliente })).status).toBe(400);
    expect((await call(syncPost as Handler, '/api/v1/sync', { ...send('POST', { operations: [{ op: 'explodir', collection: 'projects' }] }), key: keys.cliente })).status).toBe(400);
    const many = Array.from({ length: 501 }, (_, i) => ({ op: 'delete', collection: 'projects', id: `X-${i}` }));
    expect((await call(syncPost as Handler, '/api/v1/sync', { ...send('POST', { operations: many }), key: keys.cliente })).status).toBe(400);
    expect((await call(syncPost as Handler, '/api/v1/sync', send('POST', { operations: [] }))).status).toBe(401);
  });
});

describe('administração', () => {
  it('auditoria e contas: só admin, com cursor e filtros', async () => {
    const audit = await call(auditGet as Handler, '/api/v1/admin/audit?limit=5', { key: keys.admin });
    expect(audit.status).toBe(200);
    conforms('AuditList', audit.body);
    expect(audit.body.items).toHaveLength(5);
    const next = await call(auditGet as Handler, `/api/v1/admin/audit?limit=5&after=${audit.body.nextCursor}`, { key: keys.admin });
    conforms('AuditList', next.body);
    expect(next.body.items[0].id).not.toBe(audit.body.items[0].id);
    const viaCli = await call(auditGet as Handler, '/api/v1/admin/audit?via=cli&limit=100', { key: keys.admin });
    expect(viaCli.body.items.length).toBeGreaterThan(0);
    expect(viaCli.body.items.every((a: { via: string }) => a.via === 'cli')).toBe(true);

    const users = await call(usersGet as Handler, '/api/v1/admin/users', { key: keys.admin });
    conforms('UserList', users.body);
    expect(users.body.items.length).toBeGreaterThanOrEqual(6);
    expect(JSON.stringify(users.body)).not.toMatch(/password|hash/i);

    for (const handler of [auditGet, usersGet] as Handler[]) {
      expect((await call(handler, '/api/v1/admin/x', { key: keys.cliente })).status).toBe(403);
      expect((await call(handler, '/api/v1/admin/x')).status).toBe(401);
    }
    expect((await call(auditGet as Handler, '/api/v1/admin/audit?via=teletransporte', { key: keys.admin })).status).toBe(400);
  });
});

describe('CORS', () => {
  it('libera o front local e recusa origem desconhecida', async () => {
    const pre = await collectionOptions(req('/api/v1/stores', { method: 'OPTIONS', headers: { origin: 'http://localhost:5173' } }));
    expect(pre.status).toBe(204);
    expect(pre.headers.get('access-control-allow-origin')).toBe('http://localhost:5173');
    expect(pre.headers.get('access-control-allow-methods')).toContain('PATCH');

    const get = await call(listGet as Handler, '/api/v1/stores', { headers: { origin: 'http://localhost:5173' } }, { collection: 'stores' });
    expect(get.headers.get('access-control-allow-origin')).toBe('http://localhost:5173');
    const stranger = await call(listGet as Handler, '/api/v1/stores', { headers: { origin: 'https://site-estranho.example' } }, { collection: 'stores' });
    expect(stranger.headers.get('access-control-allow-origin')).toBeNull();
    const errored = await call(listGet as Handler, '/api/v1/projects', { headers: { origin: 'http://localhost:5173' } }, { collection: 'projects' });
    expect(errored.status).toBe(401);
    expect(errored.headers.get('access-control-allow-origin')).toBe('http://localhost:5173');
  });
});
