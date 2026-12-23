import { requireActor } from '@/lib/actor';
import { ApiError } from '@/lib/errors';
import { preflight, route } from '@/lib/http';
import { MAX_UPLOAD_BYTES, saveUpload } from '@/lib/uploads';

export const dynamic = 'force-dynamic';

/** Envia uma imagem (PNG, JPG ou WebP, até 1,5 MB) no corpo da requisição. Devolve o endereço público. */
export const POST = route(async ({ req, actor }) => {
  const me = requireActor(actor);
  const declared = Number(req.headers.get('content-length') ?? 0);
  if (declared > MAX_UPLOAD_BYTES + 1024) throw new ApiError(413, 'imagem_grande', 'A imagem é grande demais (máximo 1,5 MB). Reduza e tente de novo.');
  const bytes = new Uint8Array(await req.arrayBuffer());
  return saveUpload(me, bytes, req);
}, { success: 201 });

export const OPTIONS = preflight;
