import { json, preflight, readJson, route } from '@/lib/http';
import { impersonationCookie, startImpersonation } from '@/lib/impersonation';

export const dynamic = 'force-dynamic';

/**
 * Administração entra no painel de outra pessoa (corpo: `{ "userId": "..." }`).
 * 401 sem login, 403 para quem não é administração, para chave de acesso, para outra administração e para conta inativa.
 */
export const POST = route(async ({ req, actor }) => {
  const body = await readJson(req);
  const { token, target } = await startImpersonation(actor, req, (body as { userId?: unknown } | null)?.userId);
  const response = json({ ok: true, user: target }, { status: 200 }, req);
  response.headers.append('Set-Cookie', impersonationCookie(token));
  return response;
});

export const OPTIONS = preflight;
