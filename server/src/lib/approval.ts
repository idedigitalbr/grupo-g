import type { Role } from '@/generated/prisma/client';
import { db } from '@/lib/db';

/*
 * Aprovação de parceiros e colaboradores (decisão de 23/12/2026).
 *
 * Parceiro e colaborador se cadastram sozinhos (passo a passo do primeiro acesso), mas o cadastro nasce "Em análise":
 * a equipe G+ (administração) aprova ou recusa. Enquanto não está aprovado, o servidor só deixa a pessoa ver e
 * corrigir o próprio cadastro (policy.ts). O estado vive no registro do cadastro (coleções `partners` e `employees`),
 * e só a administração consegue mudar o `status` (o dono só edita os campos de apresentação, ver profile.ts).
 */

export const PENDING_STATUS = 'Em análise';
/** "Pendente" é o texto antigo dos parceiros cadastrados pela própria administração no painel de demonstração. */
export const PARTNER_STATUSES = ['Em análise', 'Pendente', 'Ativo', 'Recusado', 'Suspenso'] as const;
export const EMPLOYEE_STATUSES = ['Em análise', 'Aprovado', 'Recusado', 'Suspenso'] as const;
export const APPROVED_STATUS: Partial<Record<Role, string>> = { PARCEIRO: 'Ativo', COLABORADOR: 'Aprovado' };

/** Coleção do cadastro de cada papel que passa por aprovação. */
export const APPROVAL_COLLECTION: Partial<Record<Role, 'partners' | 'employees'>> = { PARCEIRO: 'partners', COLABORADOR: 'employees' };

/** Coleções que quem espera aprovação ainda pode usar: o próprio cadastro e o que é pessoal de qualquer conta. */
export const PENDING_ALLOWED = new Set(['partners', 'employees', 'notifications', 'supportRequests', 'privacyRequests', 'corrections', '_state']);

export type ApprovalInfo = { status: string; approved: boolean };

/** Situação do cadastro de um parceiro ou colaborador. `null` para os demais papéis ou quando ainda não há cadastro. */
export async function approvalOf(user: { role: Role; partnerSlug?: string | null; employeeSlug?: string | null }): Promise<ApprovalInfo | null> {
  const collection = APPROVAL_COLLECTION[user.role];
  const key = user.role === 'PARCEIRO' ? user.partnerSlug : user.role === 'COLABORADOR' ? user.employeeSlug : null;
  if (!collection || !key) return null;
  const record = await db.record.findUnique({ where: { collection_key: { collection, key } }, select: { data: true, deletedAt: true } });
  if (!record || record.deletedAt) return { status: 'Sem cadastro', approved: false };
  const raw = record.data && typeof record.data === 'object' && !Array.isArray(record.data) ? (record.data as Record<string, unknown>).status : undefined;
  const status = typeof raw === 'string' ? raw : PENDING_STATUS;
  return { status, approved: status === APPROVED_STATUS[user.role] };
}
