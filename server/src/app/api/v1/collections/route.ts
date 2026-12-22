import { describeCollections } from '@/lib/domain';
import { preflight, route } from '@/lib/http';

export const dynamic = 'force-dynamic';

/** Coleções que o perfil de quem chama enxerga (sem login: só as públicas), com o que pode fazer em cada uma. */
export const GET = route(async ({ actor }) => ({ items: describeCollections(actor) }));

export const OPTIONS = preflight;
