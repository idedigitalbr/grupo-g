import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/lib/db';
import { seedDemo } from '@/lib/seed';
import { resetRateLimits } from '@/lib/ratelimit';
import { GET as snap } from '@/app/api/v1/sync/route';
import { GET as list } from '@/app/api/v1/[collection]/route';
import { GET as one } from '@/app/api/v1/[collection]/[id]/route';
import { extraUser, req } from './helpers';

beforeAll(async () => { await seedDemo(); });
beforeEach(() => resetRateLimits());
afterAll(async () => { await db.$disconnect(); });

type Item = { id: string; _meta: { verified?: boolean } };
const verifiedOf = (items: Item[], id: string) => items.find((item) => item.id === id)?._meta.verified;

describe('selo Verificado', () => {
  it('loja e arquiteto com conta ativa vêm verificados; os sem conta, não', async () => {
    const { collections } = await (await snap(req('/api/v1/sync'))).json();
    expect(verifiedOf(collections.stores, 'bontempo')).toBe(true); // lojista@gplus.local
    expect(verifiedOf(collections.professionals, 'marina-cavalcante')).toBe(true); // arquiteto@gplus.local
    const semConta = collections.stores.find((store: Item) => store._meta.verified === false);
    expect(semConta).toBeTruthy();
  });

  it('passa a ser verificado sozinho quando uma conta é ligada ao registro', async () => {
    const target = ((await (await snap(req('/api/v1/sync'))).json()).collections.stores as Item[]).find((store) => store._meta.verified === false)!;
    await extraUser(`dono-${target.id}@gplus.local`, 'LOJISTA', target.id);
    const found = await one(req(`/api/v1/stores/${target.id}`), { params: Promise.resolve({ collection: 'stores', id: target.id }) });
    expect((await found.json())._meta.verified).toBe(true);
    const page = await (await list(req('/api/v1/stores?limit=100'), { params: Promise.resolve({ collection: 'stores' }) })).json();
    expect(verifiedOf(page.items, target.id)).toBe(true);
  });

  it('conta inativa não dá selo', async () => {
    const target = ((await (await snap(req('/api/v1/sync'))).json()).collections.professionals as Item[]).find((pro) => pro._meta.verified === false)!;
    const user = await extraUser(`inativo-${target.id}@gplus.local`, 'ARQUITETO', null, target.id);
    await db.user.update({ where: { id: user.id }, data: { status: 'suspenso' } });
    const { collections } = await (await snap(req('/api/v1/sync'))).json();
    expect(verifiedOf(collections.professionals, target.id)).toBe(false);
  });
});
