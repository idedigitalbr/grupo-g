import { db } from '@/lib/db';
import { auth } from '@/lib/auth';
import { KEY_PREFIX, hashKey } from '@/lib/apikeys';
import { IMPERSONATION_COOKIE, hashImpersonationToken, readCookie } from '@/lib/impersonation';
import type { Role } from '@/generated/prisma/client';
import { approvalOf, type ApprovalInfo } from '@/lib/approval';

export type Via = 'site' | 'api' | 'cli' | 'mcp' | 'sistema';

/** Quem está fazendo a chamada. `null` = visitante sem login. */
export type Actor = {
  id: string;
  role: Role;
  name: string;
  email: string;
  storeSlug: string | null;
  professionalSlug: string | null;
  /** parceiro: cadastro do estabelecimento; colaborador: cadastro e vínculo (coleções partners e employees) */
  partnerSlug?: string | null;
  employeeSlug?: string | null;
  /** Parceiro e colaborador: situação do cadastro na aprovação da equipe G+. Ausente nos demais papéis. */
  approval?: ApprovalInfo | null;
  /** vazio = tudo o que o perfil pode */
  scopes: string[];
  keyId: string | null;
  via: Via;
  /** Preenchido quando a administração está vendo o painel desta pessoa ("entrar como"). Em quem está logado de verdade. */
  impersonatedBy?: { id: string; name: string; email: string; sessionId: string; impersonationId: string } | null;
};

export class AuthError extends Error {
  constructor(public status: 401 | 403, message: string) {
    super(message);
  }
}

function toActor(user: { id: string; role: Role; name: string; email: string; storeSlug: string | null; professionalSlug: string | null; partnerSlug: string | null; employeeSlug: string | null }, extra: Pick<Actor, 'scopes' | 'keyId' | 'via'> & Partial<Pick<Actor, 'impersonatedBy'>>): Actor {
  return { id: user.id, role: user.role, name: user.name, email: user.email, storeSlug: user.storeSlug, professionalSlug: user.professionalSlug, partnerSlug: user.partnerSlug, employeeSlug: user.employeeSlug, ...extra };
}

/** Resolve o ator por chave de acesso (`Authorization: Bearer gplus_...`) ou por sessão (cookie). */
export async function resolveActor(req: Request): Promise<Actor | null> {
  const actor = await resolveBaseActor(req);
  /* parceiro e colaborador: a situação da aprovação vem do cadastro, a cada chamada (aprovar ou recusar vale na hora) */
  if (actor && (actor.role === 'PARCEIRO' || actor.role === 'COLABORADOR')) actor.approval = await approvalOf(actor);
  return actor;
}

async function resolveBaseActor(req: Request): Promise<Actor | null> {
  const header = req.headers.get('authorization') ?? '';
  const bearer = /^Bearer\s+(\S+)$/i.exec(header)?.[1];
  if (bearer) {
    if (!bearer.startsWith(KEY_PREFIX)) throw new AuthError(401, 'Chave de acesso inválida.');
    const key = await db.apiKey.findUnique({ where: { hash: hashKey(bearer) }, include: { user: true } });
    if (!key || key.revokedAt) throw new AuthError(401, 'Chave de acesso inválida ou revogada.');
    if (key.expiresAt && key.expiresAt.getTime() < Date.now()) throw new AuthError(401, 'Chave de acesso expirada.');
    if (key.user.status !== 'ativo') throw new AuthError(403, 'Conta sem acesso (status diferente de ativo).');
    void db.apiKey.update({ where: { id: key.id }, data: { lastUsedAt: new Date() } }).catch(() => undefined);
    const hinted = req.headers.get('x-gplus-via');
    const via: Via = hinted === 'cli' || hinted === 'mcp' ? hinted : 'api';
    return toActor(key.user, { scopes: key.scopes, keyId: key.id, via });
  }
  const session = await auth.api.getSession({ headers: req.headers });
  if (!session) return null;
  const user = await db.user.findUnique({ where: { id: session.user.id } });
  if (!user || user.status !== 'ativo') return null;
  const own = toActor(user, { scopes: [], keyId: null, via: 'site' });
  return (await impersonatedActor(req, user, session.session.id)) ?? own;
}

/**
 * "Entrar como": só vale para uma administração ativa, com a mesma sessão que iniciou o acesso, dentro do prazo,
 * e só para uma conta ativa que não seja administração. Qualquer falha cai no ator da própria administração (nunca escala).
 */
async function impersonatedActor(req: Request, admin: { id: string; role: Role; name: string; email: string }, sessionId: string): Promise<Actor | null> {
  const token = readCookie(req.headers.get('cookie'), IMPERSONATION_COOKIE);
  if (!token || admin.role !== 'ADMIN') return null;
  const row = await db.impersonation.findUnique({ where: { tokenHash: hashImpersonationToken(token) } });
  if (!row || row.endedAt || row.expiresAt.getTime() < Date.now() || row.adminId !== admin.id || row.sessionId !== sessionId) return null;
  const target = await db.user.findUnique({ where: { id: row.targetId } });
  if (!target || target.status !== 'ativo' || target.role === 'ADMIN' || target.id === admin.id) return null;
  return toActor(target, { scopes: [], keyId: null, via: 'site', impersonatedBy: { id: admin.id, name: admin.name, email: admin.email, sessionId, impersonationId: row.id } });
}

export function requireActor(actor: Actor | null): Actor {
  if (!actor) throw new AuthError(401, 'Entre com sua conta ou envie uma chave de acesso.');
  return actor;
}
