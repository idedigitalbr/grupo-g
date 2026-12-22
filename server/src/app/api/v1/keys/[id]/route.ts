import { audit } from '@/lib/audit';
import { revokeApiKey } from '@/lib/apikeys';
import { requireActor } from '@/lib/actor';
import { notFound } from '@/lib/errors';
import { preflight, route } from '@/lib/http';

export const dynamic = 'force-dynamic';

/** Revoga uma chave (a própria conta; a administração revoga a de qualquer pessoa). */
export const DELETE = route<{ id: string }>(async ({ actor, params }) => {
  const me = requireActor(actor);
  const done = await revokeApiKey(me.id, params.id, me.role === 'ADMIN');
  if (!done) throw notFound('Chave');
  await audit({ actor: me, action: 'key.revoke', summary: `Revogou a chave ${params.id}` });
  return { revoked: true, id: params.id };
});

export const OPTIONS = preflight;
