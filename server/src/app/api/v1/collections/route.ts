import { COLLECTIONS } from '@/lib/collections';
import { preflight, route } from '@/lib/http';
import { can, readableCollections } from '@/lib/policy';

export const dynamic = 'force-dynamic';

/** Coleções que quem chama pode ler, com o que pode fazer em cada uma. Sem login: só as públicas. */
export const GET = route(async ({ actor }) => ({
  items: readableCollections(actor).map((name) => ({
    name,
    label: COLLECTIONS[name].label,
    public: COLLECTIONS[name].read === 'public',
    create: can(actor, 'create', name),
    update: can(actor, 'update', name),
    delete: can(actor, 'delete', name),
  })),
}));

export const OPTIONS = preflight;
