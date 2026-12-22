import { adminAudit } from '@/lib/domain';
import { preflight, route } from '@/lib/http';

export const dynamic = 'force-dynamic';

/** Trilha de auditoria da plataforma (só administração). Filtros: action, via, collection, actorId. */
export const GET = route(async ({ actor, url }) => adminAudit(actor, url));

export const OPTIONS = preflight;
