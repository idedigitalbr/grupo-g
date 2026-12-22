import { requireActor } from '@/lib/actor';
import { preflight, readJson, route } from '@/lib/http';
import { createRecord, listRecords } from '@/lib/records';

export const dynamic = 'force-dynamic';

type P = { collection: string };
const RESERVED = new Set(['limit', 'after', 'q']);

/** Lista a coleção ("Ver mais": 18 por vez; `after` é o `nextCursor` da resposta anterior). */
export const GET = route<P>(async ({ actor, params, url }) => {
  const where: Record<string, string> = {};
  for (const [k, v] of url.searchParams) if (!RESERVED.has(k)) where[k] = v;
  const limit = url.searchParams.get('limit');
  const after = url.searchParams.get('after');
  return listRecords(actor, params.collection, {
    limit: limit ? Number(limit) || undefined : undefined,
    after: after ? Number(after) || undefined : undefined,
    q: url.searchParams.get('q') ?? undefined,
    where,
  });
});

/** Cria um registro. O dono (e a loja, no caso do lojista) vêm de quem está logado. */
export const POST = route<P>(async ({ req, actor, params }) => createRecord(requireActor(actor), params.collection, await readJson(req)), { success: 201 });

export const OPTIONS = preflight;
