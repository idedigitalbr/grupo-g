/*
 * Integração real: a CLI e o MCP falam com as rotas verdadeiras da API (código do servidor) e com o banco de teste.
 * Cada perfil entra com e-mail e senha (login --email), recebe a sua chave e só faz o que o perfil permite.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PassThrough } from 'node:stream';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { db } from '@/lib/db';
import { DEMO_PASSWORD, seedDemo } from '@/lib/seed';
import { GplusClient } from './lib/client';
import { createMcpHandler, serveMcp } from './mcp/server';
import { gplus, tempDir, type Persona } from './testing/helpers';
import { inProcessFetch } from './testing/inprocess-fetch';

const URL_BASE = 'http://localhost:3100';
const tmp = tempDir('gplus-int-');
process.env.BACKUP_DIR = join(tmp.dir, 'backups');
const people: Record<string, Persona> = {};
const keyIn = (file: string): string => (JSON.parse(readFileSync(file, 'utf8')) as { key: string }).key;

async function enter(name: string, email: string, extra: string[] = []): Promise<Persona> {
  const env = { GPLUS_URL: URL_BASE, GPLUS_CONFIG: join(tmp.dir, `${name}.json`), GPLUS_PASSWORD: DEMO_PASSWORD };
  const persona: Persona = { env, fetchImpl: inProcessFetch };
  const res = await gplus(persona, 'login', '--email', email, '--name', `teste ${name}`, ...extra);
  expect(res.err).toBe('');
  expect(res.code).toBe(0);
  people[name] = persona;
  return persona;
}

beforeAll(async () => {
  await seedDemo();
  await db.apiKey.deleteMany();
  await db.auditLog.deleteMany();
  await enter('cliente', 'cliente@gplus.local');
  await enter('arquiteto', 'arquiteto@gplus.local');
  await enter('lojista', 'lojista@gplus.local');
  await enter('parceiro', 'parceiro@gplus.local');
  await enter('colaborador', 'colaborador@gplus.local');
  await enter('admin', 'admin@gplus.local');
}, 120_000);
afterAll(async () => { tmp.clean(); await db.$disconnect(); });

const who = async (name: string) => (await gplus(people[name], 'whoami', '--json')).json<{ role: string; storeSlug: string | null; via: string; collections: Record<string, { create: boolean; update: boolean; delete: boolean }> }>();

describe('cada perfil entra pela CLI e é reconhecido', () => {
  it('whoami mostra o perfil certo e o meio "cli"', async () => {
    for (const [name, role] of [['cliente', 'CLIENTE'], ['arquiteto', 'ARQUITETO'], ['lojista', 'LOJISTA'], ['parceiro', 'PARCEIRO'], ['colaborador', 'COLABORADOR'], ['admin', 'ADMIN']] as const) {
      const me = await who(name);
      expect(me.role).toBe(role);
      expect(me.via).toBe('cli');
    }
    expect((await who('lojista')).storeSlug).toBe('bontempo');
  });

  it('senha errada não gera chave', async () => {
    const env = { GPLUS_URL: URL_BASE, GPLUS_CONFIG: join(tmp.dir, 'errada.json'), GPLUS_PASSWORD: 'senha-errada-123' };
    const res = await gplus({ env, fetchImpl: inProcessFetch }, 'login', '--email', 'admin@gplus.local');
    expect(res.code).toBe(1);
    expect(res.err).toContain('incorretos');
  });
});

describe('cada perfil opera só dentro do seu limite', () => {
  it('arquiteto: ciclo completo em propostas (criar, ler, alterar, listar, apagar)', async () => {
    const p = people.arquiteto;
    const made = (await gplus(p, 'create', 'proposals', '--set', 'title=Proposta da CLI', '--set', 'value=1500', '--json')).json<{ id: string; title: string }>();
    expect(made.title).toBe('Proposta da CLI');
    expect((await gplus(p, 'get', 'proposals', made.id)).out).toContain('Proposta da CLI');
    expect((await gplus(p, 'update', 'proposals', made.id, '--set', 'value=2000')).code).toBe(0);
    const found = (await gplus(p, 'list', 'proposals', '-q', 'Proposta da CLI', '--json')).json<{ items: { id: string; value: number }[] }>();
    expect(found.items.find((i) => i.id === made.id)?.value).toBe(2000);
    expect((await gplus(p, 'delete', 'proposals', made.id, '--yes')).code).toBe(0);
    expect((await gplus(p, 'get', 'proposals', made.id)).code).toBe(1);
  });

  it('arquiteto não cria lojas nem lê leads; cliente não vê propostas de arquiteto', async () => {
    const created = await gplus(people.arquiteto, 'create', 'stores', '--set', 'name=Loja Falsa');
    expect(created.code).toBe(1);
    expect(created.err).toContain('sem_permissao');
    expect((await gplus(people.arquiteto, 'list', 'leads')).code).toBe(1);
    expect((await gplus(people.cliente, 'list', 'proposals')).code).toBe(1);
    expect((await gplus(people.cliente, 'list', 'leads')).code).toBe(1);
  });

  it('lojista só enxerga os leads da própria loja; administração enxerga todos', async () => {
    const mine = (await gplus(people.lojista, 'list', 'leads', '--all', '--json')).json<{ items: { _meta: { storeSlug: string } }[]; total: number }>();
    expect(mine.items.length).toBeGreaterThan(0);
    expect(mine.items.every((l) => l._meta.storeSlug === 'bontempo')).toBe(true);
    const all = (await gplus(people.admin, 'list', 'leads', '--all', '--json')).json<{ total: number }>();
    expect(all.total).toBeGreaterThanOrEqual(mine.total);
  });

  it('cliente cria o próprio projeto e outro cliente não o lê; lojista não apaga loja', async () => {
    const made = (await gplus(people.cliente, 'create', 'projects', '--set', 'title=Reforma da CLI', '--json')).json<{ id: string }>();
    expect((await gplus(people.cliente, 'get', 'projects', made.id)).code).toBe(0);
    expect((await gplus(people.arquiteto, 'get', 'projects', made.id)).code).toBe(1);
    expect((await gplus(people.lojista, 'delete', 'stores', 'bontempo', '--yes')).code).toBe(1);
    expect((await gplus(people.cliente, 'delete', 'projects', made.id, '--yes')).code).toBe(0);
  });

  it('vitrines públicas respondem até sem chave', async () => {
    const env = { GPLUS_URL: URL_BASE, GPLUS_CONFIG: join(tmp.dir, 'sem-chave.json') };
    const res = await gplus({ env, fetchImpl: inProcessFetch }, 'list', 'stores', '--json');
    expect(res.code).toBe(0);
    expect(res.json<{ items: unknown[]; pageSize: number }>().items).toHaveLength(18);
    expect((await gplus({ env, fetchImpl: inProcessFetch }, 'list', 'projects')).code).toBe(1);
  });

  it('"Ver mais" de 18: --after segue o nextCursor até acabar', async () => {
    const first = (await gplus(people.admin, 'list', 'stores', '--json')).json<{ items: { id: string }[]; nextCursor: number; total: number }>();
    expect(first.items).toHaveLength(18);
    const second = (await gplus(people.admin, 'list', 'stores', '--after', String(first.nextCursor), '--json')).json<{ items: { id: string }[]; nextCursor: number | null }>();
    expect(second.items.length).toBe(first.total - 18);
    expect(second.items.some((i) => first.items.some((f) => f.id === i.id))).toBe(false);
  });

  it('filtro inválido vira erro 400 claro', async () => {
    const res = await gplus(people.admin, 'list', 'stores', '--where', 'campo-ruim=1');
    expect(res.code).toBe(1);
    expect(res.err).toContain('requisicao_invalida');
  });
});

describe('administração pela CLI', () => {
  it('users set muda perfil e situação pela CLI (só administração, com --yes)', async () => {
    const target = await db.user.findUniqueOrThrow({ where: { email: 'colaborador@gplus.local' } });
    const done = (await gplus(people.admin, 'users', 'set', target.id, '--status', 'pendente', '--yes', '--json')).json<{ status: string }>();
    expect(done.status).toBe('pendente');
    await gplus(people.admin, 'users', 'set', target.id, '--status', 'ativo', '--yes');
    expect((await db.user.findUniqueOrThrow({ where: { id: target.id } })).status).toBe('ativo');
    expect((await gplus(people.lojista, 'users', 'set', target.id, '--role', 'ADMIN', '--yes')).code).toBe(1);
    expect((await gplus(people.admin, 'users', 'set', target.id, '--role', 'SUPER', '--yes')).code).toBe(2);
  });

  it('users e audit só funcionam para a administração', async () => {
    const users = (await gplus(people.admin, 'users', '--role', 'LOJISTA', '--json')).json<{ items: { role: string; email: string }[] }>();
    expect(users.items.length).toBeGreaterThan(0);
    expect(users.items.every((u) => u.role === 'LOJISTA')).toBe(true);
    const denied = await gplus(people.lojista, 'users');
    expect(denied.code).toBe(1);
    expect(denied.err).toContain('sem_permissao');
    expect((await gplus(people.cliente, 'audit')).code).toBe(1);
  });

  it('a auditoria registra o meio: cli para a CLI e mcp para o servidor MCP', async () => {
    await gplus(people.arquiteto, 'create', 'proposals', '--set', 'id=AUD-CLI', '--set', 'title=Auditoria CLI');
    const client = new GplusClient({ baseUrl: URL_BASE, key: keyIn(people.arquiteto.env.GPLUS_CONFIG!), via: 'mcp', fetchImpl: inProcessFetch });
    const handle = createMcpHandler(client);
    await handle({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'gplus_create', arguments: { collection: 'proposals', record: { id: 'AUD-MCP', title: 'Auditoria MCP' } } } });

    const viaCli = (await gplus(people.admin, 'audit', '--via', 'cli', '--collection', 'proposals', '--json')).json<{ items: { recordKey: string; via: string; actorRole: string }[] }>();
    expect(viaCli.items.some((a) => a.recordKey === 'AUD-CLI' && a.actorRole === 'ARQUITETO')).toBe(true);
    const viaMcp = (await gplus(people.admin, 'audit', '--via', 'mcp', '--json')).json<{ items: { recordKey: string; via: string }[] }>();
    expect(viaMcp.items.some((a) => a.recordKey === 'AUD-MCP')).toBe(true);
    expect(viaMcp.items.every((a) => a.via === 'mcp')).toBe(true);
    const table = await gplus(people.admin, 'audit', '--via', 'mcp');
    expect(table.out).toContain('AUD-MCP');
    expect(table.out.toLowerCase()).toContain('mcp');
  });

  it('backup: criar, listar, conferir, testar e restaurar (volta ao estado do backup)', async () => {
    const admin = people.admin;
    const made = (await gplus(admin, 'backup', 'create', '--note', 'teste da CLI', '--kind', 'json', '--json')).json<{ id: string }>();
    expect(made.id).toBeTruthy();
    expect((await gplus(admin, 'backup', 'list')).out).toContain(made.id);
    expect((await gplus(admin, 'backup', 'show', made.id)).out).toContain('Integridade: ok');

    await gplus(people.arquiteto, 'create', 'proposals', '--set', 'id=DEPOIS-DO-BACKUP', '--set', 'title=Some na restauracao');
    const dry = await gplus(admin, 'restore', made.id, '--dry-run');
    expect(dry.code).toBe(0);
    expect((await gplus(people.arquiteto, 'get', 'proposals', 'DEPOIS-DO-BACKUP')).code).toBe(0);

    expect((await gplus(admin, 'restore', made.id)).code).toBe(2); // sem --yes e sem terminal
    const done = await gplus(admin, 'restore', made.id, '--yes');
    expect(done.err).toBe('');
    expect(done.code).toBe(0);
    expect((await gplus(people.arquiteto, 'get', 'proposals', 'DEPOIS-DO-BACKUP')).code).toBe(1);
  });

  it('backup é só da administração', async () => {
    for (const who of ['lojista', 'arquiteto', 'cliente']) {
      const res = await gplus(people[who], 'backup', 'list');
      expect(res.code, who).toBe(1);
      expect(res.err).toContain('sem_permissao');
    }
  });
});
describe('chaves: escopos, validade e revogação', () => {
  it('chave com escopo só de leitura não escreve, e chave não cria chave', async () => {
    const env = { ...people.cliente.env, GPLUS_CONFIG: join(tmp.dir, 'leitura.json') };
    const p: Persona = { env, fetchImpl: inProcessFetch };
    expect((await gplus(p, 'login', '--email', 'cliente@gplus.local', '--scopes', 'projects:read', '--days', '7', '--name', 'so leitura')).code).toBe(0);
    expect((await gplus(p, 'list', 'projects')).code).toBe(0);
    const write = await gplus(p, 'create', 'projects', '--set', 'title=Nao pode');
    expect(write.code).toBe(1);
    expect(write.err).toContain('sem_permissao');
    expect((await gplus(p, 'list', 'notifications')).code).toBe(1);
    const keyOnly = { env: { GPLUS_URL: URL_BASE, GPLUS_CONFIG: join(tmp.dir, 'x.json'), GPLUS_KEY: keyIn(env.GPLUS_CONFIG), GPLUS_PASSWORD: DEMO_PASSWORD }, fetchImpl: inProcessFetch } satisfies Persona;
    const list = (await gplus(keyOnly, 'keys', '--json')).json<{ items: { name: string; scopes: string[]; expiresAt: string | null }[] }>();
    expect(list.items.find((k) => k.name === 'so leitura')).toMatchObject({ scopes: ['projects:read'] });
    expect(list.items.find((k) => k.name === 'so leitura')?.expiresAt).toBeTruthy();
  });

  it('logout --revoke revoga no servidor e a chave deixa de funcionar', async () => {
    const env = { ...people.parceiro.env, GPLUS_CONFIG: join(tmp.dir, 'revogar.json') };
    const p: Persona = { env, fetchImpl: inProcessFetch };
    await gplus(p, 'login', '--email', 'parceiro@gplus.local', '--name', 'vai revogar');
    const key = keyIn(env.GPLUS_CONFIG);
    expect((await gplus(p, 'whoami')).code).toBe(0);
    expect((await gplus(p, 'logout', '--revoke')).out).toContain('revogada no servidor');
    const after = await gplus({ env: { GPLUS_URL: URL_BASE, GPLUS_CONFIG: join(tmp.dir, 'nada.json'), GPLUS_KEY: key }, fetchImpl: inProcessFetch }, 'whoami');
    expect(after.code).toBe(1);
    expect(after.err).toContain('nao_autenticado');
  });
});

describe('export e import com o banco real', () => {
  it('exporta propostas, apaga uma, importa de volta e o registro volta igual', async () => {
    const p = people.arquiteto;
    await gplus(p, 'create', 'proposals', '--set', 'id=EXP-1', '--set', 'title=Para exportar');
    const file = join(tmp.dir, 'propostas.json');
    expect((await gplus(p, 'export', 'proposals', '--out', file)).code).toBe(0);
    await gplus(p, 'delete', 'proposals', 'EXP-1', '--yes');
    expect((await gplus(p, 'get', 'proposals', 'EXP-1')).code).toBe(1);
    const imp = await gplus(p, 'import', 'proposals', file);
    expect(imp.code).toBe(0);
    expect(imp.out).toContain('criados');
    expect((await gplus(p, 'get', 'proposals', 'EXP-1')).out).toContain('Para exportar');
    const again = await gplus(p, 'import', 'proposals', file);
    expect(again.out).toContain('0 criados');
    const upsert = await gplus(p, 'import', 'proposals', file, '--upsert');
    expect(upsert.code).toBe(0);
    expect(upsert.out).toContain('gravados');
  });
});

describe('servidor MCP com as rotas reais', () => {
  it('cada perfil na própria chave: cliente lê o que é seu e a IA não passa do limite', async () => {
    const keyOf = (name: string) => keyIn(people[name].env.GPLUS_CONFIG!);
    const handler = (name: string) => createMcpHandler(new GplusClient({ baseUrl: URL_BASE, key: keyOf(name), via: 'mcp', fetchImpl: inProcessFetch }));
    const call = async (name: string, tool: string, args: Record<string, unknown>) => {
      const res = await handler(name)({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: tool, arguments: args } });
      return res!.result as { isError: boolean; content: { text: string }[] };
    };
    const me = await call('cliente', 'gplus_whoami', {});
    expect(JSON.parse(me.content[0].text).role).toBe('CLIENTE');
    expect((await call('cliente', 'gplus_list', { collection: 'projects' })).isError).toBe(false);
    const denied = await call('cliente', 'gplus_list', { collection: 'leads' });
    expect(denied.isError).toBe(true);
    expect(denied.content[0].text).toContain('sem_permissao');
    const deniedWrite = await call('cliente', 'gplus_create', { collection: 'stores', record: { id: 'loja-ia', name: 'Loja da IA' } });
    expect(deniedWrite.isError).toBe(true);
    expect((await call('lojista', 'gplus_update', { collection: 'stores', id: 'bontempo', fields: { instagram: '@pela_ia' } })).isError).toBe(false);
    expect((await call('lojista', 'gplus_update', { collection: 'stores', id: 'breton', fields: { tagline: 'Pela IA' } })).isError).toBe(true);
    const created = await call('admin', 'gplus_create', { collection: 'banners', record: { id: 'BAN-IA', title: 'Pela IA' } });
    expect(created.isError).toBe(false);
    expect((await call('admin', 'gplus_delete', { collection: 'banners', id: 'BAN-IA', confirm: true })).isError).toBe(false);
    expect((await call('admin', 'gplus_delete', { collection: 'banners', id: 'BAN-IA', confirm: true })).isError).toBe(true);
  });

  it('serve o protocolo pelo stdio de ponta a ponta', async () => {
    const key = keyIn(people.cliente.env.GPLUS_CONFIG!);
    const input = new PassThrough();
    const output = new PassThrough();
    const lines: string[] = [];
    output.on('data', (d: Buffer) => lines.push(...d.toString().split('\n').filter(Boolean)));
    const done = serveMcp(createMcpHandler(new GplusClient({ baseUrl: URL_BASE, key, via: 'mcp', fetchImpl: inProcessFetch })), { input, output });
    input.write(`${JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'gplus_list', arguments: { collection: 'stores', limit: 3 } } })}\n`);
    input.end();
    await done;
    await new Promise((r) => setTimeout(r, 20));
    const text = (JSON.parse(lines[0]) as { result: { content: { text: string }[] } }).result.content[0].text;
    expect(JSON.parse(text)).toMatchObject({ pageSize: 3 });
  });
});
