import { createHash, randomBytes } from 'node:crypto';
import { db } from '@/lib/db';

export const KEY_PREFIX = 'gplus_';

export type KeyAction = 'read' | 'create' | 'update' | 'delete';

export function hashKey(raw: string): string {
  return createHash('sha256').update(raw).digest('hex');
}

/** Gera um valor novo: `gplus_` + 32 bytes aleatórios em base64url. Só é mostrado uma vez. */
export function generateKeyValue(): string {
  return `${KEY_PREFIX}${randomBytes(32).toString('base64url')}`;
}

/** Aceita escopos como `projects:read`, `projects:write` (criar, editar, apagar), `*:read` ou `*:*`. */
export function scopeAllows(scopes: string[], collection: string, action: KeyAction): boolean {
  if (!scopes.length) return true;
  return scopes.some((scope) => {
    const [col, act] = scope.split(':');
    if (col !== '*' && col !== collection) return false;
    if (act === '*') return true;
    if (act === 'write') return action !== 'read';
    return act === action;
  });
}

export function validScope(scope: string): boolean {
  return /^(\*|[A-Za-z_]+):(read|write|create|update|delete|\*)$/.test(scope);
}

export async function createApiKey(input: { userId: string; name: string; scopes?: string[]; expiresAt?: Date | null }) {
  const raw = generateKeyValue();
  const scopes = input.scopes ?? [];
  if (!scopes.every(validScope)) throw new Error('Escopo inválido. Use colecao:read, colecao:write, *:read ou *:*.');
  const key = await db.apiKey.create({
    data: { userId: input.userId, name: input.name, prefix: raw.slice(0, KEY_PREFIX.length + 6), hash: hashKey(raw), scopes, expiresAt: input.expiresAt ?? null },
  });
  return { key: raw, id: key.id, prefix: key.prefix, name: key.name, scopes: key.scopes, expiresAt: key.expiresAt, createdAt: key.createdAt };
}

export async function listApiKeys(userId: string) {
  const keys = await db.apiKey.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } });
  return keys.map((k) => ({
    id: k.id, name: k.name, prefix: k.prefix, scopes: k.scopes, expiresAt: k.expiresAt, lastUsedAt: k.lastUsedAt,
    revokedAt: k.revokedAt, createdAt: k.createdAt,
  }));
}

export async function revokeApiKey(userId: string, id: string, isAdmin = false): Promise<boolean> {
  const found = await db.apiKey.findUnique({ where: { id } });
  if (!found || (!isAdmin && found.userId !== userId)) return false;
  if (!found.revokedAt) await db.apiKey.update({ where: { id }, data: { revokedAt: new Date() } });
  return true;
}
