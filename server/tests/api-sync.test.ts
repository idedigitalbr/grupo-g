import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/lib/db';
import { seedDemo } from '@/lib/seed';
import { createApiKey } from '@/lib/apikeys';
import { resetRateLimits } from '@/lib/ratelimit';
import { GET as snap, POST as sync } from '@/app/api/v1/sync/route';
import { GET as dash } from '@/app/api/v1/dashboard/route';
import { actorByEmail, req } from './helpers';

const keys: Record<string, string> = {};
beforeAll(async () => {
  await seedDemo();
  for (const n of ['cliente', 'lojista', 'admin']) keys[n] = (await createApiKey({ userId: (await actorByEmail(`${n}@gplus.local`)).id, name: `sync ${n}` })).key;
});
beforeEach(() => resetRateLimits());
afterAll(async () => { await db.$disconnect(); });

const post = (key: string | undefined, ops: unknown) => sync(req('/api/v1/sync', { method: 'POST', key, body: JSON.stringify({ ops }) }));

describe('snapshot', () => {
  it('visitante recebe só o público; lojista recebe também o CRM da loja', async () => {
    const anon = (await (await snap(req('/api/v1/sync'))).json()).collections;
    expect(Object.keys(anon)).toContain('stores');
    expect(anon.leads).toBeUndefined();
    const loj = (await (await snap(req('/api/v1/sync', { key: keys.lojista }))).json()).collections;
    expect(loj.leads.length).toBeGreaterThan(0);
    expect(loj.leads.every((l: { _meta: { storeSlug: string } }) => l._meta.storeSlug === 'bontempo')).toBe(true);
    expect(loj.users).toBeUndefined();
  });
});

describe('envio em lote', () => {
  it('aplica cada operação com as mesmas regras e informa o que falhou', async () => {
    const res = await post(keys.cliente, [
      { op: 'upsert', collection: 'projects', id: 'PRJ-SYNC1', data: { name: 'Lote 1' } },
      { op: 'upsert', collection: 'projects', id: 'PRJ-SYNC1', data: { name: 'Lote 1 editado' } },
      { op: 'upsert', collection: 'stores', id: 'breton', data: { name: 'invadida' } },
      { op: 'upsert', collection: 'naoexiste', id: 'x', data: {} },
      { op: 'delete', collection: 'projects', id: 'PRJ-SYNC1' },
    ]);
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.results.map((r: { ok: boolean }) => r.ok)).toEqual([true, true, false, false, true]);
    expect(body.results[2].status).toBe(403);
    expect(body.results[3].status).toBe(404);
    expect(body.failed).toBe(2);
    const store = await db.record.findUniqueOrThrow({ where: { collection_key: { collection: 'stores', key: 'breton' } } });
    expect((store.data as { name: string }).name).not.toBe('invadida');
  });
  it('recusa lote vazio, grande demais ou sem login', async () => {
    expect((await post(keys.cliente, [])).status).toBe(400);
    expect((await post(keys.cliente, Array.from({ length: 501 }, (_, i) => ({ op: 'delete', collection: 'projects', id: `a${i}` })))).status).toBe(400);
    expect((await post(undefined, [{ op: 'delete', collection: 'projects', id: 'a' }])).status).toBe(401);
  });
});

describe('dashboard', () => {
  it('conta só o que o perfil enxerga', async () => {
    const c = await (await dash(req('/api/v1/dashboard', { key: keys.cliente }))).json();
    expect(c.role).toBe('CLIENTE');
    expect(c.counts.projects).toBeGreaterThanOrEqual(19);
    expect(c.counts.users).toBeUndefined();
    const a = await (await dash(req('/api/v1/dashboard', { key: keys.admin }))).json();
    expect(a.counts.users).toBe(18);
  });
});
