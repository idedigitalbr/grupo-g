import { requireActor } from '@/lib/actor';
import { preflight, readJson, route } from '@/lib/http';
import { deleteRecord, getRecord, updateRecord } from '@/lib/records';

export const dynamic = 'force-dynamic';

type P = { collection: string; id: string };

export const GET = route<P>(async ({ actor, params }) => getRecord(actor, params.collection, params.id));

/** Altera só os campos enviados (os outros ficam como estão). */
export const PATCH = route<P>(async ({ req, actor, params }) => updateRecord(requireActor(actor), params.collection, params.id, await readJson(req), 'merge'));

/** Troca o registro inteiro pelo corpo enviado. */
export const PUT = route<P>(async ({ req, actor, params }) => updateRecord(requireActor(actor), params.collection, params.id, await readJson(req), 'replace'));

export const DELETE = route<P>(async ({ actor, params }) => {
  await deleteRecord(requireActor(actor), params.collection, params.id);
  return { deleted: true, id: params.id };
});

export const OPTIONS = preflight;
