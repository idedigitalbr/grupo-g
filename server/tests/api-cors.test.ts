import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { db } from '@/lib/db';
import { DEMO_PASSWORD, seedDemo } from '@/lib/seed';
import { createApiKey } from '@/lib/apikeys';
import { POST as authPost } from '@/app/api/auth/[...all]/route';
import { OPTIONS as optList, GET as list, POST as create } from '@/app/api/v1/[collection]/route';
import { OPTIONS as optMe } from '@/app/api/v1/me/route';
import { OPTIONS as optSync } from '@/app/api/v1/sync/route';
import { actorByEmail, req } from './helpers';

beforeAll(async () => { await seedDemo(); });
afterAll(async () => { await db.$disconnect(); });

describe('CORS da API', () => {
  it('pré-voo da origem do site libera métodos, cabeçalho Authorization e cookies', () => {
    for (const opt of [optMe, optSync, optList]) {
      const res = opt(req('/api/v1/x', { method: 'OPTIONS', headers: { origin: 'http://localhost:3001' } }));
      expect(res.status).toBe(204);
      expect(res.headers.get('access-control-allow-origin')).toBe('http://localhost:3001');
      expect(res.headers.get('access-control-allow-credentials')).toBe('true');
      expect(res.headers.get('access-control-allow-headers')).toContain('Authorization');
      expect(res.headers.get('access-control-allow-methods')).toContain('PATCH');
    }
  });
  it('origem desconhecida não ganha permissão, mesmo nas respostas de dados', async () => {
    const pre = optMe(req('/api/v1/me', { method: 'OPTIONS', headers: { origin: 'http://malvado.example' } }));
    expect(pre.headers.get('access-control-allow-origin')).toBeNull();
    const res = await list(req('/api/v1/stores', { headers: { origin: 'http://malvado.example' } }), { params: Promise.resolve({ collection: 'stores' }) });
    expect(res.status).toBe(200);
    expect(res.headers.get('access-control-allow-origin')).toBeNull();
  });
  it('sessão de cookie vinda de origem estranha não escreve (CSRF); chave de acesso não depende de origem', async () => {
    const login = await authPost(req('/api/auth/sign-in/email', { method: 'POST', body: JSON.stringify({ email: 'cliente@gplus.local', password: DEMO_PASSWORD }), headers: { origin: 'http://localhost:3001' } }));
    const cookie = login.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
    const body = JSON.stringify({ name: 'csrf' });
    const ctx = { params: Promise.resolve({ collection: 'projects' }) };
    const evil = await create(req('/api/v1/projects', { method: 'POST', body, headers: { cookie, origin: 'http://malvado.example', 'content-type': 'text/plain' } }), ctx);
    expect(evil.status).toBe(403);
    expect((await evil.json()).error.code).toBe('origem_nao_autorizada');
    const good = await create(req('/api/v1/projects', { method: 'POST', body, headers: { cookie, origin: 'http://localhost:3001' } }), ctx);
    expect(good.status).toBe(201);
    const key = (await createApiKey({ userId: (await actorByEmail('cliente@gplus.local')).id, name: 'csrf' })).key;
    expect((await create(req('/api/v1/projects', { method: 'POST', body, key, headers: { origin: 'http://malvado.example' } }), ctx)).status).toBe(201);
  });
  it('admin não aponta dono inexistente', async () => {
    const key = (await createApiKey({ userId: (await actorByEmail('admin@gplus.local')).id, name: 'adm' })).key;
    const res = await create(req('/api/v1/projects', { method: 'POST', key, body: JSON.stringify({ name: 'x', _meta: { ownerId: 'nao-existe' } }) }), { params: Promise.resolve({ collection: 'projects' }) });
    expect(res.status).toBe(400);
  });
  it('respostas de erro também levam CORS (o site consegue ler o 401)', async () => {
    const res = await list(req('/api/v1/projects', { headers: { origin: 'http://localhost:5173' } }), { params: Promise.resolve({ collection: 'projects' }) });
    expect(res.status).toBe(401);
    expect(res.headers.get('access-control-allow-origin')).toBe('http://localhost:5173');
    expect((await res.json()).error.code).toBe('nao_autenticado');
  });
});
