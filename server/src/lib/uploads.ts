import { randomBytes } from 'node:crypto';
import { db } from '@/lib/db';
import type { Actor } from '@/lib/actor';
import { ApiError, badRequest } from '@/lib/errors';
import { audit } from '@/lib/audit';

/*
 * Imagens enviadas pelas pessoas (logo da loja, fotos, foto de perfil).
 * Ficam na tabela `upload` do banco (sem pasta extra na VPS; o backup completo pg_dump leva junto, o
 * instantâneo JSON de `backup.ts` ainda NÃO inclui esta tabela) e saem em
 * GET /api/v1/files/<id>, público e com cache longo (o id é aleatório e nunca é reaproveitado).
 */

export const MAX_UPLOAD_BYTES = 1_500_000;
export const MAX_UPLOADS_PER_USER = 300;

export type ImageMime = 'image/png' | 'image/jpeg' | 'image/webp';

/** O tipo é decidido pelos primeiros bytes do arquivo, nunca pelo que o cliente declarou. */
export function sniffImage(bytes: Uint8Array): ImageMime | null {
  const at = (i: number) => bytes[i];
  if (bytes.length >= 8 && at(0) === 0x89 && at(1) === 0x50 && at(2) === 0x4e && at(3) === 0x47 && at(4) === 0x0d && at(5) === 0x0a && at(6) === 0x1a && at(7) === 0x0a) return 'image/png';
  if (bytes.length >= 3 && at(0) === 0xff && at(1) === 0xd8 && at(2) === 0xff) return 'image/jpeg';
  if (bytes.length >= 12 && at(0) === 0x52 && at(1) === 0x49 && at(2) === 0x46 && at(3) === 0x46 && at(8) === 0x57 && at(9) === 0x45 && at(10) === 0x42 && at(11) === 0x50) return 'image/webp';
  return null;
}

/** Endereço público da API: é nele que a imagem sai (o site pode estar em outro endereço). */
export function publicApiBase(req: Request): string {
  return (process.env.BETTER_AUTH_URL ?? new URL(req.url).origin).replace(/\/+$/, '');
}

export async function saveUpload(actor: Actor, bytes: Uint8Array, req: Request) {
  if (!bytes.length) throw badRequest('Envie a imagem no corpo da requisição.');
  if (bytes.length > MAX_UPLOAD_BYTES) throw new ApiError(413, 'imagem_grande', 'A imagem é grande demais (máximo 1,5 MB). Reduza e tente de novo.');
  const mime = sniffImage(bytes);
  if (!mime) throw new ApiError(415, 'imagem_invalida', 'Use uma imagem PNG, JPG ou WebP.');
  if ((await db.upload.count({ where: { ownerId: actor.id } })) >= MAX_UPLOADS_PER_USER) {
    throw new ApiError(429, 'limite_de_imagens', 'Você chegou ao limite de imagens enviadas. Fale com o G+ para liberar mais.');
  }
  const id = randomBytes(16).toString('hex');
  await db.upload.create({ data: { id, ownerId: actor.id, mime, size: bytes.length, data: Buffer.from(bytes) } });
  await audit({ actor, action: 'upload', summary: `Enviou imagem ${id}`, meta: { mime, size: bytes.length } });
  return { id, mime, size: bytes.length, url: `${publicApiBase(req)}/api/v1/files/${id}` };
}

export async function readUpload(id: string) {
  if (!/^[a-f0-9]{32}$/.test(id)) return null;
  return db.upload.findUnique({ where: { id } });
}
