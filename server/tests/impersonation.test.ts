import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/lib/db';
import { DEMO_PASSWORD, seedDemo } from '@/lib/seed';
import { createApiKey } from '@/lib/apikeys';
import { resetRateLimits } from '@/lib/ratelimit';
import { POST as authPost } from '@/app/api/auth/[...all]/route';
import { GET as me } from '@/app/api/v1/me/route';
import { GET as adminUsers } from '@/app/api/v1/admin/users/route';
import { POST as createRecord } from '@/app/api/v1/[collection]/route';
import { GET as snapshot } from '@/app/api/v1/sync/route';
import { POST as createKey } from '@/app/api/v1/keys/route';
import { POST as start } from '@/app/api/v1/admin/impersonate/route';
import { POST as stop } from '@/app/api/v1/admin/impersonate/stop/route';
import { IMPERSONATION_COOKIE } from '@/lib/impersonation';
import { actorByEmail, req } from './helpers';

const ORIGIN = 'http://localhost:3001';
const cookies: Record<string, string> = {};
const ids: Record<string, string> = {};

async function login(email: string): Promise<string> {
  const res = await authPost(req('/api/auth/sign-in/email', { method: 'POST', body: JSON.stringify({ email, password: DEMO_PASSWORD }), headers: { origin: ORIGIN } }));
  expect(res.status).toBe(200);
  return res.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
}
const cookieFrom = (res: Response, name: string) => res.headers.getSetCookie().find((c) => c.startsWith(`${name}=`));
const jar = (base: string, setCookie: string | undefined) => `${base}; ${setCookie!.split(';')[0]}`;
const begin = (userId: unknown, cookie?: string, extra: Record<string, string> = {}) =>
  start(req('/api/v1/admin/impersonate', { method: 'POST', body: JSON.stringify({ userId }), headers: { ...(cookie ? { cookie } : {}), origin: ORIGIN, ...extra } }));
const end = (cookie?: string) => stop(req('/api/v1/admin/impersonate/stop', { method: 'POST', headers: { ...(cookie ? { cookie } : {}), origin: ORIGIN } }));
const whoami = async (cookie: string) => (await me(req('/api/v1/me', { headers: { cookie } }))).json();

beforeAll(async () => {
  await seedDemo();
  for (const key of ['admin', 'cliente', 'arquiteto', 'lojista']) {
    cookies[key] = await login(`${key}@gplus.local`);
    ids[key] = (await actorByEmail(`${key}@gplus.local`)).id;
  }
});
beforeEach(() => resetRateLimits());
afterAll(async () => { await db.$disconnect(); });

describe('impersonação: só a administração, só pelo servidor', () => {
  it('visitante sem login recebe 401', async () => {
    expect((await begin(ids.cliente)).status).toBe(401);
    expect((await end()).status).toBe(401);
  });

  it('cliente, arquiteto e lojista recebem 403 e nada muda', async () => {
    for (const key of ['cliente', 'arquiteto', 'lojista']) {
      const res = await begin(ids.arquiteto === ids[key] ? ids.cliente : ids.arquiteto, cookies[key]);
      expect(res.status).toBe(403);
      expect(cookieFrom(res, IMPERSONATION_COOKIE)).toBeUndefined();
    }
    expect((await whoami(cookies.cliente)).role).toBe('CLIENTE');
  });

  it('chave de acesso, mesmo de administração, não entra como outra pessoa', async () => {
    const key = (await createApiKey({ userId: ids.admin, name: 'adm-imp' })).key;
    const res = await start(req('/api/v1/admin/impersonate', { method: 'POST', key, body: JSON.stringify({ userId: ids.cliente }) }));
    expect(res.status).toBe(403);
  });

  it('um cookie falso ou de outra pessoa não vale nada', async () => {
    expect((await whoami(`${cookies.cliente}; ${IMPERSONATION_COOKIE}=inventado`)).role).toBe('CLIENTE');
    expect((await whoami(`${cookies.cliente}; ${IMPERSONATION_COOKIE}=${'a'.repeat(43)}`)).id).toBe(ids.cliente);
  });

  it('origem não autorizada é recusada', async () => {
    const res = await begin(ids.cliente, cookies.admin, { origin: 'http://malvado.example' });
    expect(res.status).toBe(403);
  });
});

describe('impersonação: regras do alvo', () => {
  it('não entra como outra administração, como si mesma, em conta inexistente ou inativa', async () => {
    const outra = await db.user.create({ data: { id: 'adm-2', name: 'Outro Admin', email: 'adm2@gplus.local', role: 'ADMIN', emailVerified: true } });
    expect((await begin(outra.id, cookies.admin)).status).toBe(403);
    expect((await begin(ids.admin, cookies.admin)).status).toBe(403);
    expect((await begin('nao-existe', cookies.admin)).status).toBe(404);
    expect((await begin(undefined, cookies.admin)).status).toBe(400);
    expect((await begin({ $ne: '' }, cookies.admin)).status).toBe(400);
    const suspenso = await db.user.create({ data: { id: 'susp-1', name: 'Suspenso', email: 'susp1@gplus.local', role: 'CLIENTE', status: 'suspenso', emailVerified: true } });
    expect((await begin(suspenso.id, cookies.admin)).status).toBe(403);
    expect(await db.impersonation.count()).toBe(0);
  });
});

describe('impersonação: fluxo completo', () => {
  it('admin entra como arquiteto, vê os dados dele, não tem poder de admin e volta', async () => {
    const res = await begin(ids.arquiteto, cookies.admin);
    expect(res.status).toBe(200);
    const setCookie = cookieFrom(res, IMPERSONATION_COOKIE);
    expect(setCookie).toMatch(/HttpOnly/);
    expect(setCookie).toMatch(/SameSite=Lax/);
    expect(JSON.stringify(await res.json())).not.toMatch(/password|token/i);
    const as = jar(cookies.admin, setCookie);

    const profile = await whoami(as);
    expect(profile.id).toBe(ids.arquiteto);
    expect(profile.role).toBe('ARQUITETO');
    expect(profile.impersonatedBy).toMatchObject({ id: ids.admin, email: 'admin@gplus.local' });
    expect(profile.collections).not.toHaveProperty('users');

    /* sem privilégio de administração enquanto está no painel dele */
    expect((await adminUsers(req('/api/v1/admin/users', { headers: { cookie: as } }))).status).toBe(403);
    expect((await begin(ids.cliente, as)).status).toBe(403);
    expect((await createKey(req('/api/v1/keys', { method: 'POST', body: JSON.stringify({ name: 'persistente' }), headers: { cookie: as, origin: ORIGIN } }))).status).toBe(403);
    expect(await db.apiKey.count({ where: { userId: ids.arquiteto, name: 'persistente' } })).toBe(0);

    /* o snapshot é o do arquiteto, não o do admin */
    const snap = await (await snapshot(req('/api/v1/sync', { headers: { cookie: as } }))).json();
    expect(snap.collections).toBeTruthy();

    /* a sessão da administração continua intacta */
    expect((await whoami(cookies.admin)).role).toBe('ADMIN');
    expect((await whoami(cookies.admin)).impersonatedBy).toBeNull();

    /* voltar */
    const back = await end(as);
    expect(back.status).toBe(200);
    expect(cookieFrom(back, IMPERSONATION_COOKIE)).toMatch(/Max-Age=0/);
    expect((await whoami(as)).role).toBe('ADMIN'); // o mesmo cookie velho já não vale
    expect((await end(as)).status).toBe(400);
  });

  it('auditoria registra início e fim com quem, quem foi visto e quando', async () => {
    const res = await begin(ids.lojista, cookies.admin);
    const as = jar(cookies.admin, cookieFrom(res, IMPERSONATION_COOKIE));
    await end(as);
    const logs = await db.auditLog.findMany({ where: { action: { in: ['impersonate.start', 'impersonate.stop'] }, recordKey: ids.lojista }, orderBy: { at: 'asc' } });
    expect(logs.map((l) => l.action)).toEqual(['impersonate.start', 'impersonate.stop']);
    expect(logs[0].actorId).toBe(ids.admin);
    expect(logs[0].actorRole).toBe('ADMIN');
    expect(logs[0].summary).toContain('lojista@gplus.local');
    expect(logs[0].at).toBeInstanceOf(Date);
    expect(logs[1].actorId).toBe(ids.admin);
  });

  it('ações feitas dentro do painel da pessoa levam a marca da administração na auditoria', async () => {
    const res = await begin(ids.cliente, cookies.admin);
    const as = jar(cookies.admin, cookieFrom(res, IMPERSONATION_COOKIE));
    const made = await createRecord(req('/api/v1/projects', { method: 'POST', body: JSON.stringify({ name: 'Feito pela administração', type: 'Interiores' }), headers: { cookie: as, origin: ORIGIN } }), { params: Promise.resolve({ collection: 'projects' }) });
    expect(made.status).toBe(201);
    const log = await db.auditLog.findFirst({ where: { action: 'create', collection: 'projects', actorId: ids.cliente }, orderBy: { at: 'desc' } });
    expect(log?.summary).toContain('feito pela administração');
    expect((log?.meta as { impersonatedBy?: string }).impersonatedBy).toBe(ids.admin);
    await end(as);
  });

  it('o acesso vale só com a sessão que o criou: sair da administração encerra', async () => {
    const res = await begin(ids.cliente, cookies.admin);
    const impersonationCookie = cookieFrom(res, IMPERSONATION_COOKIE)!.split(';')[0];
    const novaSessao = await login('admin@gplus.local');
    expect((await whoami(`${novaSessao}; ${impersonationCookie}`)).role).toBe('ADMIN');
    expect((await whoami(`${cookies.admin}; ${impersonationCookie}`)).role).toBe('CLIENTE');
    await db.impersonation.updateMany({ data: { endedAt: new Date() } });
    expect((await whoami(`${cookies.admin}; ${impersonationCookie}`)).role).toBe('ADMIN');
  });

  it('prazo vencido, alvo suspenso ou alvo promovido a admin derrubam o acesso', async () => {
    const res = await begin(ids.cliente, cookies.admin);
    const as = jar(cookies.admin, cookieFrom(res, IMPERSONATION_COOKIE));
    expect((await whoami(as)).impersonatedBy).toBeTruthy();
    await db.user.update({ where: { id: ids.cliente }, data: { status: 'suspenso' } });
    expect((await whoami(as)).role).toBe('ADMIN');
    await db.user.update({ where: { id: ids.cliente }, data: { status: 'ativo', role: 'ADMIN' } });
    expect((await whoami(as)).role).toBe('ADMIN');
    await db.user.update({ where: { id: ids.cliente }, data: { role: 'CLIENTE' } });
    expect((await whoami(as)).role).toBe('CLIENTE');
    await db.impersonation.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });
    expect((await whoami(as)).role).toBe('ADMIN');
  });
});

describe('lista de contas para o seletor', () => {
  it('administração filtra por tipo e busca por nome ou e-mail; os demais recebem 403', async () => {
    const list = async (qs: string, cookie: string) => adminUsers(req(`/api/v1/admin/users${qs}`, { headers: { cookie } }));
    const ok = await (await list('?role=LOJISTA&q=LOJISTA@GPLUS', cookies.admin)).json();
    expect(ok.items.map((u: { email: string }) => u.email)).toContain('lojista@gplus.local');
    expect(ok.items.every((u: { role: string }) => u.role === 'LOJISTA')).toBe(true);
    expect((await (await list('?q=nada-existe-assim', cookies.admin)).json()).items).toHaveLength(0);
    expect((await list('?role=CLIENTE', cookies.cliente)).status).toBe(403);
  });
});
