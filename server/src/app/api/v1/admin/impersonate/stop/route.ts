import { json, preflight, route } from '@/lib/http';
import { clearImpersonationCookie, stopImpersonation } from '@/lib/impersonation';

export const dynamic = 'force-dynamic';

/** Volta para a própria conta da administração (só quando está vendo o painel de outra pessoa). */
export const POST = route(async ({ req, actor }) => {
  await stopImpersonation(actor, req);
  const response = json({ ok: true }, { status: 200 }, req);
  response.headers.append('Set-Cookie', clearImpersonationCookie());
  return response;
});

export const OPTIONS = preflight;
