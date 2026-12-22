import { z } from 'zod';
import { ApiError, badRequest } from '@/lib/errors';
import { MAX_PAGE_SIZE, createRecord, deleteRecord, updateRecord, type ListOptions } from '@/lib/records';
import type { Actor } from '@/lib/actor';

/* Esquemas e utilitários compartilhados pelas rotas /api/v1 (a especificação OpenAPI nasce dos mesmos esquemas). */

const RESERVED = new Set(['limit', 'after', 'q']);
const FIELD_RE = /^\w{1,60}$/;
const MAX_FILTERS = 10;

const listSchema = z.object({
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).optional(),
  after: z.coerce.number().int().min(0).optional(),
  q: z.string().trim().min(1).max(200).optional(),
});

/** Lê `?limit&after&q` e, para o resto, filtros de igualdade (`?status=Ativo&store=bontempo`). */
export function parseListQuery(url: URL): ListOptions {
  const raw: Record<string, string> = {};
  const where: Record<string, string> = {};
  for (const [name, value] of url.searchParams) {
    if (RESERVED.has(name)) {
      if (value !== '') raw[name] = value;
      continue;
    }
    if (!FIELD_RE.test(name)) throw badRequest(`Filtro inválido: "${name}". Use só letras, números e _.`);
    where[name] = value;
  }
  if (Object.keys(where).length > MAX_FILTERS) throw badRequest(`No máximo ${MAX_FILTERS} filtros por consulta.`);
  const parsed = listSchema.safeParse(raw);
  if (!parsed.success) throw badRequest('Parâmetros de consulta inválidos.', parsed.error.issues);
  return { ...parsed.data, where };
}

/* ---------- envio em lote (/api/v1/sync) ---------- */

export const MAX_SYNC_OPERATIONS = 500;

const idSchema = z.string().regex(/^[\w.@:-]{1,120}$/);
const dataSchema = z.record(z.string(), z.unknown());

export const syncOperationSchema = z.discriminatedUnion('op', [
  z.object({ op: z.literal('upsert'), collection: z.string(), id: idSchema, data: dataSchema }),
  z.object({ op: z.literal('create'), collection: z.string(), id: idSchema.optional(), data: dataSchema }),
  z.object({ op: z.literal('update'), collection: z.string(), id: idSchema, data: dataSchema }),
  z.object({ op: z.literal('delete'), collection: z.string(), id: idSchema }),
]);

export const syncRequestSchema = z
  .object({
    operations: z.array(syncOperationSchema).max(MAX_SYNC_OPERATIONS).optional(),
    collections: z.record(z.string(), z.array(z.looseObject({ id: idSchema }))).optional(),
  })
  .refine((v) => v.operations || v.collections, { message: 'Envie `operations` ou `collections`.' });

export type SyncOperation = z.infer<typeof syncOperationSchema>;
export type SyncRequest = z.infer<typeof syncRequestSchema>;

export type SyncResult =
  | { index: number; ok: true; op: string; collection: string; id: string; status: number }
  | { index: number; ok: false; op: string; collection: string; id: string | null; status: number; error: { code: string; message: string } };

/** Cria o registro ou, se já existe, substitui o conteúdo. Cada perfil só consegue o que `can()` permite. */
async function upsert(actor: Actor, collection: string, id: string, data: Record<string, unknown>): Promise<number> {
  try {
    await updateRecord(actor, collection, id, data, 'replace');
    return 200;
  } catch (e) {
    if (e instanceof ApiError && e.status === 404 && e.code === 'nao_encontrado') {
      await createRecord(actor, collection, { ...data, id });
      return 201;
    }
    throw e;
  }
}

async function runOperation(actor: Actor, op: SyncOperation): Promise<{ id: string; status: number }> {
  switch (op.op) {
    case 'upsert':
      return { id: op.id, status: await upsert(actor, op.collection, op.id, op.data) };
    case 'create': {
      const created = await createRecord(actor, op.collection, op.id ? { ...op.data, id: op.id } : op.data);
      return { id: created.id, status: 201 };
    }
    case 'update':
      await updateRecord(actor, op.collection, op.id, op.data, 'merge');
      return { id: op.id, status: 200 };
    case 'delete':
      await deleteRecord(actor, op.collection, op.id);
      return { id: op.id, status: 200 };
  }
}

/** Executa as operações em ordem. Não é transação: cada operação tem o seu resultado e uma falha não derruba as outras. */
export async function runSync(actor: Actor, request: SyncRequest): Promise<{ results: SyncResult[]; summary: { total: number; ok: number; failed: number } }> {
  const ops: SyncOperation[] = [...(request.operations ?? [])];
  for (const [collection, items] of Object.entries(request.collections ?? {})) {
    for (const { id, ...data } of items) ops.push({ op: 'upsert', collection, id, data });
  }
  if (ops.length > MAX_SYNC_OPERATIONS) throw badRequest(`Máximo de ${MAX_SYNC_OPERATIONS} operações por envio.`);

  const results: SyncResult[] = [];
  for (const [index, op] of ops.entries()) {
    try {
      const done = await runOperation(actor, op);
      results.push({ index, ok: true, op: op.op, collection: op.collection, id: done.id, status: done.status });
    } catch (e) {
      if (!(e instanceof ApiError)) {
        console.error('[sync] erro inesperado', e);
        results.push({ index, ok: false, op: op.op, collection: op.collection, id: 'id' in op ? (op.id ?? null) : null, status: 500, error: { code: 'erro_interno', message: 'Erro inesperado.' } });
        continue;
      }
      results.push({ index, ok: false, op: op.op, collection: op.collection, id: 'id' in op ? (op.id ?? null) : null, status: e.status, error: { code: e.code, message: e.message } });
    }
  }
  const ok = results.filter((r) => r.ok).length;
  return { results, summary: { total: results.length, ok, failed: results.length - ok } };
}
