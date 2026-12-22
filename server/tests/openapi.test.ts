import { describe, expect, it } from 'vitest';
import { buildOpenApi, permissionMatrix } from '@/lib/openapi';
import { GET } from '@/app/api/v1/openapi.json/route';
import { COLLECTION_NAMES } from '@/lib/collections';
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

function routeFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? routeFiles(p) : n === 'route.ts' ? [p] : [];
  });
}

describe('OpenAPI', () => {
  const spec = buildOpenApi('http://x');

  it('é 3.1, tem segurança por chave e lista todas as coleções', () => {
    expect(spec.openapi).toBe('3.1.0');
    expect(spec.components.securitySchemes.bearerAuth.scheme).toBe('bearer');
    expect(spec.paths['/api/v1/{collection}'].parameters[0].schema.enum).toEqual(COLLECTION_NAMES);
    expect(spec['x-collections']).toHaveLength(COLLECTION_NAMES.length);
  });

  it('todo operationId é único e todo $ref existe', () => {
    const ids: string[] = [];
    const refs: string[] = [];
    const walk = (v: unknown) => {
      if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v === 'object') {
        for (const [k, x] of Object.entries(v)) {
          if (k === 'operationId') ids.push(x as string);
          else if (k === '$ref') refs.push(x as string);
          else walk(x);
        }
      }
    };
    walk(spec.paths);
    expect(new Set(ids).size).toBe(ids.length);
    for (const r of refs) expect(spec.components.schemas).toHaveProperty(r.replace('#/components/schemas/', ''));
  });

  it('cada rota v1 criada no código está documentada', () => {
    const documented = new Set(Object.keys(spec.paths));
    const base = join(process.cwd(), 'src', 'app', 'api', 'v1');
    for (const file of routeFiles(base)) {
      const rel = file.slice(base.length + 1).replace(/[\\/]route\.ts$/, '').replace(/\\/g, '/');
      if (rel === 'openapi.json') continue;
      const p = `/api/v1/${rel}`.replace('[collection]', '{collection}').replace('[id]', '{id}').replace('[action]', '{action}');
      expect(documented, `rota sem documentação: ${p}`).toContain(p);
    }
  });

  it('a matriz diz que cliente não lê usuários e que visitante lê lojas', () => {
    const m = Object.fromEntries(permissionMatrix().map((c) => [c.name, c]));
    expect(m.users.read.CLIENTE).toBeUndefined();
    expect(m.stores.public).toBe(true);
    expect(m.leads.read.LOJISTA).toBe('só da própria loja');
  });

  it('/api/v1/openapi.json responde JSON válido com a origem pedida', async () => {
    const res = GET(new Request('http://localhost:3100/api/v1/openapi.json'));
    const body = await res.json();
    expect(body.servers[0].url).toBe('http://localhost:3100');
  });
});
