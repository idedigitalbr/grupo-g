import { completeOnboarding } from '@/lib/onboarding';
import { preflight, readJson, route } from '@/lib/http';

export const dynamic = 'force-dynamic';

/** Cadastro obrigatório do primeiro acesso: cria a loja (lojista) ou o perfil (arquiteto) da própria conta. */
export const POST = route(async ({ req, actor }) => completeOnboarding(actor, await readJson(req)), { success: 201 });

export const OPTIONS = preflight;
