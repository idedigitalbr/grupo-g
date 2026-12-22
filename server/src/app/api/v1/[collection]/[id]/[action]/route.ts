import { requireActor } from '@/lib/actor';
import { parseListQuery } from '@/lib/api-v1';
import { markNotificationRead, professionalPortfolio, storeCatalog } from '@/lib/domain';
import { notFound } from '@/lib/errors';
import { preflight, route } from '@/lib/http';

export const dynamic = 'force-dynamic';

type P = { collection: string; id: string; action: string };

/**
 * Leituras de domínio:
 *  - GET /stores/{slug}/catalog          loja + produtos, cupons e campanhas
 *  - GET /professionals/{slug}/portfolio profissional + projetos do portfólio
 */
export const GET = route<P>(async ({ actor, params, url }) => {
  const { collection, id, action } = params;
  if (collection === 'stores' && action === 'catalog') return storeCatalog(actor, id, parseListQuery(url));
  if (collection === 'professionals' && action === 'portfolio') return professionalPortfolio(actor, id, parseListQuery(url));
  throw notFound('Rota');
});

/** POST /notifications/{id}/read: marca a notificação como lida. */
export const POST = route<P>(async ({ actor, params }) => {
  const { collection, id, action } = params;
  if (collection === 'notifications' && action === 'read') return markNotificationRead(requireActor(actor), id);
  throw notFound('Rota');
});

export const OPTIONS = preflight;
