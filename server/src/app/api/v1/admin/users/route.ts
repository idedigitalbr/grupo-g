import { adminUsers } from '@/lib/domain';
import { preflight, route } from '@/lib/http';

export const dynamic = 'force-dynamic';

/** Contas cadastradas (só administração). Filtros: role, status. */
export const GET = route(async ({ actor, url }) => adminUsers(actor, url));

export const OPTIONS = preflight;
