import { buildOpenApi } from '@/lib/openapi';
import { corsHeaders } from '@/lib/cors';

export const dynamic = 'force-dynamic';

/** Especificação pública (não traz dado nenhum, só o contrato). ChatGPT Actions e outras ferramentas leem daqui. */
export function GET(req: Request) {
  return new Response(JSON.stringify(buildOpenApi(new URL(req.url).origin), null, 2), {
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*', ...corsHeaders(req.headers.get('origin')) },
  });
}
