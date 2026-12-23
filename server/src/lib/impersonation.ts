import { createHash, randomBytes } from 'node:crypto';
import { db } from '@/lib/db';
import { audit } from '@/lib/audit';
import type { Actor } from '@/lib/actor';
import { ApiError, badRequest, forbidden, notFound } from '@/lib/errors';
import { allowedOrigins } from '@/lib/cors';

/**
 * "Entrar como" (como os plugins de WordPress que trocam de usuário): a administração abre o painel de outra pessoa.
 *
 * Como funciona e por que é seguro:
 *  - quem decide é o SERVIDOR: só o papel ADMIN, com a sessão do site (nunca chave de acesso), inicia o acesso;
 *  - a sessão da administração não é trocada nem apagada. Um cookie próprio (httpOnly) aponta para um registro
 *    guardado no banco, preso à sessão e ao usuário da administração; sair, expirar ou encerrar volta ao admin;
 *  - não dá para entrar como outra administração, como a si mesma, nem como conta que não esteja ativa;
 *  - enquanto vale, o ator é a pessoa vista (com o papel e os limites dela), então nada de admin vaza para o painel dela;
 *  - início e fim ficam na auditoria (quem, quem foi visto e quando) e as ações feitas no meio levam a marca da administração.
 */

export const IMPERSONATION_COOKIE = 'gplus_imp';
export const IMPERSONATION_TTL_MS = 2 * 60 * 60 * 1000;

export function hashImpersonationToken(raw: string): string {
  return createHash('sha256').update(raw).digest('hex');
}

/** Lê um cookie do cabeçalho `Cookie`. */
export function readCookie(header: string | null, name: string): string | null {
  if (!header) return null;
  for (const part of header.split(';')) {
    const index = part.indexOf('=');
    if (index > 0 && part.slice(0, index).trim() === name) return decodeURIComponent(part.slice(index + 1).trim());
  }
  return null;
}

/** O cookie só ganha "Secure" quando o endereço público da API é https (em http puro o navegador o descartaria). */
function secure(): boolean {
  return process.env.NODE_ENV === 'production' && (process.env.BETTER_AUTH_URL ?? '').startsWith('https://');
}

/** Mesmos atributos do cookie de login (Better Auth): httpOnly, SameSite=Lax e Secure só com https. */
function cookieHeader(value: string, maxAgeSeconds: number): string {
  return `${IMPERSONATION_COOKIE}=${encodeURIComponent(value)}; Path=/; HttpOnly; Max-Age=${maxAgeSeconds}; SameSite=Lax${secure() ? '; Secure' : ''}`;
}

export function impersonationCookie(token: string): string {
  return cookieHeader(token, Math.floor(IMPERSONATION_TTL_MS / 1000));
}
export const clearImpersonationCookie = (): string => cookieHeader('', 0);

/** Origem do pedido precisa ser do nosso site (reforço do CSRF para esta ação sensível; sem Origin, só chamadas de servidor/teste). */
function checkOrigin(req: Request) {
  const origin = req.headers.get('origin');
  if (origin && !allowedOrigins().includes(origin)) throw new ApiError(403, 'origem_nao_autorizada', 'Origem não autorizada para esta sessão.');
}

/** Inicia o acesso ao painel de `userId`. Devolve o token do cookie (só aqui, uma vez) e a pessoa vista. */
export async function startImpersonation(actor: Actor | null, req: Request, userId: unknown) {
  if (!actor) throw new ApiError(401, 'nao_autenticado', 'Entre com sua conta.');
  if (actor.role !== 'ADMIN' || actor.impersonatedBy) throw forbidden('Só a administração entra no painel de outra pessoa.');
  if (actor.keyId || actor.via !== 'site') throw forbidden('Entrar como outra pessoa só é possível pelo site, com a sessão da administração.');
  checkOrigin(req);
  if (typeof userId !== 'string' || !userId || userId.length > 100) throw badRequest('Envie o userId da pessoa.');
  if (userId === actor.id) throw forbidden('Você já está na sua própria conta.');
  const target = await db.user.findUnique({ where: { id: userId }, select: { id: true, name: true, email: true, role: true, status: true, storeSlug: true, professionalSlug: true } });
  if (!target) throw notFound('Conta');
  if (target.role === 'ADMIN') throw forbidden('Não é possível entrar como outra administração.');
  if (target.status !== 'ativo') throw forbidden('A conta não está ativa.');
  const sessionId = await currentSessionId(req);
  if (!sessionId) throw new ApiError(401, 'nao_autenticado', 'Entre com sua conta.');

  const token = randomBytes(32).toString('base64url');
  const row = await db.impersonation.create({
    data: { tokenHash: hashImpersonationToken(token), adminId: actor.id, targetId: target.id, sessionId, expiresAt: new Date(Date.now() + IMPERSONATION_TTL_MS) },
  });
  await audit({
    actor,
    action: 'impersonate.start',
    collection: 'users',
    recordKey: target.id,
    summary: `${actor.name} entrou no painel de ${target.name} (${target.email}, ${target.role})`,
    meta: { targetId: target.id, targetRole: target.role, impersonationId: row.id },
  });
  return { token, target };
}

/** Encerra o acesso: o cookie some e a administração volta a ser ela mesma. `actor` é a pessoa vista. */
export async function stopImpersonation(actor: Actor | null, req: Request) {
  if (!actor) throw new ApiError(401, 'nao_autenticado', 'Entre com sua conta.');
  const by = actor.impersonatedBy;
  if (!by) throw badRequest('Você não está vendo o painel de outra pessoa.');
  checkOrigin(req);
  await db.impersonation.update({ where: { id: by.impersonationId }, data: { endedAt: new Date() } });
  await audit({
    actor: { ...actor, id: by.id, role: 'ADMIN', name: by.name, email: by.email, impersonatedBy: null },
    action: 'impersonate.stop',
    collection: 'users',
    recordKey: actor.id,
    summary: `${by.name} voltou à própria conta (estava no painel de ${actor.name})`,
    meta: { targetId: actor.id, impersonationId: by.impersonationId },
  });
}

async function currentSessionId(req: Request): Promise<string | null> {
  const { auth } = await import('@/lib/auth');
  const session = await auth.api.getSession({ headers: req.headers });
  return session?.session.id ?? null;
}
