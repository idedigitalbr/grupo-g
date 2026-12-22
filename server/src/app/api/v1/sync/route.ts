import { z } from 'zod';
import { requireActor } from '@/lib/actor';
import { ApiError, badRequest } from '@/lib/errors';
import { preflight, readJson, route } from '@/lib/http';
import { deleteRecord, snapshot, upsertRecord } from '@/lib/records';

export const dynamic = 'force-dynamic';

const MAX_OPS = 500;
const opSchema = z.object({
  op: z.enum(['upsert', 'delete']),
  collection: z.string().min(1).max(60),
  id: z.string().min(1).max(120),
  data: z.record(z.string(), z.unknown()).optional(),
});
const bodySchema = z.object({ ops: z.array(opSchema).min(1).max(MAX_OPS) });

/** Hidratação do site: tudo o que quem está logado pode ver, por coleção. */
export const GET = route(async ({ actor }) => ({ collections: await snapshot(actor) }));

/**
 * Envio em lote do site: cada operação passa pelas mesmas permissões da API.
 * Uma operação que falha não impede as outras; o resultado vem por operação.
 */
export const POST = route(async ({ req, actor }) => {
  const me = requireActor(actor);
  const parsed = bodySchema.safeParse(await readJson(req));
  if (!parsed.success) throw badRequest(`Envie { "ops": [...] } com até ${MAX_OPS} operações.`, parsed.error.issues);
  const results: { collection: string; id: string; ok: boolean; status: number; code?: string; message?: string }[] = [];
  for (const o of parsed.data.ops) {
    try {
      if (o.op === 'delete') await deleteRecord(me, o.collection, o.id);
      else await upsertRecord(me, o.collection, o.id, o.data ?? {});
      results.push({ collection: o.collection, id: o.id, ok: true, status: 200 });
    } catch (e) {
      if (!(e instanceof ApiError)) throw e;
      results.push({ collection: o.collection, id: o.id, ok: false, status: e.status, code: e.code, message: e.message });
    }
  }
  return { results, failed: results.filter((r) => !r.ok).length };
});

export const OPTIONS = preflight;
