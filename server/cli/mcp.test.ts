import { PassThrough } from 'node:stream';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { GplusClient } from './lib/client';
import { createMcpHandler, serveMcp, TOOLS } from './mcp/server';
import { adaptForChatGpt, genericSpec } from './chatgpt/pack';
import { GOOD_KEY, READONLY_KEY, startMock, type Mock } from './testing/mock-server';

let mock: Mock;
beforeAll(async () => { mock = await startMock({ things: [{ id: 'T-1', title: 'Um' }, { id: 'T-2', title: 'Dois' }] }); });
afterAll(async () => { await mock.close(); });

const handler = (key = GOOD_KEY) => createMcpHandler(new GplusClient({ baseUrl: mock.url, key, via: 'mcp', sleep: async () => undefined }));
const call = async (h: ReturnType<typeof handler>, name: string, args: Record<string, unknown> = {}, id = 1) => {
  const res = await h({ jsonrpc: '2.0', id, method: 'tools/call', params: { name, arguments: args } });
  return res!.result as { content: { type: string; text: string }[]; isError: boolean; structuredContent?: unknown };
};

describe('servidor MCP', () => {
  it('initialize escolhe a versão do protocolo e anuncia só ferramentas', async () => {
    const h = handler();
    const res = await h({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 't', version: '1' } } });
    expect(res?.result).toMatchObject({ protocolVersion: '2025-03-26', capabilities: { tools: { listChanged: false } }, serverInfo: { name: 'gplus' } });
    const newer = await h({ jsonrpc: '2.0', id: 2, method: 'initialize', params: { protocolVersion: '2099-01-01' } });
    expect((newer?.result as { protocolVersion: string }).protocolVersion).toBe('2025-06-18');
    expect(await h({ jsonrpc: '2.0', method: 'notifications/initialized' })).toBeNull();
    expect((await h({ jsonrpc: '2.0', id: 3, method: 'ping' }))?.result).toEqual({});
  });

  it('tools/list traz as 7 ferramentas com esquema e dicas de segurança', async () => {
    const res = await handler()({ jsonrpc: '2.0', id: 1, method: 'tools/list' });
    const tools = (res?.result as { tools: { name: string; inputSchema: { type: string; required?: string[] }; annotations: { readOnlyHint: boolean; destructiveHint?: boolean } }[] }).tools;
    expect(tools.map((t) => t.name)).toEqual(['gplus_whoami', 'gplus_list_collections', 'gplus_list', 'gplus_get', 'gplus_create', 'gplus_update', 'gplus_delete']);
    expect(tools.every((t) => t.inputSchema.type === 'object')).toBe(true);
    const byName = Object.fromEntries(tools.map((t) => [t.name, t]));
    expect(byName.gplus_list.annotations.readOnlyHint).toBe(true);
    expect(byName.gplus_delete.annotations).toMatchObject({ readOnlyHint: false, destructiveHint: true });
    expect(byName.gplus_delete.inputSchema.required).toContain('confirm');
    expect(TOOLS).toHaveLength(7);
  });

  it('ferramentas leem e escrevem com o perfil da chave e marcam o meio como mcp', async () => {
    const h = handler();
    mock.calls.length = 0;
    expect(JSON.parse((await call(h, 'gplus_whoami')).content[0].text)).toMatchObject({ role: 'ARQUITETO' });
    expect(JSON.parse((await call(h, 'gplus_list_collections')).content[0].text).items[0].name).toBe('things');
    const list = await call(h, 'gplus_list', { collection: 'things', q: 'dois' });
    expect(JSON.parse(list.content[0].text).items).toHaveLength(1);
    expect(list.structuredContent).toMatchObject({ total: 1 });
    expect((await call(h, 'gplus_get', { collection: 'things', id: 'T-1' })).isError).toBe(false);
    const created = await call(h, 'gplus_create', { collection: 'things', record: { id: 'M-1', title: 'Pelo MCP' } });
    expect(JSON.parse(created.content[0].text).id).toBe('M-1');
    await call(h, 'gplus_update', { collection: 'things', id: 'M-1', fields: { title: 'Mudado' } });
    expect(mock.data.get('things')?.find((r) => r.id === 'M-1')).toEqual({ id: 'M-1', title: 'Mudado' });
    await call(h, 'gplus_update', { collection: 'things', id: 'M-1', fields: { x: 1 }, replace: true });
    expect(mock.data.get('things')?.find((r) => r.id === 'M-1')).toEqual({ id: 'M-1', x: 1 });
    expect(mock.calls.every((c) => c.via === 'mcp')).toBe(true);
    expect(mock.calls.map((c) => c.method)).toContain('PUT');
  });

  it('apagar exige confirm: true', async () => {
    const h = handler();
    const refused = await call(h, 'gplus_delete', { collection: 'things', id: 'M-1' });
    expect(refused.isError).toBe(true);
    expect(refused.content[0].text).toContain('confirm: true');
    expect(mock.data.get('things')?.some((r) => r.id === 'M-1')).toBe(true);
    const done = await call(h, 'gplus_delete', { collection: 'things', id: 'M-1', confirm: true });
    expect(done.isError).toBe(false);
    expect(mock.data.get('things')?.some((r) => r.id === 'M-1')).toBe(false);
  });

  it('erros da plataforma voltam como isError com o código e a explicação, e a IA não ganha poder extra', async () => {
    const ro = handler(READONLY_KEY);
    const res = await call(ro, 'gplus_create', { collection: 'things', record: { title: 'x' } });
    expect(res.isError).toBe(true);
    expect(res.content[0].text).toContain('403 (sem_permissao)');
    expect((await call(handler('gplus_REVOGADA_0123456789abcdef'), 'gplus_whoami')).content[0].text).toContain('401 (nao_autenticado)');
    expect((await call(handler(), 'gplus_get', { collection: 'things', id: 'nao-existe' })).content[0].text).toContain('404');
    expect((await call(handler(), 'gplus_get', { collection: '../me', id: 'x' })).content[0].text).toContain('inválido');
    expect((await call(handler(), 'gplus_create', { collection: 'things', record: 'texto' })).isError).toBe(true);
    expect((await call(handler(), 'gplus_list', { collection: 'things', limit: 'muitos' })).isError).toBe(true);
  });

  it('ferramenta e método desconhecidos viram erro de protocolo', async () => {
    const h = handler();
    expect((await h({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'apagar_tudo' } }))?.error?.code).toBe(-32602);
    expect((await h({ jsonrpc: '2.0', id: 2, method: 'resources/list' }))?.error?.code).toBe(-32601);
    expect(await h({ jsonrpc: '2.0', method: 'coisa/qualquer' })).toBeNull();
  });

  it('serve linha a linha pelo stdio (entrada e saída em fluxo) e responde JSON inválido', async () => {
    const input = new PassThrough();
    const output = new PassThrough();
    const lines: string[] = [];
    output.on('data', (d: Buffer) => lines.push(...d.toString().split('\n').filter(Boolean)));
    const done = serveMcp(handler(), { input, output });
    input.write('{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18"}}\n');
    input.write('{"jsonrpc":"2.0","method":"notifications/initialized"}\n');
    input.write('isto não é json\n');
    input.write(`${JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'gplus_get', arguments: { collection: 'things', id: 'T-1' } } })}\n`);
    input.end();
    await done;
    await new Promise((r) => setTimeout(r, 20));
    const msgs = lines.map((l) => JSON.parse(l) as { id: number | null; result?: { protocolVersion?: string; content?: { text: string }[] }; error?: { code: number } });
    expect(msgs).toHaveLength(3);
    expect(msgs.find((m) => m.id === 1)?.result?.protocolVersion).toBe('2025-06-18');
    expect(msgs.find((m) => m.error)?.error?.code).toBe(-32700);
    expect(JSON.parse(msgs.find((m) => m.id === 2)!.result!.content![0].text).title).toBe('Um');
  });
});

describe('pacote do ChatGPT', () => {
  it('esquema genérico: bearer, operationId, descrições curtas e confirmação nas escritas', () => {
    const spec = genericSpec('https://g.exemplo.com/') as { servers: { url: string }[]; paths: Record<string, Record<string, { operationId?: string; description?: string; 'x-openai-isConsequential'?: boolean }>>; components: { securitySchemes: { bearerAuth: { scheme: string } } } };
    expect(spec.servers[0].url).toBe('https://g.exemplo.com');
    expect(spec.components.securitySchemes.bearerAuth.scheme).toBe('bearer');
    const ops = Object.values(spec.paths).flatMap((p) => Object.entries(p).filter(([m]) => ['get', 'post', 'put', 'patch', 'delete'].includes(m)).map(([m, o]) => ({ m, ...o })));
    expect(ops.map((o) => o.operationId).sort()).toEqual(['createRecord', 'deleteRecord', 'getRecord', 'listCollections', 'listRecords', 'replaceRecord', 'updateRecord', 'whoAmI']);
    expect(new Set(ops.map((o) => o.operationId)).size).toBe(ops.length);
    expect(ops.every((o) => (o.description?.length ?? 0) <= 300)).toBe(true);
    expect(ops.filter((o) => o.m !== 'get').every((o) => o['x-openai-isConsequential'] === true)).toBe(true);
    expect(ops.filter((o) => o.m === 'get').every((o) => o['x-openai-isConsequential'] === false)).toBe(true);
  });

  it('adaptForChatGpt completa o que falta sem mexer no original', () => {
    const original = { openapi: '3.1.0', info: { title: 'x', version: '1' }, servers: [{ url: 'http://localhost:3100' }], paths: { '/api/v1/{collection}/{id}': { get: { summary: 'a'.repeat(500) }, delete: { operationId: 'deleteRecord' } }, '/api/saude': { get: {} } } };
    const copy = JSON.stringify(original);
    const out = adaptForChatGpt(original, 'https://g.exemplo.com') as typeof original & { security: unknown; components: { securitySchemes: { bearerAuth: unknown } } };
    expect(JSON.stringify(original)).toBe(copy);
    expect(out.servers[0].url).toBe('https://g.exemplo.com');
    expect(out.security).toEqual([{ bearerAuth: [] }]);
    const item = (out.paths['/api/v1/{collection}/{id}'] as unknown) as Record<string, { operationId: string; summary?: string; 'x-openai-isConsequential': boolean }>;
    expect(item.get.operationId).toMatch(/^get/);
    expect(item.get.summary!.length).toBe(300);
    expect(item.delete['x-openai-isConsequential']).toBe(true);
    expect(item.get['x-openai-isConsequential']).toBe(false);
    const ids = Object.values(out.paths).flatMap((p) => Object.values(p as unknown as Record<string, { operationId: string }>).map((o) => o.operationId));
    expect(new Set(ids).size).toBe(ids.length);
  });
});
