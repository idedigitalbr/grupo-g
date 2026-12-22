import { db } from '@/lib/db';
import { auth } from '@/lib/auth';
import { KEY_PREFIX, hashKey } from '@/lib/apikeys';
import type { Role } from '@/generated/prisma/client';

export type Via = 'site' | 'api' | 'cli' | 'mcp' | 'sistema';

/** Quem está fazendo a chamada. `null` = visitante sem login. */
export type Actor = {
  id: string;
  role: Role;
  name: string;
  email: string;
  storeSlug: string | null;
  professionalSlug: string | null;
  /** vazio = tudo o que o perfil pode */
  scopes: string[];
  keyId: string | null;
  via: Via;
};

export class AuthError extends Error {
  constructor(public status: 401 | 403, message: string) {
    super(message);
  }
}

function toActor(user: { id: string; role: Role; name: string; email: string; storeSlug: string | null; professionalSlug: string | null }, extra: Pick<Actor, 'scopes' | 'keyId' | 'via'>): Actor {
  return { id: user.id, role: user.role, name: user.name, email: user.email, storeSlug: user.storeSlug, professionalSlug: user.professionalSlug, ...extra };
}

/** Resolve o ator por chave de acesso (`Authorization: Bearer gplus_...`) ou por sessão (cookie). */
export async function resolveActor(req: Request): Promise<Actor | null> {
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
  return toActor(user, { scopes: [], keyId: null, via: 'site' });
}

export function requireActor(actor: Actor | null): Actor {
  if (!actor) throw new AuthError(401, 'Entre com sua conta ou envie uma chave de acesso.');
  return actor;
}
