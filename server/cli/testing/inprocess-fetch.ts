/*
 * `fetch` que, em vez de ir pela rede, chama direto as rotas reais da API (as mesmas que o Next serve),
 * com o banco de teste. Serve para testar a CLI e o MCP contra o código verdadeiro do servidor, sem subir processo.
 */
import * as auth from '@/app/api/auth/[...all]/route';
import * as adminAudit from '@/app/api/v1/admin/audit/route';
import * as adminBackups from '@/app/api/v1/admin/backups/route';
import * as adminBackup from '@/app/api/v1/admin/backups/[id]/route';
import * as adminRestore from '@/app/api/v1/admin/backups/[id]/restore/route';
import * as adminUsers from '@/app/api/v1/admin/users/route';
import * as adminUserById from '@/app/api/v1/admin/users/[id]/route';
import * as collectionsRoute from '@/app/api/v1/collections/route';
import * as dashboard from '@/app/api/v1/dashboard/route';
import * as record from '@/app/api/v1/[collection]/[id]/route';
import * as list from '@/app/api/v1/[collection]/route';
import * as keyById from '@/app/api/v1/keys/[id]/route';
import * as keys from '@/app/api/v1/keys/route';
import * as me from '@/app/api/v1/me/route';
import * as openapi from '@/app/api/v1/openapi.json/route';
import * as sync from '@/app/api/v1/sync/route';

type Handler = (req: Request, ctx?: { params: Promise<Record<string, string>> }) => Promise<Response>;
type Module = Partial<Record<'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE', Handler>>;
const FIXED: Record<string, Module> = {
  '/api/v1/me': me as unknown as Module,
  '/api/v1/collections': collectionsRoute as unknown as Module,
  '/api/v1/dashboard': dashboard as unknown as Module,
  '/api/v1/sync': sync as unknown as Module,
  '/api/v1/openapi.json': openapi as unknown as Module,
  '/api/v1/keys': keys as unknown as Module,
  '/api/v1/admin/audit': adminAudit as unknown as Module,
  '/api/v1/admin/users': adminUsers as unknown as Module,
  '/api/v1/admin/backups': adminBackups as unknown as Module,
};

export const inProcessFetch: typeof fetch = async (input, init) => {
  const request = new Request(input as string | URL, init);
  const url = new URL(request.url);
  const method = request.method as keyof Module;
  const parts = url.pathname.split('/').filter(Boolean);
  let mod: Module | undefined = FIXED[url.pathname];
  let params: Record<string, string> = {};
  if (!mod && url.pathname.startsWith('/api/auth/')) {
    mod = auth as unknown as Module;
    params = { all: parts.slice(2).join('/') };
  } else if (!mod && parts[0] === 'api' && parts[1] === 'v1') {
    if (parts[2] === 'admin' && parts[3] === 'backups' && parts.length >= 5) {
      mod = (parts[5] === 'restore' ? adminRestore : adminBackup) as unknown as Module;
      params = { id: decodeURIComponent(parts[4]) };
    } else if (parts[2] === 'admin' && parts[3] === 'users' && parts.length === 5) {
      mod = adminUserById as unknown as Module;
      params = { id: decodeURIComponent(parts[4]) };
    } else if (parts[2] === 'keys' && parts.length === 4) {
      mod = keyById as unknown as Module;
      params = { id: decodeURIComponent(parts[3]) };
    } else if (parts.length === 3) {
      mod = list as unknown as Module;
      params = { collection: parts[2] };
    } else if (parts.length === 4) {
      mod = record as unknown as Module;
      params = { collection: parts[2], id: decodeURIComponent(parts[3]) };
    }
  }
  const handler = mod?.[method];
  if (!handler) return new Response(JSON.stringify({ error: { code: 'nao_encontrado', message: 'Rota não encontrada.' } }), { status: 404, headers: { 'Content-Type': 'application/json' } });
  return handler(request, { params: Promise.resolve(params) });
};
