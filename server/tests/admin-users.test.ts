import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/lib/db';
import { seedDemo } from '@/lib/seed';
import { createApiKey } from '@/lib/apikeys';
import { resetRateLimits } from '@/lib/ratelimit';
import { PATCH } from '@/app/api/v1/admin/users/[id]/route';
import { GET as me } from '@/app/api/v1/me/route';
import { GET as llms } from '@/app/api/v1/openapi.json/route';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { actorByEmail, req, extraUser } from './helpers';

const keys: Record<string, string> = {};
let adminId = '';
beforeAll(async () => {
  await seedDemo();
  adminId = (await actorByEmail('admin@gplus.local')).id;
  keys.admin = (await createApiKey({ userId: adminId, name: 'adm' })).key;
  keys.adminRO = (await createApiKey({ userId: adminId, name: 'adm leitura', scopes: ['users:read'] })).key;
  keys.cliente = (await createApiKey({ userId: (await actorByEmail('cliente@gplus.local')).id, name: 'cli' })).key;
});
beforeEach(() => resetRateLimits());
afterAll(async () => { await db.$disconnect(); });

const patch = (id: string, key: string | undefined, body: unknown) =>
  PATCH(req(`/api/v1/admin/users/${id}`, { method: 'PATCH', key, body: JSON.stringify(body) }), { params: Promise.resolve({ id }) });

describe('PATCH /admin/users/{id}', () => {
  it('administração muda papel e vínculo, e fica na auditoria', async () => {
    const u = await extraUser('promovido@gplus.local', 'CLIENTE');
    const res = await patch(u.id, keys.admin, { role: 'LOJISTA', storeSlug: 'breton' });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.role).toBe('LOJISTA');
    expect(body.storeSlug).toBe('breton');
    expect(JSON.stringify(body)).not.toMatch(/password|token/i);
    const log = await db.auditLog.findFirst({ where: { action: 'user.update' }, orderBy: { at: 'desc' } });
    expect(log?.actorRole).toBe('ADMIN');
    expect(log?.summary).toContain('promovido@gplus.local');
  });
  it('quem não é administração, e chave sem escopo, não altera conta', async () => {
    const u = await extraUser('alvo@gplus.local', 'CLIENTE');
    expect((await patch(u.id, keys.cliente, { role: 'ADMIN' })).status).toBe(403);
    expect((await patch(u.id, undefined, { role: 'ADMIN' })).status).toBe(401);
    expect((await patch(u.id, keys.adminRO, { role: 'ADMIN' })).status).toBe(403);
    expect((await db.user.findUniqueOrThrow({ where: { id: u.id } })).role).toBe('CLIENTE');
  });
  it('valida o corpo, a loja e a conta', async () => {
    const u = await extraUser('valida@gplus.local', 'CLIENTE');
    expect((await patch(u.id, keys.admin, { role: 'SUPER' })).status).toBe(400);
    expect((await patch(u.id, keys.admin, { senha: 'x' })).status).toBe(400);
    expect((await patch(u.id, keys.admin, {})).status).toBe(400);
    expect((await patch(u.id, keys.admin, { storeSlug: 'loja-que-nao-existe' })).status).toBe(400);
    expect((await patch('nao-existe', keys.admin, { status: 'ativo' })).status).toBe(404);
  });
  it('a administração não rebaixa nem suspende a si mesma', async () => {
    expect((await patch(adminId, keys.admin, { role: 'CLIENTE' })).status).toBe(403);
    expect((await patch(adminId, keys.admin, { status: 'suspenso' })).status).toBe(403);
  });
  it('suspender derruba as sessões e as chaves da pessoa', async () => {
    const u = await extraUser('suspensa@gplus.local', 'CLIENTE');
    const k = await createApiKey({ userId: u.id, name: 'da suspensa' });
    await db.session.create({ data: { id: 's-susp', token: 't-susp', userId: u.id, expiresAt: new Date(Date.now() + 3_600_000) } });
    expect((await me(req('/api/v1/me', { key: k.key }))).status).toBe(200);
    expect((await patch(u.id, keys.admin, { status: 'suspenso' })).status).toBe(200);
    expect(await db.session.count({ where: { userId: u.id } })).toBe(0);
    expect((await me(req('/api/v1/me', { key: k.key }))).status).toBe(403);
  });
});

describe('llms.txt', () => {
  it('está em public/ para ser servido em /llms.txt', () => {
    const text = readFileSync(join(process.cwd(), 'public', 'llms.txt'), 'utf8');
    expect(text).toContain('/api/v1');
    expect(llms).toBeTypeOf('function');
  });
});
