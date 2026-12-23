import { db } from '@/lib/db';
import type { Actor } from '@/lib/actor';
import type { Role } from '@/generated/prisma/client';
import { approvalOf } from '@/lib/approval';

export async function actorByEmail(email: string, extra: Partial<Actor> = {}): Promise<Actor> {
  const u = await db.user.findUniqueOrThrow({ where: { email } });
  const approval = await approvalOf(u); // como resolveActor: só parceiro e colaborador têm situação de aprovação
  return { id: u.id, role: u.role, name: u.name, email: u.email, storeSlug: u.storeSlug, professionalSlug: u.professionalSlug, partnerSlug: u.partnerSlug, employeeSlug: u.employeeSlug, ...(approval ? { approval } : {}), scopes: [], keyId: null, via: 'api', ...extra };
}

/** Cria um usuário extra (sem senha) para testar isolamento entre pessoas do mesmo perfil. */
export async function extraUser(email: string, role: Role, storeSlug: string | null = null, professionalSlug: string | null = null): Promise<Actor> {
  const u = await db.user.upsert({
    where: { email },
    create: { id: `test-${email}`, email, name: email, role, storeSlug, professionalSlug, status: 'ativo', emailVerified: true },
    update: { role, storeSlug, professionalSlug },
  });
  const approval = await approvalOf(u);
  return { id: u.id, role: u.role, name: u.name, email: u.email, storeSlug: u.storeSlug, professionalSlug: u.professionalSlug, partnerSlug: u.partnerSlug, employeeSlug: u.employeeSlug, ...(approval ? { approval } : {}), scopes: [], keyId: null, via: 'api' };
}

export function req(path: string, init: RequestInit & { key?: string } = {}): Request {
  const headers = new Headers(init.headers);
  if (init.key) headers.set('authorization', `Bearer ${init.key}`);
  if (init.body && !headers.has('content-type')) headers.set('content-type', 'application/json');
  return new Request(`http://localhost:3100${path}`, { ...init, headers });
}
