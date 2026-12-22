import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/lib/db';
import { seedDemo } from '@/lib/seed';
import { createApiKey } from '@/lib/apikeys';
import { resetRateLimits } from '@/lib/ratelimit';
import { GET as action, POST as actionPost } from '@/app/api/v1/[collection]/[id]/[action]/route';
import { GET as adminAudit } from '@/app/api/v1/admin/audit/route';
import { GET as adminUsers } from '@/app/api/v1/admin/users/route';
import { GET as list } from '@/app/api/v1/[collection]/route';
import { actorByEmail, req } from './helpers';

const keys: Record<string, string> = {};
beforeAll(async () => {
  await seedDemo();
  for (const n of ['cliente', 'arquiteto', 'admin']) keys[n] = (await createApiKey({ userId: (await actorByEmail(`${n}@gplus.local`)).id, name: `dom ${n}` })).key;
  keys.adminRead = (await createApiKey({ userId: (await actorByEmail('admin@gplus.local')).id, name: 'só produtos', scopes: ['products:read'] })).key;
});
beforeEach(() => resetRateLimits());
afterAll(async () => { await db.$disconnect(); });

const act = (fn: typeof action, collection: string, id: string, a: string, init: RequestInit & { key?: string } = {}) =>
  fn(req(`/api/v1/${collection}/${id}/${a}`, init), { params: Promise.resolve({ collection, id, action: a }) });

describe('leituras de domínio', () => {
  it('vitrine da loja traz produtos, cupons e campanhas só dela', async () => {
    const res = await act(action, 'stores', 'breton', 'catalog');
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.store.id).toBe('breton');
    expect(body.products.items.every((p: { store: string }) => p.store === 'breton')).toBe(true);
    expect(body.coupons.items.every((p: { store: string }) => p.store === 'breton')).toBe(true);
    expect((await act(action, 'stores', 'nao-existe', 'catalog')).status).toBe(404);
  });
  it('portfólio do profissional traz só os projetos publicados por ele', async () => {
    const body = await (await act(action, 'professionals', 'marina-cavalcante', 'portfolio')).json();
    expect(body.professional.id).toBe('marina-cavalcante');
    expect(body.total).toBeGreaterThan(0);
    const other = await (await act(action, 'professionals', 'marina-cavalcante', 'portfolio', { key: keys.cliente })).json();
    expect(other.total).toBe(body.total);
  });
  it('rota de ação desconhecida dá 404', async () => {
    expect((await act(action, 'projects', 'x', 'catalog')).status).toBe(404);
  });
  it('arquiteto marca a própria notificação como lida; cliente não mexe na dele', async () => {
    const id = 'NT-01';
    const ok = await act(actionPost, 'notifications', id, 'read', { method: 'POST', key: keys.arquiteto });
    expect(ok.status).toBe(200);
    expect((await ok.json()).read).toBe(true);
    expect((await act(actionPost, 'notifications', id, 'read', { method: 'POST', key: keys.cliente })).status).toBe(404);
    expect((await act(actionPost, 'notifications', id, 'read', { method: 'POST' })).status).toBe(401);
  });
});

describe('administração', () => {
  it('auditoria e usuários só para a administração', async () => {
    expect((await adminAudit(req('/api/v1/admin/audit', { key: keys.cliente }))).status).toBe(403);
    expect((await adminAudit(req('/api/v1/admin/audit'))).status).toBe(401);
    expect((await adminUsers(req('/api/v1/admin/users', { key: keys.arquiteto }))).status).toBe(403);
    const audit = await (await adminAudit(req('/api/v1/admin/audit?limit=5&via=api', { key: keys.admin }))).json();
    expect(audit.items.length).toBeGreaterThan(0);
    expect(audit.items.every((i: { via: string }) => i.via === 'api')).toBe(true);
    const users = await (await adminUsers(req('/api/v1/admin/users?role=LOJISTA', { key: keys.admin }))).json();
    expect(users.items.every((u: { role: string }) => u.role === 'LOJISTA')).toBe(true);
    expect(JSON.stringify(users)).not.toMatch(/password|token/i);
  });
  it('chave de admin com escopo restrito não lê auditoria', async () => {
    expect((await adminAudit(req('/api/v1/admin/audit', { key: keys.adminRead }))).status).toBe(403);
  });
  it('filtro inválido na lista dá 400', async () => {
    expect((await list(req('/api/v1/stores?a-b=1'), { params: Promise.resolve({ collection: 'stores' }) })).status).toBe(400);
    expect((await list(req('/api/v1/stores?limit=0'), { params: Promise.resolve({ collection: 'stores' }) })).status).toBe(400);
  });
});
