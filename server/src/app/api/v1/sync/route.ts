import { requireActor } from '@/lib/actor';
import { runSync, syncRequestSchema } from '@/lib/api-v1';
import { badRequest } from '@/lib/errors';
import { preflight, readJson, route } from '@/lib/http';

export const dynamic = 'force-dynamic';

/**
 * Envio em lote (até 500 operações): `{ operations: [{ op, collection, id?, data? }] }`
 * ou `{ collections: { projects: [{ id, ... }] } }` (cada item vira "criar ou substituir").
 * Responde 200 com o resultado de cada operação; uma falha não desfaz as outras.
 */
export const POST = route(async ({ req, actor }) => {
  const me = requireActor(actor);
  const parsed = syncRequestSchema.safeParse(await readJson(req));
  if (!parsed.success) throw badRequest('Corpo inválido.', parsed.error.issues);
  return runSync(me, parsed.data);
});

export const OPTIONS = preflight;
