import { corsHeaders } from '@/lib/cors';
import { readUpload } from '@/lib/uploads';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };

/**
 * Entrega a imagem. Público e sem limite de requisições (cada página carrega muitas imagens de uma vez).
 * Cache longo: o id é aleatório e o conteúdo nunca muda.
 */
export async function GET(req: Request, ctx: Ctx): Promise<Response> {
  const { id } = await ctx.params;
  const file = await readUpload(id);
  if (!file) return new Response('Imagem não encontrada.', { status: 404, headers: { 'Cache-Control': 'no-store', 'Content-Type': 'text/plain; charset=utf-8' } });
  return new Response(new Uint8Array(file.data), {
    status: 200,
    headers: {
      'Content-Type': file.mime,
      'Content-Length': String(file.size),
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; sandbox",
      'Cross-Origin-Resource-Policy': 'cross-origin',
      ...corsHeaders(req.headers.get('origin')),
    },
  });
}
