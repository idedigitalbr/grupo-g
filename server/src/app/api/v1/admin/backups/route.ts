import { z } from 'zod';
import { createBackup, listBackups, pgDumpAvailable } from '@/lib/backup';
import { badRequest } from '@/lib/errors';
import { preflight, readJson, route } from '@/lib/http';
import { requireBackupAdmin } from './guard';

export const dynamic = 'force-dynamic';

const createSchema = z.object({
  note: z.string().trim().max(200).optional(),
  kind: z.enum(['json', 'pg_dump', 'auto']).optional(),
});

/** Lista os backups (mais novo primeiro) e diz se o pg_dump está disponível neste servidor. */
export const GET = route(async ({ actor }) => {
  requireBackupAdmin(actor, 'read');
  return { items: await listBackups(), pgDump: pgDumpAvailable() };
});

/** Cria um backup agora (manual). Só administração. */
export const POST = route(async ({ req, actor }) => {
  const me = requireBackupAdmin(actor, 'create');
  const hasBody = (await req.clone().text()).trim().length > 0; // corpo é opcional
  const body = createSchema.safeParse(hasBody ? await readJson(req) : {});
  if (!body.success) throw badRequest('Corpo inválido.', body.error.issues);
  return createBackup({ actor: me, origin: 'manual', note: body.data.note ?? null, kind: body.data.kind });
}, { success: 201 });

export const OPTIONS = preflight;
