import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { db } from '@/lib/db';
import { DEMO_PASSWORD, seedDemo } from '@/lib/seed';
import { GET as authGet, POST as authPost } from '@/app/api/auth/[...all]/route';
import { GET as me } from '@/app/api/v1/me/route';
import { req } from './helpers';

beforeAll(async () => { await seedDemo(); });
afterAll(async () => { await db.$disconnect(); });

const post = (path: string, body: unknown, cookie?: string) =>
  authPost(req(path, { method: 'POST', body: JSON.stringify(body), headers: { origin: 'http://localhost:3001', ...(cookie ? { cookie } : {}) } }));

function cookieOf(res: Response): string {
  return res.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
}

describe('login real', () => {
  it('entra com e-mail e senha e o /me mostra o perfil certo', async () => {
    const res = await post('/api/auth/sign-in/email', { email: 'arquiteto@gplus.local', password: DEMO_PASSWORD });
    expect(res.status).toBe(200);
    expect(res.headers.get('access-control-allow-origin')).toBe('http://localhost:3001');
    expect(res.headers.get('access-control-allow-credentials')).toBe('true');
    const cookie = cookieOf(res);
    expect(cookie).toContain('session_token');
    const profile = await (await me(req('/api/v1/me', { headers: { cookie } }))).json();
    expect(profile.role).toBe('ARQUITETO');
    expect(profile.professionalSlug).toBe('marina-cavalcante');
    expect(profile.via).toBe('site');
  });

  it('senha errada é recusada', async () => {
    const res = await post('/api/auth/sign-in/email', { email: 'arquiteto@gplus.local', password: 'errada-errada' });
    expect(res.status).toBe(401);
  });

  it('quem se cadastra pelo site entra como cliente, mesmo pedindo outro papel', async () => {
    const res = await post('/api/auth/sign-up/email', { name: 'Pessoa Nova', email: 'nova@teste.local', password: 'SenhaForte#2026', role: 'ADMIN', storeSlug: 'breton' });
    expect([200, 400, 422]).toContain(res.status);
    const user = await db.user.findUnique({ where: { email: 'nova@teste.local' } });
    if (user) {
      expect(user.role).toBe('CLIENTE');
      expect(user.storeSlug).toBeNull();
    }
  });

  it('visitante sem sessão não passa no /me', async () => {
    expect((await me(req('/api/v1/me'))).status).toBe(401);
    expect((await authGet(req('/api/auth/get-session'))).status).toBe(200);
  });

  it('origem não autorizada não recebe cabeçalhos CORS', async () => {
    const res = await authPost(req('/api/auth/sign-in/email', { method: 'POST', body: JSON.stringify({ email: 'a@b.c', password: 'x' }), headers: { origin: 'http://malvado.example' } }));
    expect(res.headers.get('access-control-allow-origin')).toBeNull();
  });
});
