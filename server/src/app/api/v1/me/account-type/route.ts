import { chooseAccountType } from '@/lib/onboarding';
import { preflight, readJson, route } from '@/lib/http';
import { forbidden } from '@/lib/errors';

export const dynamic = 'force-dynamic';

/** Quem acabou de se cadastrar escolhe ser ARQUITETO ou LOJISTA. Nunca concede outro papel. */
export const POST = route(async ({ req, actor }) => {
  if (actor?.impersonatedBy) throw forbidden('A administração não escolhe o tipo de conta de outra pessoa.');
  return chooseAccountType(actor, await readJson(req));
});

export const OPTIONS = preflight;
