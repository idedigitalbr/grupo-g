import { AuthError, resolveActor, type Actor } from '@/lib/actor';
import { allowedOrigins, corsHeaders } from '@/lib/cors';
import { ApiError } from '@/lib/errors';
import { rateLimit } from '@/lib/ratelimit';

export const LIMIT_PER_MINUTE = { actor: 300, anonymous: 60 };

type Ctx<P> = { params: Promise<P> };
type Handler<P> = (args: { req: Request; actor: Actor | null; params: P; url: URL }) => Promise<unknown | Response>;

function clientIp(req: Request): string {
  return (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'local';
}

export function json(body: unknown, init: ResponseInit = {}, req?: Request): Response {
  const headers = new Headers(init.headers);
  headers.set('Content-Type', 'application/json; charset=utf-8');
  headers.set('Cache-Control', 'no-store');
  if (req) for (const [k, v] of Object.entries(corsHeaders(req.headers.get('origin')))) headers.set(k, v);
  return new Response(JSON.stringify(body), { ...init, headers });
}

/** Envolve uma rota: resolve quem chama, limita requisições, aplica CORS e padroniza erros em JSON. */
export function route<P = Record<string, never>>(handler: Handler<P>, options: { success?: number } = {}) {
  return async (req: Request, ctx?: Ctx<P>): Promise<Response> => {
    try {
      const actor = await resolveActor(req);
      /* Proteção contra CSRF: pedido que muda dados com sessão de cookie só vale vindo de uma origem autorizada. */
      const origin = req.headers.get('origin');
      const mutating = !['GET', 'HEAD', 'OPTIONS'].includes(req.method);
      if (actor && !actor.keyId && mutating && origin && !allowedOrigins().includes(origin)) {
        return json({ error: { code: 'origem_nao_autorizada', message: 'Origem não autorizada para esta sessão.' } }, { status: 403 }, req);
      }
      const who = actor ? `u:${actor.keyId ?? actor.id}` : `ip:${clientIp(req)}`;
      const rl = rateLimit(who, actor ? LIMIT_PER_MINUTE.actor : LIMIT_PER_MINUTE.anonymous);
      if (!rl.ok) {
        const wait = Math.ceil((rl.resetAt - Date.now()) / 1000);
        return json({ error: { code: 'limite_excedido', message: `Muitas requisições. Tente de novo em ${wait}s.` } }, { status: 429, headers: { 'Retry-After': String(wait) } }, req);
      }
      const params = (ctx ? await ctx.params : {}) as P;
      const result = await handler({ req, actor, params, url: new URL(req.url) });
      if (result instanceof Response) return result;
      return json(result, { status: options.success ?? 200 }, req);
    } catch (e) {
      if (e instanceof AuthError) return json({ error: { code: e.status === 401 ? 'nao_autenticado' : 'sem_permissao', message: e.message } }, { status: e.status }, req);
      if (e instanceof ApiError) return json({ error: { code: e.code, message: e.message, details: e.details } }, { status: e.status }, req);
      console.error('[api] erro inesperado', e);
      return json({ error: { code: 'erro_interno', message: 'Erro inesperado no servidor.' } }, { status: 500 }, req);
    }
  };
}

/** Resposta padrão para pré-voo CORS (OPTIONS). */
export function preflight(req: Request): Response {
  return new Response(null, { status: 204, headers: corsHeaders(req.headers.get('origin')) });
}

export async function readJson(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    throw new ApiError(400, 'json_invalido', 'O corpo da requisição não é um JSON válido.');
  }
}
