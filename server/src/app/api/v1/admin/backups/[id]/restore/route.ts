import { z } from 'zod';
import { isBackupId, restoreBackup } from '@/lib/backup';
import { audit } from '@/lib/audit';
import { ApiError, badRequest } from '@/lib/errors';
import { preflight, readJson, route } from '@/lib/http';
import { requireBackupAdmin } from '../../guard';

export const dynamic = 'force-dynamic';

const schema = z.object({
  /** Frase exata: `RESTAURAR <id do backup>`. Sem ela nada é apagado. */
  confirm: z.string().optional(),
  dryRun: z.boolean().optional(),
});

/**
 * Restaura um backup (substitui usuários, contas, chaves e registros; a auditoria nunca é apagada).
 * Com `dryRun: true` só confere e mostra o que mudaria. Sempre cria antes uma cópia de segurança.
 */
export const POST = route<{ id: string }>(async ({ req, actor, params }) => {
  const me = requireBackupAdmin(actor, 'update');
  if (!isBackupId(params.id)) throw badRequest('Id de backup inválido.'); // a API nunca aceita caminho de arquivo
  const body = schema.safeParse(await readJson(req));
  if (!body.success) throw badRequest('Corpo inválido.', body.error.issues);
  try {
    return await restoreBackup(params.id, { actor: me, dryRun: body.data.dryRun, confirm: body.data.confirm });
  } catch (e) {
    if (e instanceof ApiError && !body.data.dryRun) {
      await audit({ actor: me, action: 'backup.restore_failed', summary: `Restauração do backup ${params.id} não concluída: ${e.code}`, meta: { backupId: params.id, code: e.code } });
    }
    throw e;
  }
});

export const OPTIONS = preflight;
