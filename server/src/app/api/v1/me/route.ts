import { ApiError } from '@/lib/errors';
import { preflight, route } from '@/lib/http';
import { COLLECTIONS } from '@/lib/collections';
import { can, readableCollections } from '@/lib/policy';

export const dynamic = 'force-dynamic';

export const GET = route(async ({ actor }) => {
  if (!actor) throw new ApiError(401, 'nao_autenticado', 'Entre com sua conta ou envie uma chave de acesso.');
  return {
    id: actor.id,
    name: actor.name,
    email: actor.email,
    role: actor.role,
    storeSlug: actor.storeSlug,
    professionalSlug: actor.professionalSlug,
    via: actor.via,
    scopes: actor.scopes,
    collections: Object.fromEntries(
      readableCollections(actor).map((c) => [c, { label: COLLECTIONS[c].label, create: can(actor, 'create', c), update: can(actor, 'update', c), delete: can(actor, 'delete', c) }]),
    ),
  };
});

export const OPTIONS = preflight;
