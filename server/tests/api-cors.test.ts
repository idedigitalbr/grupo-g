import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { db } from '@/lib/db';
import { seedDemo } from '@/lib/seed';
import { OPTIONS as optList, GET as list } from '@/app/api/v1/[collection]/route';
import { OPTIONS as optMe } from '@/app/api/v1/me/route';
import { OPTIONS as optSync } from '@/app/api/v1/sync/route';
import { req } from './helpers';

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
  it('respostas de erro também levam CORS (o site consegue ler o 401)', async () => {
    const res = await list(req('/api/v1/projects', { headers: { origin: 'http://localhost:5173' } }), { params: Promise.resolve({ collection: 'projects' }) });
    expect(res.status).toBe(401);
    expect(res.headers.get('access-control-allow-origin')).toBe('http://localhost:5173');
    expect((await res.json()).error.code).toBe('nao_autenticado');
  });
});
