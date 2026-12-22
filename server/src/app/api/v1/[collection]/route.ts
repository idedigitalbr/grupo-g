import { requireActor } from '@/lib/actor';
import { parseListQuery } from '@/lib/api-v1';
import { preflight, readJson, route } from '@/lib/http';
import { createRecord, listRecords } from '@/lib/records';

export const dynamic = 'force-dynamic';

type P = { collection: string };

/** Lista uma coleção: `?limit` (18 por padrão, máx. 100), `?after` (cursor), `?q` (busca) e filtros `?campo=valor`. */
export const GET = route<P>(async ({ actor, params, url }) => listRecords(actor, params.collection, parseListQuery(url)));

/** Cria um registro (201). O corpo é o registro; `id` é opcional (gerado se faltar). */
export const POST = route<P>(async ({ req, actor, params }) => createRecord(requireActor(actor), params.collection, await readJson(req)), { success: 201 });

export const OPTIONS = preflight;
