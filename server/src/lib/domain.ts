import { z } from 'zod';
import type { Prisma } from '@/generated/prisma/client';
import { db } from '@/lib/db';
import type { Actor } from '@/lib/actor';
import { scopeAllows } from '@/lib/apikeys';
import { ApiError, badRequest, forbidden, notFound } from '@/lib/errors';
import { audit } from '@/lib/audit';
import { can } from '@/lib/policy';
import { MAX_PAGE_SIZE, PAGE_SIZE, getRecord, listRecords, toApi, updateRecord, type ListOptions } from '@/lib/records';

/* Rotas de domínio: leituras prontas para as telas (loja, profissional, painel) e listas de administração. */

const unauthenticated = () => new ApiError(401, 'nao_autenticado', 'Entre com sua conta ou envie uma chave de acesso.');
const pageSize = (opts: { limit?: number }) => Math.min(Math.max(opts.limit ?? PAGE_SIZE, 1), MAX_PAGE_SIZE);

/** Vitrine de uma loja: a loja e o que ela publica (produtos, cupons e campanhas), cada lista com "Ver mais". */
export async function storeCatalog(actor: Actor | null, slug: string, opts: ListOptions) {
  const store = await getRecord(actor, 'stores', slug);
  const page = { limit: opts.limit, where: { store: slug } };
  const [products, coupons, campaigns] = await Promise.all(['products', 'coupons', 'campaigns'].map((c) => listRecords(actor, c, page)));
  return { store, products, coupons, campaigns };
}

/** Portfólio de um profissional: os projetos publicados pela conta ligada a ele. */
export async function professionalPortfolio(actor: Actor | null, slug: string, opts: ListOptions) {
  const professional = await getRecord(actor, 'professionals', slug);
  const limit = pageSize(opts);
  const owners = await db.user.findMany({ where: { professionalSlug: slug }, select: { id: true } });
  if (!owners.length || !can(actor, 'read', 'portfolioProjects')) return { professional, items: [], total: 0, nextCursor: null, pageSize: limit };
  // projetos publicados por qualquer conta do perfil, ou marcados com o perfil (professionalId)
  const where: Prisma.RecordWhereInput = {
    collection: 'portfolioProjects', deletedAt: null,
    OR: [{ ownerId: { in: owners.map((o) => o.id) } }, { data: { path: ['professionalId'], equals: slug } }],
  };
  const total = await db.record.count({ where });
  const rows = await db.record.findMany({ where: { ...where, ...(opts.after ? { seq: { gt: opts.after } } : {}) }, orderBy: { seq: 'asc' }, take: limit + 1 });
  const more = rows.length > limit;
  const page = more ? rows.slice(0, limit) : rows;
  return { professional, items: page.map(toApi), total, nextCursor: more ? page[page.length - 1].seq : null, pageSize: limit };
}

/** Marca uma notificação própria como lida. */
export async function markNotificationRead(actor: Actor, id: string) {
  return updateRecord(actor, 'notifications', id, { read: true }, 'merge');
}

/* ---------- administração (só papel ADMIN; a chave precisa ter o escopo) ---------- */

function requireAdmin(actor: Actor | null, collection: 'audit' | 'users'): Actor {
  if (!actor) throw unauthenticated();
  if (actor.role !== 'ADMIN' || !scopeAllows(actor.scopes, collection, 'read')) throw forbidden('Só a administração acessa esta lista.');
  return actor;
}

const adminQuery = z.object({
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).optional(),
  after: z.string().min(1).max(60).optional(),
  action: z.string().max(80).optional(),
  via: z.enum(['site', 'api', 'cli', 'mcp', 'sistema']).optional(),
  collection: z.string().max(80).optional(),
  actorId: z.string().max(80).optional(),
  role: z.enum(['CLIENTE', 'ARQUITETO', 'LOJISTA', 'PARCEIRO', 'COLABORADOR', 'ADMIN']).optional(),
  status: z.string().max(40).optional(),
  q: z.string().trim().max(80).optional(),
});

function parseAdminQuery(url: URL) {
  const parsed = adminQuery.safeParse(Object.fromEntries([...url.searchParams].filter(([, v]) => v !== '')));
  if (!parsed.success) throw badRequest('Parâmetros de consulta inválidos.', parsed.error.issues);
  return parsed.data;
}

/** Trilha de auditoria (mais recente primeiro). Cursor `after` = `nextCursor` da página anterior. */
export async function adminAudit(actor: Actor | null, url: URL) {
  requireAdmin(actor, 'audit');
  const q = parseAdminQuery(url);
  const limit = pageSize(q);
  const where: Prisma.AuditLogWhereInput = {
    ...(q.action ? { action: q.action } : {}),
    ...(q.via ? { via: q.via } : {}),
    ...(q.collection ? { collection: q.collection } : {}),
    ...(q.actorId ? { actorId: q.actorId } : {}),
  };
  const total = await db.auditLog.count({ where });
  const rows = await db.auditLog.findMany({ where, orderBy: [{ at: 'desc' }, { id: 'desc' }], take: limit + 1, ...(q.after ? { cursor: { id: q.after }, skip: 1 } : {}) });
  const more = rows.length > limit;
  const page = more ? rows.slice(0, limit) : rows;
  return { items: page, total, nextCursor: more ? page[page.length - 1].id : null, pageSize: limit };
}

/** Cadastro de contas (sem senha e sem dados de sessão). Filtros: role, status e q (busca por nome ou e-mail). */
export async function adminUsers(actor: Actor | null, url: URL) {
  requireAdmin(actor, 'users');
  const q = parseAdminQuery(url);
  const limit = pageSize(q);
  const where: Prisma.UserWhereInput = {
    ...(q.role ? { role: q.role } : {}),
    ...(q.status ? { status: q.status } : {}),
    ...(q.q ? { OR: [{ name: { contains: q.q, mode: 'insensitive' } }, { email: { contains: q.q, mode: 'insensitive' } }] } : {}),
  };
  const total = await db.user.count({ where });
  const rows = await db.user.findMany({
    where,
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    take: limit + 1,
    ...(q.after ? { cursor: { id: q.after }, skip: 1 } : {}),
    select: { id: true, name: true, email: true, role: true, status: true, storeSlug: true, professionalSlug: true, partnerSlug: true, employeeSlug: true, createdAt: true },
  });
  const more = rows.length > limit;
  const page = more ? rows.slice(0, limit) : rows;
  return { items: page, total, nextCursor: more ? page[page.length - 1].id : null, pageSize: limit };
}

const ROLE_VALUES = ['CLIENTE', 'ARQUITETO', 'LOJISTA', 'PARCEIRO', 'COLABORADOR', 'ADMIN'] as const;
const STATUS_VALUES = ['ativo', 'pendente', 'suspenso'] as const;
const userPatch = z
  .object({
    role: z.enum(ROLE_VALUES).optional(),
    status: z.enum(STATUS_VALUES).optional(),
    storeSlug: z.string().min(1).max(80).nullable().optional(),
    professionalSlug: z.string().min(1).max(80).nullable().optional(),
    partnerSlug: z.string().min(1).max(80).nullable().optional(),
    employeeSlug: z.string().min(1).max(80).nullable().optional(),
  })
  .strict();

/**
 * Muda papel, status e vínculos (loja, perfil público) de uma conta. Só administração e com escopo `users:update`.
 * A administração não rebaixa nem suspende a si mesma (evita ficar sem ninguém no comando).
 * Suspender encerra as sessões abertas da pessoa; as chaves de acesso deixam de valer pelo status.
 */
export async function adminUpdateUser(actor: Actor | null, id: string, body: unknown) {
  if (!actor) throw unauthenticated();
  if (actor.role !== 'ADMIN' || !scopeAllows(actor.scopes, 'users', 'update')) throw forbidden('Só a administração altera contas.');
  const parsed = userPatch.safeParse(body);
  if (!parsed.success) throw badRequest('Envie role, status, storeSlug, professionalSlug, partnerSlug ou employeeSlug válidos.', parsed.error.issues);
  const patch = parsed.data;
  if (!Object.keys(patch).length) throw badRequest('Nada para alterar.');
  const current = await db.user.findUnique({ where: { id } });
  if (!current) throw notFound('Conta');
  if (current.id === actor.id && ((patch.role && patch.role !== 'ADMIN') || (patch.status && patch.status !== 'ativo'))) {
    throw forbidden('A administração não pode rebaixar nem suspender a própria conta.');
  }
  if (patch.storeSlug && !(await db.record.findUnique({ where: { collection_key: { collection: 'stores', key: patch.storeSlug } } }))) throw badRequest('Loja não encontrada.');
  if (patch.partnerSlug && !(await db.record.findUnique({ where: { collection_key: { collection: 'partners', key: patch.partnerSlug } } }))) throw badRequest('Parceiro não encontrado.');
  if (patch.employeeSlug && !(await db.record.findUnique({ where: { collection_key: { collection: 'employees', key: patch.employeeSlug } } }))) throw badRequest('Cadastro de colaborador não encontrado.');
  const updated = await db.user.update({
    where: { id },
    data: patch,
    select: { id: true, name: true, email: true, role: true, status: true, storeSlug: true, professionalSlug: true, partnerSlug: true, employeeSlug: true, createdAt: true },
  });
  if (patch.status && patch.status !== 'ativo') await db.session.deleteMany({ where: { userId: id } });
  await audit({ actor, action: 'user.update', summary: `Alterou a conta ${updated.email}`, meta: { userId: id, de: { role: current.role, status: current.status }, para: patch } });
  return updated;
}

export { notFound };
