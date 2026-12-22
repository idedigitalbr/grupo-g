import { requireActor, type Actor } from '@/lib/actor';
import { scopeAllows, type KeyAction } from '@/lib/apikeys';
import { forbidden } from '@/lib/errors';

/** Backups são só da administração. Chave de acesso com escopos limitados precisa de `backups:<ação>` (ou `*:*`). */
export function requireBackupAdmin(actor: Actor | null, action: KeyAction): Actor {
  const me = requireActor(actor);
  if (me.role !== 'ADMIN') throw forbidden('Só a administração pode gerenciar backups.');
  if (!scopeAllows(me.scopes, 'backups', action)) throw forbidden('Esta chave de acesso não tem permissão para backups.');
  return me;
}
