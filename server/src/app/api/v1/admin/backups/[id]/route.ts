import { listBackups, verifyBackup } from '@/lib/backup';
import { notFound } from '@/lib/errors';
import { preflight, route } from '@/lib/http';
import { requireBackupAdmin } from '../guard';

export const dynamic = 'force-dynamic';

/** Detalhes de um backup e conferência de integridade (tamanho e checksum) do arquivo. */
export const GET = route<{ id: string }>(async ({ actor, params }) => {
  requireBackupAdmin(actor, 'read');
  const item = (await listBackups()).find((b) => b.id === params.id);
  if (!item) throw notFound('Backup');
  if (!item.onDisk) return { ...item, integrity: { ok: false, reason: 'arquivo_ausente' } };
  try {
    verifyBackup(params.id);
    return { ...item, integrity: { ok: true } };
  } catch (e) {
    return { ...item, integrity: { ok: false, reason: e instanceof Error ? e.message : 'erro' } };
  }
});

export const OPTIONS = preflight;
