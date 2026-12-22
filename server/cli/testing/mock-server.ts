/*
 * Servidor simulado da API v1 (em memória, porta livre) para testar a CLI e o MCP sem banco nem Next.
 * Imita o contrato: listas { items, total, nextCursor, pageSize }, erros { error: { code, message } },
 * chave em Authorization: Bearer e meio de acesso em X-Gplus-Via.
 */
import { createServer, type IncomingMessage, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';

export const GOOD_KEY = 'gplus_BOA_CHAVE_DE_TESTE_0123456789abcdef';
export const READONLY_KEY = 'gplus_SOMENTE_LEITURA_0123456789abcdef';

type Rec = Record<string, unknown> & { id: string };
export type Call = { method: string; path: string; query: Record<string, string>; via: string | null; auth: string | null; cookie: string | null; body: unknown };

export type Mock = {
  url: string;
  calls: Call[];
  data: Map<string, Rec[]>;
  /** Número de respostas 429 que ainda serão dadas antes de atender. */
  rateLimit: { remaining: number };
  close: () => Promise<void>;
};

const ME = {
  id: 'u1', name: 'Marina Teste', email: 'marina@gplus.local', role: 'ARQUITETO', storeSlug: null, professionalSlug: 'marina', via: 'api', scopes: [],
  collections: { things: { label: 'Coisas', create: true, update: true, delete: true } },
};

async function readBody(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  for await (const c of req) chunks.push(c as Buffer);
  const text = Buffer.concat(chunks).toString('utf8');
  return text ? JSON.parse(text) : undefined;
}

export async function startMock(seed: Record<string, Rec[]> = {}): Promise<Mock> {
  const data = new Map<string, Rec[]>(Object.entries({ things: [], ...seed }));
  const calls: Call[] = [];
  const rateLimit = { remaining: 0 };
  const keys = [{ id: 'k1', name: 'Chave antiga', prefix: GOOD_KEY.slice(0, 12), scopes: [], expiresAt: null, lastUsedAt: null, revokedAt: null, createdAt: '2026-12-22T10:00:00.000Z' }];

  const server: Server = createServer(async (req, res) => {
    const url = new URL(req.url ?? '/', 'http://x');
    const body = req.method === 'GET' || req.method === 'DELETE' ? undefined : await readBody(req).catch(() => undefined);
    calls.push({ method: req.method ?? '', path: url.pathname, query: Object.fromEntries(url.searchParams), via: String(req.headers['x-gplus-via'] ?? '') || null, auth: String(req.headers.authorization ?? '') || null, cookie: String(req.headers.cookie ?? '') || null, body });
    const send = (status: number, payload: unknown, headers: Record<string, string | string[]> = {}) => {
      res.writeHead(status, { 'Content-Type': 'application/json', ...headers });
      res.end(JSON.stringify(payload));
    };
    const error = (status: number, code: string, message: string) => send(status, { error: { code, message } });

    if (url.pathname === '/api/auth/sign-in/email' && req.method === 'POST') {
      /* como o Better Auth de verdade: sem Origin, ou com Origin que não é o do servidor, recusa */
      const origin = req.headers.origin;
      if (!origin) return send(403, { message: 'Missing or null Origin', code: 'MISSING_OR_NULL_ORIGIN' });
      if (origin !== `http://127.0.0.1:${(server.address() as AddressInfo).port}`) return send(403, { message: 'Invalid origin', code: 'INVALID_ORIGIN' });
      const { password } = (body ?? {}) as { password?: string };
      return password === 'senha-certa' ? send(200, { ok: true }, { 'Set-Cookie': ['better-auth.session_token=abc123; Path=/; HttpOnly', 'outro=1; Path=/'] }) : error(401, 'INVALID', 'Invalid email or password');
    }
    if (url.pathname === '/api/v1/openapi.json') return send(200, { openapi: '3.1.0', info: { title: 'x', version: '1' }, paths: { '/api/v1/me': { get: { summary: 'x'.repeat(400) } } } });
    if (url.pathname.startsWith('/api/v1/admin/')) {
      res.writeHead(404, { 'Content-Type': 'text/html' });
      return void res.end('<html>404</html>');
    }

    if (rateLimit.remaining > 0 && url.pathname === '/api/v1/limited') {
      rateLimit.remaining--;
      return send(429, { error: { code: 'limite_excedido', message: 'Muitas requisições.' } }, { 'Retry-After': '1' });
    }

    const key = /^Bearer (\S+)$/.exec(String(req.headers.authorization ?? ''))?.[1];

    /* criar chave: precisa da sessão (cookie), nunca de outra chave */
    if (url.pathname === '/api/v1/keys' && req.method === 'POST') {
      if (key) return error(403, 'sem_permissao', 'Chaves de acesso não criam outras chaves.');
      if (!String(req.headers.cookie ?? '').includes('session_token')) return error(401, 'nao_autenticado', 'Entre com sua conta.');
      const input = body as { name: string; scopes?: string[]; expiresInDays?: number };
      const created = { key: `gplus_NOVA_${'x'.repeat(30)}`, id: 'k2', prefix: 'gplus_NOVA_x', name: input.name, scopes: input.scopes ?? [], expiresAt: input.expiresInDays ? '2027-03-22T00:00:00.000Z' : null, createdAt: '2026-12-22T12:00:00.000Z' };
      return send(201, created);
    }

    const publicRead = req.method === 'GET' && url.pathname === '/api/v1/things';
    if (!key && !publicRead) return error(401, 'nao_autenticado', 'Entre com sua conta ou envie uma chave de acesso.');
    if (key && key !== GOOD_KEY && key !== READONLY_KEY && !key.startsWith('gplus_NOVA_')) return error(401, 'nao_autenticado', 'Chave de acesso inválida ou revogada.');

    const parts = url.pathname.split('/').filter(Boolean); // api v1 ...
    if (parts[0] !== 'api' || parts[1] !== 'v1') return error(404, 'nao_encontrado', 'Rota não encontrada.');
    const [a, b] = [parts[2], parts[3]];
    if (a === 'me' && req.method === 'GET') return send(200, ME);
    if (a === 'collections' && req.method === 'GET') return send(200, { items: [{ name: 'things', label: 'Coisas', public: true, create: true, update: true, delete: true }] });
    if (a === 'dashboard') return send(200, { role: 'ARQUITETO', counts: { things: data.get('things')?.length ?? 0 }, unreadNotifications: 0 });
    if (a === 'limited') return send(200, { items: [], total: 0, nextCursor: null, pageSize: 18 });
    if (a === 'keys') {
      if (req.method === 'GET' && !b) return send(200, { items: keys });
      if (req.method === 'DELETE' && b) return keys.some((k) => k.id === b) ? send(200, { revoked: true, id: b }) : error(404, 'nao_encontrado', 'Chave não encontrado.');
    }
    if (a === 'sync' && req.method === 'POST') {
      const { ops } = body as { ops: { op: string; collection: string; id: string; data?: Record<string, unknown> }[] };
      const results = ops.map((o) => {
        const list = data.get(o.collection);
        if (!list) return { collection: o.collection, id: o.id, ok: false, status: 404, code: 'colecao_desconhecida', message: `Coleção "${o.collection}" não existe.` };
        const at = list.findIndex((r) => r.id === o.id);
        if (o.op === 'delete') { if (at >= 0) list.splice(at, 1); return { collection: o.collection, id: o.id, ok: true, status: 200 }; }
        if (at >= 0) list[at] = { ...o.data, id: o.id }; else list.push({ ...o.data, id: o.id });
        return { collection: o.collection, id: o.id, ok: true, status: 200 };
      });
      return send(200, { results, failed: results.filter((r) => !r.ok).length });
    }

    const list = a ? data.get(a) : undefined;
    if (!a || !list) return error(404, 'colecao_desconhecida', `Coleção "${a}" não existe.`);
    const readonly = key === READONLY_KEY && req.method !== 'GET';
    if (readonly) return error(403, 'sem_permissao', 'Seu perfil não pode fazer isto.');

    if (!b) {
      if (req.method === 'GET') {
        const limit = Math.min(Number(url.searchParams.get('limit')) || 18, 100);
        const after = Number(url.searchParams.get('after')) || 0;
        const q = url.searchParams.get('q')?.toLowerCase();
        const filters = [...url.searchParams].filter(([k]) => !['limit', 'after', 'q'].includes(k));
        const all = list.map((r, i) => ({ r, seq: i + 1 })).filter(({ r }) => (!q || JSON.stringify(r).toLowerCase().includes(q)) && filters.every(([k, v]) => String(r[k]) === v));
        const page = all.filter(({ seq }) => seq > after).slice(0, limit + 1);
        const more = page.length > limit;
        const shown = more ? page.slice(0, limit) : page;
        return send(200, { items: shown.map(({ r }) => r), total: all.length, nextCursor: more ? shown[shown.length - 1].seq : null, pageSize: limit });
      }
      if (req.method === 'POST') {
        const rec = (body ?? {}) as Record<string, unknown>;
        const id = typeof rec.id === 'string' ? rec.id : `THI-${list.length + 1}`;
        if (list.some((r) => r.id === id)) return error(409, 'ja_existe', `Já existe ${a}/${id}.`);
        if (rec.invalid) return error(400, 'requisicao_invalida', 'O corpo precisa ser um objeto JSON.');
        const saved = { ...rec, id };
        list.push(saved);
        return send(201, saved);
      }
    } else {
      const at = list.findIndex((r) => r.id === decodeURIComponent(b));
      if (at < 0) return error(404, 'nao_encontrado', 'Registro não encontrado.');
      if (req.method === 'GET') return send(200, list[at]);
      if (req.method === 'PATCH') return send(200, (list[at] = { ...list[at], ...(body as object), id: list[at].id }));
      if (req.method === 'PUT') return send(200, (list[at] = { ...(body as object), id: list[at].id }));
      if (req.method === 'DELETE') { list.splice(at, 1); return send(200, { deleted: true, id: decodeURIComponent(b) }); }
    }
    return error(405, 'metodo_nao_permitido', 'Método não permitido.');
  });

  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;
  return {
    url: `http://127.0.0.1:${port}`,
    calls,
    data,
    rateLimit,
    close: () => new Promise<void>((resolve) => { server.closeAllConnections(); server.close(() => resolve()); }),
  };
}
