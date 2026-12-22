import { requireActor } from '@/lib/actor';
import { db } from '@/lib/db';
import { preflight, route } from '@/lib/http';
import { readFilter, readableCollections } from '@/lib/policy';

export const dynamic = 'force-dynamic';

/** Resumo do painel de quem está logado: quantos registros ele enxerga em cada coleção e notificações não lidas. */
export const GET = route(async ({ actor }) => {
  const me = requireActor(actor);
  const counts: Record<string, number> = {};
  for (const name of readableCollections(me)) {
    const filter = readFilter(me, name) ?? {};
    counts[name] = await db.record.count({ where: { AND: [filter, { collection: name, deletedAt: null }] } });
  }
  const filter = readFilter(me, 'notifications');
  const unread = filter
    ? (await db.record.findMany({ where: { AND: [filter, { collection: 'notifications', deletedAt: null }] }, select: { data: true } })).filter(
        (r) => (r.data as { read?: boolean } | null)?.read === false,
      ).length
    : 0;
  return { role: me.role, counts, unreadNotifications: unread };
});

export const OPTIONS = preflight;
