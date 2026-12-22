import type { Prisma } from '@/generated/prisma/client';
import { db } from '@/lib/db';
import type { Actor, Via } from '@/lib/actor';

type Entry = {
  actor: Actor | null;
  via?: Via;
  action: string;
  collection?: string;
  recordKey?: string;
  summary: string;
  meta?: Prisma.InputJsonValue;
};

/** Registra quem fez o quê e por qual meio (site, API, CLI, MCP ou sistema). Nunca guarda o conteúdo dos dados. */
export async function audit(entry: Entry): Promise<void> {
  await db.auditLog.create({
    data: {
      actorId: entry.actor?.id ?? null,
      actorRole: entry.actor?.role ?? 'SISTEMA',
      via: entry.via ?? entry.actor?.via ?? 'sistema',
      action: entry.action,
      collection: entry.collection ?? null,
      recordKey: entry.recordKey ?? null,
      summary: entry.summary,
      meta: entry.meta,
    },
  });
}
