import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/lib/db';
import { seedDemo } from '@/lib/seed';
import { createApiKey, revokeApiKey, scopeAllows } from '@/lib/apikeys';
import { resolveActor } from '@/lib/actor';
import { resetRateLimits, rateLimit } from '@/lib/ratelimit';
import { GET as me } from '@/app/api/v1/me/route';
import { GET as listKeys, POST as postKey } from '@/app/api/v1/keys/route';
import { DELETE as delKey } from '@/app/api/v1/keys/[id]/route';
import { actorByEmail, req } from './helpers';

beforeAll(async () => { await seedDemo(); });
beforeEach(() => resetRateLimits());
afterAll(async () => { await db.$disconnect(); });

describe('chaves de acesso', () => {
  it('guarda só o hash e entra no perfil do dono', async () => {
    const lojista = await actorByEmail('lojista@gplus.local');
    const k = await createApiKey({ userId: lojista.id, name: 'ChatGPT da loja' });
    expect(k.key.startsWith('gplus_')).toBe(true);
    const row = await db.apiKey.findUniqueOrThrow({ where: { id: k.id } });
    expect(row.hash).not.toContain(k.key);
    expect(JSON.stringify(row)).not.toContain(k.key);

    const res = await me(req('/api/v1/me', { key: k.key }));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.role).toBe('LOJISTA');
    expect(body.storeSlug).toBe('bontempo');
    expect(body.via).toBe('api');
    expect(body.collections.leads).toBeTruthy();
    expect(body.collections.users).toBeUndefined();
    expect((await db.apiKey.findUniqueOrThrow({ where: { id: k.id } })).lastUsedAt).not.toBeNull();
  });

  it('chave inválida, revogada, expirada ou de conta inativa é recusada', async () => {
    const cliente = await actorByEmail('cliente@gplus.local');
    expect((await me(req('/api/v1/me', { key: 'gplus_naoexiste' }))).status).toBe(401);
    expect((await me(req('/api/v1/me', { key: 'token-que-nao-e-nosso' }))).status).toBe(401);
    expect((await me(req('/api/v1/me'))).status).toBe(401);

    const k = await createApiKey({ userId: cliente.id, name: 'a revogar' });
    expect(await revokeApiKey(cliente.id, k.id)).toBe(true);
    expect((await me(req('/api/v1/me', { key: k.key }))).status).toBe(401);

    const exp = await createApiKey({ userId: cliente.id, name: 'vencida' });
    await db.apiKey.update({ where: { id: exp.id }, data: { expiresAt: new Date(Date.now() - 1000) } });
    expect((await me(req('/api/v1/me', { key: exp.key }))).status).toBe(401);

    const ok = await createApiKey({ userId: cliente.id, name: 'ok' });
    await db.user.update({ where: { id: cliente.id }, data: { status: 'suspenso' } });
    expect((await me(req('/api/v1/me', { key: ok.key }))).status).toBe(403);
    await db.user.update({ where: { id: cliente.id }, data: { status: 'ativo' } });
  });

  it('uma chave não cria outra chave, nem revoga a de outra pessoa', async () => {
    const cliente = await actorByEmail('cliente@gplus.local');
    const arquiteto = await actorByEmail('arquiteto@gplus.local');
    const k = await createApiKey({ userId: cliente.id, name: 'cliente' });
    const outra = await createApiKey({ userId: arquiteto.id, name: 'arq' });
    const created = await postKey(req('/api/v1/keys', { method: 'POST', key: k.key, body: JSON.stringify({ name: 'filha' }) }));
    expect(created.status).toBe(403);
    const del = await delKey(req(`/api/v1/keys/${outra.id}`, { method: 'DELETE', key: k.key }), { params: Promise.resolve({ id: outra.id }) });
    expect(del.status).toBe(404);
    const list = await (await listKeys(req('/api/v1/keys', { key: k.key }))).json();
    expect(list.items.every((i: { name: string }) => i.name !== 'arq')).toBe(true);
    expect(JSON.stringify(list)).not.toContain(k.key);
  });

  it('escopos', () => {
    expect(scopeAllows([], 'projects', 'delete')).toBe(true);
    expect(scopeAllows(['projects:read'], 'projects', 'read')).toBe(true);
    expect(scopeAllows(['projects:read'], 'projects', 'update')).toBe(false);
    expect(scopeAllows(['projects:write'], 'projects', 'create')).toBe(true);
    expect(scopeAllows(['projects:write'], 'projects', 'read')).toBe(false);
    expect(scopeAllows(['*:read'], 'leads', 'read')).toBe(true);
    expect(scopeAllows(['*:*'], 'leads', 'delete')).toBe(true);
    expect(scopeAllows(['stores:read'], 'leads', 'read')).toBe(false);
  });

  it('rejeita escopo mal formado', async () => {
    const cliente = await actorByEmail('cliente@gplus.local');
    await expect(createApiKey({ userId: cliente.id, name: 'x', scopes: ['qualquer coisa'] })).rejects.toThrow(/Escopo/);
  });

  it('resolveActor aceita a dica de origem cli e mcp', async () => {
    const cliente = await actorByEmail('cliente@gplus.local');
    const k = await createApiKey({ userId: cliente.id, name: 'cli' });
    const actor = await resolveActor(req('/x', { key: k.key, headers: { 'x-gplus-via': 'mcp' } }));
    expect(actor?.via).toBe('mcp');
  });
});

describe('limite de requisições', () => {
  it('bloqueia depois do limite e libera na janela seguinte', () => {
    const t = 1_000_000;
    for (let i = 0; i < 3; i++) expect(rateLimit('x', 3, 60_000, t).ok).toBe(true);
    expect(rateLimit('x', 3, 60_000, t).ok).toBe(false);
    expect(rateLimit('x', 3, 60_000, t + 61_000).ok).toBe(true);
  });
});
