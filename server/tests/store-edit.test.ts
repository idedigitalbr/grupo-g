import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/lib/db';
import { seedDemo } from '@/lib/seed';
import { createApiKey } from '@/lib/apikeys';
import { resetRateLimits } from '@/lib/ratelimit';
import { GET as get, PATCH as patch, PUT as put } from '@/app/api/v1/[collection]/[id]/route';
import { actorByEmail, req } from './helpers';

let lojista = '';
let admin = '';
beforeAll(async () => {
  await seedDemo();
  lojista = (await createApiKey({ userId: (await actorByEmail('lojista@gplus.local')).id, name: 'edit loja' })).key;
  admin = (await createApiKey({ userId: (await actorByEmail('admin@gplus.local')).id, name: 'edit admin' })).key;
});
beforeEach(() => resetRateLimits());
afterAll(async () => { await db.$disconnect(); });

const call = (handler: typeof patch, id: string, key: string, body?: unknown, method = 'PATCH') =>
  handler(req(`/api/v1/stores/${id}`, { method, key, body: body === undefined ? undefined : JSON.stringify(body) }), { params: Promise.resolve({ collection: 'stores', id }) });

const TEXT = 'Loja de móveis planejados com mais de dez anos de atuação em Belém, atendendo arquitetos e clientes.';

describe('lojista edita a própria loja pelo painel', () => {
  it('altera os campos de apresentação e a vitrine pública já lê o novo valor', async () => {
    const res = await call(patch, 'bontempo', lojista, { name: 'Bontempo Casa', description: TEXT, city: 'Belém · PA', logo: 'https://exemplo.com/logo.webp', img: 'http://localhost:3100/api/v1/files/' + 'a'.repeat(32) });
    expect(res.status).toBe(200);
    const seen = await (await call(get, 'bontempo', '')).json();
    expect(seen.name).toBe('Bontempo Casa');
    expect(seen.description).toBe(TEXT);
    expect(seen.logo).toBe('https://exemplo.com/logo.webp');
    expect(seen.segment).toBeTruthy(); // o que não foi enviado continua como estava
  });

  it('recusa campos que são da equipe G+ (nota, pontos, status)', async () => {
    for (const body of [{ score: 5 }, { points: 99999 }, { status: 'Vínculo confirmado' }, { leads: 1 }]) {
      const res = await call(patch, 'bontempo', lojista, body);
      expect(res.status).toBe(400);
    }
  });

  it('recusa texto curto demais, imagem com esquema perigoso e categoria inventada', async () => {
    expect((await call(patch, 'bontempo', lojista, { description: 'curto' })).status).toBe(400);
    expect((await call(patch, 'bontempo', lojista, { logo: 'javascript:alert(1)' })).status).toBe(400);
    expect((await call(patch, 'bontempo', lojista, { segment: 'Qualquer coisa' })).status).toBe(400);
  });

  it('PUT do lojista não apaga o resto da loja (sempre mescla)', async () => {
    const before = await (await call(get, 'bontempo', '')).json();
    const res = await call(put, 'bontempo', lojista, { name: 'Bontempo Casa 2' }, 'PUT');
    expect(res.status).toBe(200);
    const after = await (await call(get, 'bontempo', '')).json();
    expect(after.name).toBe('Bontempo Casa 2');
    expect(after.segment).toBe(before.segment);
    expect(after.score).toBe(before.score);
  });

  it('não altera loja de outra pessoa', async () => {
    const res = await call(patch, 'breton', lojista, { name: 'Invadida' });
    expect([403, 404]).toContain(res.status);
  });

  it('a administração continua podendo ajustar qualquer campo', async () => {
    const res = await call(patch, 'breton', admin, { status: 'Vínculo confirmado' });
    expect(res.status).toBe(200);
  });
});
