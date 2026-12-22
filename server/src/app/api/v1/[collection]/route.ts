import { requireActor } from '@/lib/actor';
import { preflight, readJson, route } from '@/lib/http';
import { parseListQuery } from '@/lib/query';
import { createRecord, listRecords } from '@/lib/records';

export const dynamic = 'force-dynamic';

type P = { collection: string };

/** Lista a coleção ("Ver mais": 18 por vez; `after` é o `nextCursor` da resposta anterior). */
export const GET = route<P>(async ({ actor, params, url }) => listRecords(actor, params.collection, parseListQuery(url)));

/** Cria um registro. O dono (e a loja, no caso do lojista) vêm de quem está logado. */
export const POST = route<P>(async ({ req, actor, params }) => createRecord(requireActor(actor), params.collection, await readJson(req)), { success: 201 });

export const OPTIONS = preflight;
