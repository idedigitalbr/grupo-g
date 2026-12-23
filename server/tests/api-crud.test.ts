import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/lib/db';
import { seedDemo } from '@/lib/seed';
import { createApiKey } from '@/lib/apikeys';
import { resetRateLimits } from '@/lib/ratelimit';
import { GET as list, POST as create } from '@/app/api/v1/[collection]/route';
import { DELETE as del, GET as get, PATCH as patch, PUT as put } from '@/app/api/v1/[collection]/[id]/route';
import { GET as collections } from '@/app/api/v1/collections/route';
import { actorByEmail, req } from './helpers';

const keys: Record<string, string> = {};
beforeAll(async () => {
  await seedDemo();
  for (const n of ['cliente', 'arquiteto', 'lojista', 'admin']) {
    keys[n] = (await createApiKey({ userId: (await actorByEmail(`${n}@gplus.local`)).id, name: `teste ${n}` })).key;
  }
});
beforeEach(() => resetRateLimits());
afterAll(async () => { await db.$disconnect(); });

const L = (c: string, qs = '', key?: string) => list(req(`/api/v1/${c}${qs}`, { key }), { params: Promise.resolve({ collection: c }) });
const C = (c: string, body: unknown, key?: string) => create(req(`/api/v1/${c}`, { method: 'POST', key, body: JSON.stringify(body) }), { params: Promise.resolve({ collection: c }) });
const one = (fn: typeof get, c: string, id: string, init: RequestInit & { key?: string } = {}) => fn(req(`/api/v1/${c}/${id}`, init), { params: Promise.resolve({ collection: c, id }) });

describe('lista com "Ver mais"', () => {
  it('traz 18 por vez e o cursor leva ao restante, sem repetir', async () => {
    const first = await (await L('products')).json();
    expect(first.items).toHaveLength(18);
    expect(first.total).toBeGreaterThanOrEqual(37);
    expect(first.pageSize).toBe(18);
    const second = await (await L('products', `?after=${first.nextCursor}`)).json();
    expect(second.items).toHaveLength(18);
    const ids: string[] = [...first.items, ...second.items].map((i: { id: string }) => i.id);
    let cursor: string | null = second.nextCursor;
    while (cursor) {
      const page = await (await L('products', `?after=${cursor}`)).json();
      expect(page.items.length).toBeLessThanOrEqual(18);
      ids.push(...page.items.map((i: { id: string }) => i.id));
      cursor = page.nextCursor;
    }
    expect(ids).toHaveLength(first.total);
    expect(new Set(ids).size).toBe(first.total);
  });
  it('filtra por campo e busca por texto', async () => {
    const byStore = await (await L('products', '?store=breton&limit=100')).json();
    expect(byStore.items.length).toBeGreaterThan(0);
    expect(byStore.items.every((p: { store: string }) => p.store === 'breton')).toBe(true);
    const found = await (await L('products', '?q=Aurora')).json();
    expect(found.items.some((p: { name: string }) => p.name === 'Cadeira Aurora')).toBe(true);
  });
  it('coleção desconhecida dá 404 e privada sem login dá 401', async () => {
    expect((await L('naoexiste')).status).toBe(404);
    expect((await L('projects')).status).toBe(401);
    expect((await L('projects', '', keys.lojista)).status).toBe(403);
  });
});

describe('CRUD pela API com chave de cada perfil', () => {
  it('cliente cria, lê, altera, substitui e apaga o próprio projeto', async () => {
    const created = await C('projects', { name: 'Casa de praia', type: 'Interiores' }, keys.cliente);
    expect(created.status).toBe(201);
    const { id } = await created.json();
    expect((await (await one(get, 'projects', id, { key: keys.cliente })).json()).name).toBe('Casa de praia');
    const patched = await (await one(patch, 'projects', id, { method: 'PATCH', key: keys.cliente, body: JSON.stringify({ status: 'Em andamento' }) })).json();
    expect(patched.name).toBe('Casa de praia');
    expect(patched.status).toBe('Em andamento');
    const replaced = await (await one(put, 'projects', id, { method: 'PUT', key: keys.cliente, body: JSON.stringify({ name: 'Só o nome' }) })).json();
    expect(replaced.status).toBeUndefined();
    expect((await one(del, 'projects', id, { method: 'DELETE', key: keys.cliente })).status).toBe(200);
    expect((await one(get, 'projects', id, { key: keys.cliente })).status).toBe(404);
  });
  it('id repetido dá 409 e id inválido dá 400', async () => {
    await C('projects', { id: 'PRJ-DUP', name: 'a' }, keys.cliente);
    expect((await C('projects', { id: 'PRJ-DUP', name: 'b' }, keys.cliente)).status).toBe(409);
    expect((await C('projects', { id: 'tem espaço', name: 'b' }, keys.cliente)).status).toBe(400);
    expect((await create(req('/api/v1/projects', { method: 'POST', key: keys.cliente, body: '{quebrado' }), { params: Promise.resolve({ collection: 'projects' }) })).status).toBe(400);
  });
  it('apagar e recriar o mesmo id funciona', async () => {
    await C('projects', { id: 'PRJ-REV', name: 'a' }, keys.cliente);
    await one(del, 'projects', 'PRJ-REV', { method: 'DELETE', key: keys.cliente });
    expect((await C('projects', { id: 'PRJ-REV', name: 'de novo' }, keys.cliente)).status).toBe(201);
  });
  it('arquiteto não cria loja e lojista não lê projeto de cliente', async () => {
    expect((await C('stores', { id: 'x', name: 'x' }, keys.arquiteto)).status).toBe(403);
    expect((await one(get, 'projects', 'PRJ-0248', { key: keys.lojista })).status).toBe(404);
  });
  it('administração cria evento e define o dono pelo _meta', async () => {
    const adminActor = await actorByEmail('cliente@gplus.local');
    const r = await C('projects', { id: 'PRJ-ADM', name: 'por admin', _meta: { ownerId: adminActor.id } }, keys.admin);
    expect(r.status).toBe(201);
    expect((await r.json())._meta.ownerId).toBe(adminActor.id);
    expect((await one(get, 'projects', 'PRJ-ADM', { key: keys.cliente })).status).toBe(200);
  });
});

describe('/collections', () => {
  it('visitante vê só as públicas; lojista vê também as dele', async () => {
    const anon = await (await collections(req('/api/v1/collections'))).json();
    expect(anon.items.every((c: { public: boolean }) => c.public)).toBe(true);
    const loj = await (await collections(req('/api/v1/collections', { key: keys.lojista }))).json();
    const names = loj.items.map((c: { name: string }) => c.name);
    expect(names).toContain('leads');
    expect(names).not.toContain('users');
  });
});
