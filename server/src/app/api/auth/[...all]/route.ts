import { toNextJsHandler } from 'better-auth/next-js';
import { auth } from '@/lib/auth';
import { corsHeaders } from '@/lib/cors';

const handler = toNextJsHandler(auth);

async function withCors(req: Request, run: (r: Request) => Promise<Response>): Promise<Response> {
  const res = await run(req);
  const headers = new Headers(res.headers);
  for (const [k, v] of Object.entries(corsHeaders(req.headers.get('origin')))) headers.set(k, v);
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
}

export const GET = (req: Request) => withCors(req, handler.GET);
export const POST = (req: Request) => withCors(req, handler.POST);

export function OPTIONS(req: Request) {
  return new Response(null, { status: 204, headers: corsHeaders(req.headers.get('origin')) });
}
