import { z } from 'zod';
import { audit } from '@/lib/audit';
import { createApiKey, listApiKeys } from '@/lib/apikeys';
import { requireActor } from '@/lib/actor';
import { ApiError, badRequest } from '@/lib/errors';
import { preflight, readJson, route } from '@/lib/http';

export const dynamic = 'force-dynamic';

const createSchema = z.object({
  name: z.string().trim().min(1).max(80),
  scopes: z.array(z.string()).max(50).optional(),
  expiresInDays: z.number().int().min(1).max(730).optional(),
});

/** Lista as chaves de acesso da própria conta (nunca mostra o valor, só o prefixo). */
export const GET = route(async ({ actor }) => ({ items: await listApiKeys(requireActor(actor).id) }));

/**
 * Cria uma chave nova para a própria conta. O valor completo aparece só nesta resposta.
 * Uma chave nunca cria outra chave: é preciso estar com a sessão do site (evita chave vazada gerar mais chaves).
 */
export const POST = route(async ({ req, actor }) => {
  const me = requireActor(actor);
  if (me.impersonatedBy) throw new ApiError(403, 'sem_permissao', 'Chaves de acesso não são criadas enquanto a administração vê o painel de outra pessoa.');
  if (me.keyId) throw new ApiError(403, 'sem_permissao', 'Chaves de acesso não criam outras chaves. Entre pelo site para criar uma.');
  const parsed = createSchema.safeParse(await readJson(req));
  if (!parsed.success) throw badRequest('Corpo inválido.', parsed.error.issues);
  const { name, scopes, expiresInDays } = parsed.data;
  let created;
  try {
    created = await createApiKey({ userId: me.id, name, scopes, expiresAt: expiresInDays ? new Date(Date.now() + expiresInDays * 86_400_000) : null });
  } catch (e) {
    throw badRequest(e instanceof Error ? e.message : 'Escopo inválido.');
  }
  await audit({ actor: me, action: 'key.create', summary: `Criou a chave "${name}" (${created.prefix}…)`, meta: { keyId: created.id, scopes: created.scopes } });
  return created;
}, { success: 201 });

export const OPTIONS = preflight;
