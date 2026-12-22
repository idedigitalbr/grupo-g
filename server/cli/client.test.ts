import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { GplusApiError, GplusClient, pathSegment } from './lib/client';
import { GOOD_KEY, startMock, type Mock } from './testing/mock-server';

let mock: Mock;
beforeAll(async () => {
  mock = await startMock({ things: Array.from({ length: 45 }, (_, i) => ({ id: `T-${i + 1}`, title: `Coisa ${i + 1}`, status: i % 2 ? 'a' : 'b' })) });
});
afterAll(async () => { await mock.close(); });

const client = (extra: Partial<ConstructorParameters<typeof GplusClient>[0]> = {}) => new GplusClient({ baseUrl: mock.url, key: GOOD_KEY, sleep: async () => undefined, ...extra });

describe('cliente HTTP', () => {
  it('manda a chave em Authorization e o meio em X-Gplus-Via', async () => {
    mock.calls.length = 0;
    await client().me();
    await client({ via: 'mcp' }).me();
    expect(mock.calls[0]).toMatchObject({ path: '/api/v1/me', auth: `Bearer ${GOOD_KEY}`, via: 'cli' });
    expect(mock.calls[1].via).toBe('mcp');
  });

  it('lista 18 por vez e segue o "Ver mais" com nextCursor', async () => {
    const first = await client().list('things');
    expect(first.items).toHaveLength(18);
    expect(first).toMatchObject({ total: 45, pageSize: 18 });
    expect(first.nextCursor).toBe(18);
    const second = await client().list('things', { after: first.nextCursor! });
    expect(second.items[0].id).toBe('T-19');
    const all = await client().listAll('things', { limit: 20 });
    expect(all.items).toHaveLength(45);
    expect(all.truncated).toBe(false);
    const cut = await client().listAll('things', { limit: 20, max: 30 });
    expect(cut).toMatchObject({ truncated: true });
    expect(cut.items).toHaveLength(30);
  });

  it('manda busca e filtros como parâmetros', async () => {
    mock.calls.length = 0;
    const page = await client().list('things', { q: 'coisa 4', where: { status: 'a' }, limit: 5 });
    expect(page.items.every((i) => i.status === 'a')).toBe(true);
    expect(mock.calls[0].query).toMatchObject({ q: 'coisa 4', status: 'a', limit: '5' });
  });

  it('criar, ler, alterar, substituir e apagar', async () => {
    const c = client();
    const made = await c.create('things', { id: 'X-1', title: 'Nova', status: 'a' });
    expect(made.id).toBe('X-1');
    expect((await c.update('things', 'X-1', { status: 'b' }))).toMatchObject({ title: 'Nova', status: 'b' });
    const replaced = await c.replace('things', 'X-1', { title: 'Só isto' });
    expect(replaced).toEqual({ title: 'Só isto', id: 'X-1' });
    expect(await c.get('things', 'X-1')).toEqual(replaced);
    expect(await c.remove('things', 'X-1')).toEqual({ deleted: true, id: 'X-1' });
    await expect(c.get('things', 'X-1')).rejects.toMatchObject({ status: 404, code: 'nao_encontrado' });
  });

  it('erros da API viram GplusApiError com o código e a mensagem', async () => {
    await expect(client().create('things', { id: 'T-1' })).rejects.toMatchObject({ status: 409, code: 'ja_existe' });
    await expect(client({ key: 'gplus_errada' }).me()).rejects.toMatchObject({ status: 401, code: 'nao_autenticado' });
    await expect(client().list('naoexiste')).rejects.toBeInstanceOf(GplusApiError);
  });

  it('tenta de novo depois de 429 e respeita o Retry-After', async () => {
    mock.rateLimit.remaining = 2;
    const waits: number[] = [];
    const page = await client({ sleep: async (ms) => { waits.push(ms); } }).list('limited');
    expect(page.total).toBe(0);
    expect(waits).toEqual([1000, 1000]);
    mock.rateLimit.remaining = 5;
    await expect(client({ sleep: async () => undefined, retries429: 1 }).list('limited')).rejects.toMatchObject({ status: 429, code: 'limite_excedido' });
    mock.rateLimit.remaining = 0;
  });

  it('servidor desligado vira mensagem clara (status 0)', async () => {
    const dead = new GplusClient({ baseUrl: 'http://127.0.0.1:1', key: GOOD_KEY, timeoutMs: 2000 });
    await expect(dead.me()).rejects.toMatchObject({ status: 0, code: 'sem_conexao' });
  });

  it('resposta que não é JSON não é confundida com sucesso', async () => {
    const err = await client().adminUsers().catch((e: unknown) => e);
    expect(err).toBeInstanceOf(GplusApiError);
    expect((err as GplusApiError).status).toBe(404);
  });

  it('coleção e id não deixam sair do caminho (../ e barras)', () => {
    expect(() => pathSegment('../me', 'Coleção')).toThrow(/inválido/);
    expect(() => pathSegment('a/b', 'Id')).toThrow(/inválido/);
    expect(() => pathSegment('..', 'Id')).toThrow(/inválido/);
    expect(() => pathSegment('', 'Id')).toThrow(/inválido/);
    expect(pathSegment('PRJ-0248', 'Id')).toBe('PRJ-0248');
    expect(pathSegment('a@b.c', 'Id')).toBe('a%40b.c');
  });

  it('entra com e-mail e senha e devolve o cookie da sessão; senha errada é recusada', async () => {
    const cookie = await client({ key: null }).signIn('a@b.c', 'senha-certa');
    expect(cookie).toBe('better-auth.session_token=abc123; outro=1');
    await expect(client({ key: null }).signIn('a@b.c', 'errada')).rejects.toMatchObject({ code: 'login_recusado' });
  });

  it('o login manda a origem do servidor e explica quando ela é recusada', async () => {
    const wrong = new GplusClient({ baseUrl: mock.url.replace('127.0.0.1', 'localhost'), fetchImpl: (u, i) => fetch(String(u).replace('localhost', '127.0.0.1'), i) });
    await expect(wrong.signIn('a@b.c', 'senha-certa')).rejects.toMatchObject({ code: 'origem_recusada' });
  });

  it('o lote /sync devolve o resultado por operação', async () => {
    const out = await client().sync([{ op: 'upsert', collection: 'things', id: 'S-1', data: { title: 'a' } }, { op: 'upsert', collection: 'nada', id: 'S-2' }]);
    expect(out.failed).toBe(1);
    expect(out.results.map((r) => r.ok)).toEqual([true, false]);
  });
});
