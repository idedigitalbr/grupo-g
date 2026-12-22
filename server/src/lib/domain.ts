import { z } from 'zod';
import type { Prisma } from '@/generated/prisma/client';
import { db } from '@/lib/db';
import type { Actor } from '@/lib/actor';
import { scopeAllows } from '@/lib/apikeys';
import { COLLECTIONS } from '@/lib/collections';
import { ApiError, badRequest, forbidden, notFound } from '@/lib/errors';
import { can, readFilter, readableCollections } from '@/lib/policy';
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
  const owner = await db.user.findFirst({ where: { professionalSlug: slug }, select: { id: true } });
  if (!owner || !can(actor, 'read', 'portfolioProjects')) return { professional, items: [], total: 0, nextCursor: null, pageSize: limit };
  const where: Prisma.RecordWhereInput = { collection: 'portfolioProjects', deletedAt: null, ownerId: owner.id };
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

/** Resumo do painel do perfil: quanto há em cada coleção que o perfil lê, mais o que está pendente. */
export async function dashboard(actor: Actor) {
  const names = readableCollections(actor).filter((c) => c !== '_state');
  const base = (collection: string): Prisma.RecordWhereInput[] => [{ collection, deletedAt: null }, readFilter(actor, collection) ?? { id: '' }];
  const counts = Object.fromEntries(await Promise.all(names.map(async (c) => [c, await db.record.count({ where: { AND: base(c) } })] as const)));
  const flagged = async (collection: string, field: string, value: boolean) =>
    names.includes(collection) ? db.record.count({ where: { AND: [...base(collection), { data: { path: [field], equals: value } }] } }) : 0;
  return {
    role: actor.role,
    name: actor.name,
    storeSlug: actor.storeSlug,
    professionalSlug: actor.professionalSlug,
    counts,
    pending: { unreadNotifications: await flagged('notifications', 'read', false), unreadConversations: await flagged('conversations', 'unread', true) },
  };
}

/** Descrição das coleções que o perfil enxerga (nome, rótulo e o que pode fazer). */
export function describeCollections(actor: Actor | null) {
  return readableCollections(actor).map((name) => ({
    name,
    label: COLLECTIONS[name].label,
    public: COLLECTIONS[name].read === 'public',
    create: can(actor, 'create', name),
    update: can(actor, 'update', name),
    delete: can(actor, 'delete', name),
  }));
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

/** Cadastro de contas (sem senha e sem dados de sessão). */
export async function adminUsers(actor: Actor | null, url: URL) {
  requireAdmin(actor, 'users');
  const q = parseAdminQuery(url);
  const limit = pageSize(q);
  const where: Prisma.UserWhereInput = { ...(q.role ? { role: q.role } : {}), ...(q.status ? { status: q.status } : {}) };
  const total = await db.user.count({ where });
  const rows = await db.user.findMany({
    where,
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    take: limit + 1,
    ...(q.after ? { cursor: { id: q.after }, skip: 1 } : {}),
    select: { id: true, name: true, email: true, role: true, status: true, storeSlug: true, professionalSlug: true, createdAt: true },
  });
  const more = rows.length > limit;
  const page = more ? rows.slice(0, limit) : rows;
  return { items: page, total, nextCursor: more ? page[page.length - 1].id : null, pageSize: limit };
}

export { notFound };
