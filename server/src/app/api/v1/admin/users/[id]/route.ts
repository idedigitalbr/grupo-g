import { adminUpdateUser } from '@/lib/domain';
import { preflight, readJson, route } from '@/lib/http';

export const dynamic = 'force-dynamic';

/** Muda papel, status ou vínculos de uma conta (só administração). Suspender encerra as sessões da pessoa. */
export const PATCH = route<{ id: string }>(async ({ req, actor, params }) => adminUpdateUser(actor, params.id, await readJson(req)));

export const OPTIONS = preflight;
