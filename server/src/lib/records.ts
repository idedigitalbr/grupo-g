import { randomBytes } from 'node:crypto';
import type { Prisma, Record as DbRecord } from '@/generated/prisma/client';
import { db } from '@/lib/db';
import type { Actor } from '@/lib/actor';
import { COLLECTIONS, isCollection } from '@/lib/collections';
import { can, readFilter } from '@/lib/policy';
import { ApiError, badRequest, forbidden, notFound } from '@/lib/errors';
import { audit } from '@/lib/audit';
import { afterCreate, afterUpdate } from '@/lib/flows';
import { storeEditInput } from '@/lib/onboarding';
import { sanitizeOwnerWrite } from '@/lib/profile';
import { EMPLOYEE_STATUSES, PARTNER_STATUSES } from '@/lib/approval';

export const PAGE_SIZE = 18;
export const MAX_PAGE_SIZE = 100;
const MAX_BODY_BYTES = 200_000;
const KEY_RE = /^[\w.@:-]{1,120}$/;

export type ApiRecord = Record<string, unknown> & { id: string; _meta: { ownerId: string | null; storeSlug: string | null; createdAt: string; updatedAt: string; verified?: boolean } };

export function toApi(r: DbRecord): ApiRecord {
  const data = (r.data && typeof r.data === 'object' && !Array.isArray(r.data) ? r.data : {}) as Record<string, unknown>;
  return { ...data, id: r.key, _meta: { ownerId: r.ownerId, storeSlug: r.storeSlug, createdAt: r.createdAt.toISOString(), updatedAt: r.updatedAt.toISOString() } };
}

/**
 * Selo "Verificado": loja ou arquiteto que tem uma conta real (usuário ativo ligado a ele no banco).
 * Calculado na hora, nunca guardado: quando alguém ganha uma conta o selo aparece sozinho.
 */
export async function withVerified<T extends ApiRecord>(items: T[], collection: string): Promise<T[]> {
  const column = collection === 'stores' ? 'storeSlug' : collection === 'professionals' ? 'professionalSlug' : null;
  if (!column || !items.length) return items;
  const users = await db.user.findMany({ where: { status: 'ativo', [column]: { not: null } }, select: { storeSlug: true, professionalSlug: true } });
  const slugs = new Set(users.map((user) => user[column]));
  return items.map((item) => ({ ...item, _meta: { ...item._meta, verified: slugs.has(item.id) } }));
}

function assertCollection(collection: string): void {
  if (!isCollection(collection)) throw new ApiError(404, 'colecao_desconhecida', `Coleção "${collection}" não existe.`);
}

/** Valida o corpo e separa o que é dado do que é controle (`id`, `_meta`). */
export function parseBody(body: unknown): { key: string | null; data: Record<string, unknown>; meta: { ownerId?: string | null; storeSlug?: string | null } } {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw badRequest('O corpo precisa ser um objeto JSON.');
  if (JSON.stringify(body).length > MAX_BODY_BYTES) throw new ApiError(413, 'corpo_grande', 'Registro grande demais (máximo 200 KB).');
  const { id, _meta, ...data } = body as Record<string, unknown>;
  if (id !== undefined && (typeof id !== 'string' || !KEY_RE.test(id))) throw badRequest('`id` deve ser texto com letras, números, ponto, traço ou arroba (até 120).');
  const meta = (_meta && typeof _meta === 'object' ? _meta : {}) as { ownerId?: string | null; storeSlug?: string | null };
  return { key: (id as string | undefined) ?? null, data, meta };
}

export function newKey(collection: string): string {
  const prefix = collection.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase() || 'REG';
  return `${prefix}-${randomBytes(4).toString('hex').toUpperCase()}`;
}

export type ListOptions = { limit?: number; after?: number; q?: string; where?: Record<string, string> };

export async function listRecords(actor: Actor | null, collection: string, opts: ListOptions = {}) {
  assertCollection(collection);
  const filter = readFilter(actor, collection);
  if (!filter) throw actor ? forbidden() : new ApiError(401, 'nao_autenticado', 'Entre com sua conta ou envie uma chave de acesso.');
  const limit = Math.min(Math.max(opts.limit ?? PAGE_SIZE, 1), MAX_PAGE_SIZE);
  const and: Prisma.RecordWhereInput[] = [filter, { collection, deletedAt: null }];
  if (opts.q) {
    const like = `%${opts.q.slice(0, 100).replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
    const hits = await db.$queryRaw<{ id: string }[]>`select id from record where collection = ${collection} and "deletedAt" is null and data::text ilike ${like}`;
    and.push({ id: { in: hits.map((h) => h.id) } });
  }
  for (const [field, value] of Object.entries(opts.where ?? {})) {
    if (/^[\w]+$/.test(field)) and.push({ data: { path: [field], equals: value } });
  }
  const where: Prisma.RecordWhereInput = { AND: and };
  const total = await db.record.count({ where });
  const rows = await db.record.findMany({ where: { AND: [where, ...(opts.after ? [{ seq: { gt: opts.after } }] : [])] }, orderBy: { seq: 'asc' }, take: limit + 1 });
  const more = rows.length > limit;
  const page = more ? rows.slice(0, limit) : rows;
  return { items: await withVerified(page.map(toApi), collection), total, nextCursor: more ? page[page.length - 1].seq : null, pageSize: limit };
}

async function find(collection: string, key: string): Promise<DbRecord | null> {
  const r = await db.record.findUnique({ where: { collection_key: { collection, key } } });
  return r && !r.deletedAt ? r : null;
}

export async function getRecord(actor: Actor | null, collection: string, key: string) {
  assertCollection(collection);
  const r = await find(collection, key);
  if (!r) {
    if (!can(actor, 'read', collection, null) && !actor) throw new ApiError(401, 'nao_autenticado', 'Entre com sua conta ou envie uma chave de acesso.');
    throw notFound();
  }
  if (!can(actor, 'read', collection, r)) throw notFound(); // não revela que existe
  return (await withVerified([toApi(r)], collection))[0];
}

/** Dono e loja do novo registro: quem cria é o dono; a loja vem do perfil (lojista) ou do campo de destino. */
function ownership(actor: Actor, collection: string, key: string, data: Record<string, unknown>, meta: { ownerId?: string | null; storeSlug?: string | null }) {
  const def = COLLECTIONS[collection];
  if (actor.role === 'ADMIN') {
    const target = def.storeField ? data[def.storeField] : undefined;
    return {
      ownerId: meta.ownerId === undefined ? null : meta.ownerId,
      storeSlug: meta.storeSlug ?? (collection === 'stores' ? key : typeof target === 'string' ? target : null),
    };
  }
  const target = def.storeField ? data[def.storeField] : undefined;
  const storeSlug = actor.role === 'LOJISTA' ? actor.storeSlug : typeof target === 'string' ? target : null;
  return { ownerId: actor.id, storeSlug };
}

async function assertOwnerExists(ownerId: string | null | undefined): Promise<void> {
  if (ownerId && !(await db.user.findUnique({ where: { id: ownerId }, select: { id: true } }))) throw badRequest('`_meta.ownerId` não é um usuário existente.');
}

export async function createRecord(actor: Actor, collection: string, body: unknown) {
  assertCollection(collection);
  const { key: given, data, meta } = parseBody(body);
  if (actor.role === 'ADMIN') await assertOwnerExists(meta.ownerId);
  const key = given ?? newKey(collection);
  const own = ownership(actor, collection, key, data, meta);
  if (!can(actor, 'create', collection, { ownerId: own.ownerId, storeSlug: own.storeSlug })) throw forbidden();
  if (actor.role === 'LOJISTA' && COLLECTIONS[collection].storeField) data[COLLECTIONS[collection].storeField as string] = actor.storeSlug;
  const checked = sanitizeOwnerWrite(actor, collection, data, null);
  if (checked) Object.assign(data, checked);
  const existing = await db.record.findUnique({ where: { collection_key: { collection, key } } });
  if (existing && !existing.deletedAt) throw new ApiError(409, 'ja_existe', `Já existe ${collection}/${key}.`);
  const saved = existing
    ? await db.record.update({ where: { id: existing.id }, data: { data: data as Prisma.InputJsonValue, ownerId: own.ownerId, storeSlug: own.storeSlug, deletedAt: null } })
    : await db.record.create({ data: { collection, key, data: data as Prisma.InputJsonValue, ownerId: own.ownerId, storeSlug: own.storeSlug } });
  await audit({ actor, action: 'create', collection, recordKey: key, summary: `Criou ${collection}/${key}` });
  await afterCreate(actor, collection, saved);
  return toApi(saved);
}

export async function updateRecord(actor: Actor, collection: string, key: string, body: unknown, mode: 'replace' | 'merge' = 'merge') {
  assertCollection(collection);
  const current = await find(collection, key);
  if (!current || !can(actor, 'read', collection, current)) throw notFound();
  if (!can(actor, 'update', collection, current)) throw forbidden();
  const parsedBody = parseBody(body);
  const { meta } = parsedBody;
  let data = parsedBody.data;
  if (actor.role === 'ADMIN') await assertOwnerExists(meta.ownerId);
  const base = (current.data && typeof current.data === 'object' && !Array.isArray(current.data) ? current.data : {}) as Record<string, unknown>;
  if (actor.role === 'ADMIN' && (collection === 'partners' || collection === 'employees') && data.status !== undefined) {
    const allowed: readonly string[] = collection === 'partners' ? PARTNER_STATUSES : EMPLOYEE_STATUSES;
    if (typeof data.status !== 'string' || !allowed.includes(data.status)) throw badRequest(`Situação inválida. Use: ${allowed.join(', ')}.`);
  }
  if (actor.role === 'LOJISTA' && collection === 'stores') {
    /* o lojista só altera campos de apresentação da própria loja, sempre por mesclagem (nota, pontos e status são da equipe G+) */
    const edit = storeEditInput.safeParse(data);
    if (!edit.success) throw badRequest(edit.error.issues[0]?.message ?? 'Confira os dados da loja.', edit.error.issues);
    data = edit.data;
    mode = 'merge';
  }
  /* o arquiteto só altera os campos de apresentação do próprio perfil e do próprio portfólio (profile.ts); no perfil, sempre por mesclagem */
  const checked = sanitizeOwnerWrite(actor, collection, data, base);
  if (checked && (collection === 'professionals' || collection === 'partners' || collection === 'employees')) mode = 'merge';
  const next = mode === 'merge' ? { ...base, ...(checked ?? data) } : checked ? { ...checked } : data;
  const storeField = COLLECTIONS[collection].storeField;
  if (actor.role !== 'ADMIN' && storeField && current.storeSlug) next[storeField] = current.storeSlug; // ninguém muda a loja do registro
  const patch: Prisma.RecordUpdateInput = { data: next as Prisma.InputJsonValue };
  if (actor.role === 'ADMIN') {
    if (meta.ownerId !== undefined) patch.owner = meta.ownerId ? { connect: { id: meta.ownerId } } : { disconnect: true };
    if (meta.storeSlug !== undefined) patch.storeSlug = meta.storeSlug;
  }
  const saved = await db.record.update({ where: { id: current.id }, data: patch });
  await afterUpdate(actor, collection, current, saved);
  await audit({ actor, action: 'update', collection, recordKey: key, summary: `Alterou ${collection}/${key}`, meta: { campos: Object.keys(data) } });
  return toApi(saved);
}

/** Cria ou substitui o registro `key` (usado pelo envio em lote do site). */
export async function upsertRecord(actor: Actor, collection: string, key: string, data: unknown) {
  assertCollection(collection);
  const body = { ...(data && typeof data === 'object' && !Array.isArray(data) ? (data as Record<string, unknown>) : {}), id: key };
  const existing = await db.record.findUnique({ where: { collection_key: { collection, key } } });
  if (existing && !existing.deletedAt) return updateRecord(actor, collection, key, body, 'replace');
  return createRecord(actor, collection, body);
}

/** Tudo o que o ator pode ler, por coleção (até `perCollection` registros cada): hidratação do site. */
export async function snapshot(actor: Actor | null, perCollection = 1000) {
  const out: Record<string, ApiRecord[]> = {};
  for (const name of Object.keys(COLLECTIONS)) {
    const filter = readFilter(actor, name);
    if (!filter) continue;
    const rows = await db.record.findMany({ where: { AND: [filter, { collection: name, deletedAt: null }] }, orderBy: { seq: 'asc' }, take: perCollection });
    out[name] = await withVerified(rows.map(toApi), name);
  }
  return out;
}

export async function deleteRecord(actor: Actor, collection: string, key: string): Promise<void> {
  assertCollection(collection);
  const current = await find(collection, key);
  if (!current || !can(actor, 'read', collection, current)) throw notFound();
  if (!can(actor, 'delete', collection, current)) throw forbidden();
  await db.record.update({ where: { id: current.id }, data: { deletedAt: new Date() } });
  await audit({ actor, action: 'delete', collection, recordKey: key, summary: `Apagou ${collection}/${key}` });
}
