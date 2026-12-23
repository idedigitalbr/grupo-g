import { chooseAccountType } from '@/lib/onboarding';
import { preflight, readJson, route } from '@/lib/http';

export const dynamic = 'force-dynamic';

/** Quem acabou de se cadastrar escolhe ser ARQUITETO ou LOJISTA. Nunca concede outro papel. */
export const POST = route(async ({ req, actor }) => chooseAccountType(actor, await readJson(req)));

export const OPTIONS = preflight;
