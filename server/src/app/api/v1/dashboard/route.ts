import { requireActor } from '@/lib/actor';
import { dashboard } from '@/lib/domain';
import { preflight, route } from '@/lib/http';

export const dynamic = 'force-dynamic';

/** Resumo do painel do perfil de quem chama (contagens por coleção e pendências). */
export const GET = route(async ({ actor }) => dashboard(requireActor(actor)));

export const OPTIONS = preflight;
