import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { GOOD_KEY, READONLY_KEY, startMock, type Mock } from './testing/mock-server';
import { gplus, tempDir, type Persona } from './testing/helpers';

let mock: Mock;
const tmp = tempDir();
let persona: Persona;
const seedThings = () => Array.from({ length: 25 }, (_, i) => ({ id: `T-${i + 1}`, title: `Coisa ${i + 1}`, status: i % 2 ? 'a' : 'b', tags: ['x'] }));

beforeAll(async () => { mock = await startMock({ things: seedThings() }); });
afterAll(async () => { await mock.close(); tmp.clean(); });
beforeEach(() => {
  mock.data.set('things', seedThings());
  mock.calls.length = 0;
  persona = { env: { GPLUS_URL: mock.url, GPLUS_CONFIG: join(tmp.dir, 'config.json'), GPLUS_KEY: GOOD_KEY } };
});

describe('ajuda e uso', () => {
  it('lista os comandos e a ajuda de cada um', async () => {
    const help = await gplus(persona);
    expect(help.code).toBe(0);
    for (const name of ['login', 'whoami', 'list', 'export', 'import', 'keys', 'users', 'audit', 'backup', 'restore', 'seed', 'mcp', 'actions']) expect(help.out).toContain(name);
    expect((await gplus(persona, 'list', '--help')).out).toContain('gplus list <coleção>');
    expect((await gplus(persona, 'help', 'delete')).out).toContain('gplus delete');
    expect((await gplus(persona, '--version')).out.trim()).toMatch(/^\d+\.\d+\.\d+$/);
  });

  it('comando e opção desconhecidos saem com código 2', async () => {
    const a = await gplus(persona, 'voar');
    expect(a.code).toBe(2);
    expect(a.err).toContain('Comando desconhecido');
    const b = await gplus(persona, 'list', 'things', '--nada');
    expect(b.code).toBe(2);
    expect((await gplus(persona, 'get', 'things')).code).toBe(2);
  });
});

describe('login, config e whoami', () => {
  it('login --token valida a chave no servidor e guarda só com permissão do dono', async () => {
    const { GPLUS_KEY: _unused, ...env } = persona.env;
    const p = { env };
    const res = await gplus(p, 'login', '--token', GOOD_KEY);
    expect(res.code).toBe(0);
    expect(res.out).toContain('Marina Teste');
    const saved = JSON.parse(readFileSync(env.GPLUS_CONFIG!, 'utf8')) as { key: string; url: string };
    expect(saved).toMatchObject({ key: GOOD_KEY, url: mock.url });
    const who = await gplus(p, 'whoami');
    expect(who.out).toContain('ARQUITETO');
    expect(who.out).toContain('things');
  });

  it('login recusa chave inválida e chave mal formada, sem guardar nada', async () => {
    const { GPLUS_KEY: _unused, GPLUS_CONFIG: file, ...rest } = persona.env;
    const env = { ...rest, GPLUS_CONFIG: join(tmp.dir, 'outra.json') };
    expect((await gplus({ env }, 'login', '--token', 'qualquer-coisa')).code).toBe(2);
    const bad = await gplus({ env }, 'login', '--token', 'gplus_ERRADA_0123456789abcdefghij');
    expect(bad.code).toBe(1);
    expect(bad.err).toContain('nao_autenticado');
    expect(existsSync(env.GPLUS_CONFIG)).toBe(false);
    expect(file).toBeTruthy();
  });

  it('login --email cria uma chave nova com a senha (que nunca vai na linha de comando)', async () => {
    const { GPLUS_KEY: _unused, ...env } = persona.env;
    const res = await gplus({ env: { ...env, GPLUS_PASSWORD: 'senha-certa' } }, 'login', '--email', 'marina@gplus.local', '--days', '30', '--scopes', 'things:read');
    expect(res.code).toBe(0);
    const create = mock.calls.find((c) => c.path === '/api/v1/keys' && c.method === 'POST')!;
    expect(create.cookie).toContain('session_token=abc123');
    expect(create.body).toMatchObject({ scopes: ['things:read'], expiresInDays: 30 });
    expect(JSON.parse(readFileSync(env.GPLUS_CONFIG!, 'utf8')).key).toContain('gplus_NOVA_');
  });

  it('senha errada: erro claro e nada guardado', async () => {
    const env = { ...persona.env, GPLUS_KEY: undefined, GPLUS_CONFIG: join(tmp.dir, 'sem-senha.json'), GPLUS_PASSWORD: 'errada' };
    const res = await gplus({ env }, 'login', '--email', 'marina@gplus.local');
    expect(res.code).toBe(1);
    expect(res.err).toContain('E-mail ou senha incorretos');
    expect(existsSync(env.GPLUS_CONFIG)).toBe(false);
  });

  it('senha pela entrada (--password-stdin)', async () => {
    const env = { ...persona.env, GPLUS_KEY: undefined, GPLUS_CONFIG: join(tmp.dir, 'stdin.json') };
    const res = await gplus({ env, stdin: 'senha-certa\n' }, 'login', '--email', 'a@b.c', '--password-stdin');
    expect(res.code).toBe(0);
  });

  it('config mostra a chave mascarada, define o endereço e logout esquece a chave', async () => {
    const env = { GPLUS_CONFIG: join(tmp.dir, 'cfg.json') };
    expect((await gplus({ env }, 'config', 'set', 'url', 'http://localhost:3103/')).out).toContain('http://localhost:3103');
    writeFileSync(env.GPLUS_CONFIG, JSON.stringify({ url: mock.url, key: GOOD_KEY }));
    const show = await gplus({ env }, 'config');
    expect(show.out).toContain('gplus_BOA_CH…');
    expect(show.out).not.toContain(GOOD_KEY);
    expect((await gplus({ env }, 'config', 'set', 'key', 'x')).code).toBe(2);
    await gplus({ env }, 'logout');
    expect(JSON.parse(readFileSync(env.GPLUS_CONFIG, 'utf8'))).toEqual({ url: mock.url });
  });

  it('logout --revoke revoga a chave no servidor', async () => {
    const env = { GPLUS_CONFIG: join(tmp.dir, 'rev.json') };
    writeFileSync(env.GPLUS_CONFIG, JSON.stringify({ url: mock.url, key: GOOD_KEY }));
    const res = await gplus({ env }, 'logout', '--revoke');
    expect(res.out).toContain('revogada no servidor');
    expect(mock.calls.some((c) => c.method === 'DELETE' && c.path === '/api/v1/keys/k1')).toBe(true);
  });

  it('sem chave: a API recusa e a CLI mostra a dica de login', async () => {
    const env = { GPLUS_URL: mock.url, GPLUS_CONFIG: join(tmp.dir, 'vazio.json') };
    const res = await gplus({ env }, 'whoami');
    expect(res.code).toBe(1);
    expect(res.err).toContain('gplus login');
  });
});

describe('dados', () => {
  it('list mostra tabela com "Ver mais" de 18 e aceita --after', async () => {
    const res = await gplus(persona, 'list', 'things');
    expect(res.out).toContain('Coisa 1');
    expect(res.out).toContain('18 de 25');
    expect(res.out).toContain('gplus list things --after 18');
    const next = await gplus(persona, 'list', 'things', '--after', '18');
    expect(next.out).toContain('Coisa 25');
    expect(next.out).toContain('7 de 25');
    expect(next.out).not.toContain('Ver mais');
  });

  it('list --json devolve a página inteira; --all junta tudo; filtros e busca funcionam', async () => {
    expect((await gplus(persona, 'list', 'things', '--json')).json<{ items: unknown[]; nextCursor: number }>()).toMatchObject({ nextCursor: 18 });
    expect((await gplus(persona, 'list', 'things', '--all', '--json')).json<{ items: unknown[] }>().items).toHaveLength(25);
    const filtered = (await gplus(persona, 'list', 'things', '--where', 'status=a', '-q', 'coisa', '--json')).json<{ items: { status: string }[] }>();
    expect(filtered.items.every((i) => i.status === 'a')).toBe(true);
    expect(mock.calls.at(-1)?.query).toMatchObject({ status: 'a', q: 'coisa' });
    expect((await gplus(persona, 'list', 'things', '--where', 'semigual')).code).toBe(2);
  });

  it('get, create (--set, --data, --file, stdin), update e delete', async () => {
    expect((await gplus(persona, 'get', 'things', 'T-3')).out).toContain('title: Coisa 3');

    const a = await gplus(persona, 'create', 'things', '--set', 'title=Casa Alfa', '--set', 'budget=120000', '--set', 'tags=["a","b"]', '--set', 'ok=true');
    expect(a.code).toBe(0);
    expect(mock.calls.at(-1)?.body).toEqual({ title: 'Casa Alfa', budget: 120000, tags: ['a', 'b'], ok: true });
    expect((await gplus(persona, 'create', 'things', '--data', '{"id":"D-1","title":"Dado"}')).out).toContain('things/D-1');
    const file = join(tmp.dir, 'registro.json');
    writeFileSync(file, '{"id":"F-1","title":"Arquivo"}');
    expect((await gplus(persona, 'create', 'things', '--file', file)).out).toContain('things/F-1');
    expect((await gplus({ ...persona, stdin: '{"id":"P-1","title":"Pipe"}' }, 'create', 'things')).out).toContain('things/P-1');
    expect(mock.data.get('things')?.some((r) => r.id === 'P-1')).toBe(true);

    expect((await gplus(persona, 'create', 'things')).code).toBe(2);
    expect((await gplus(persona, 'create', 'things', '--data', '{ruim')).err).toContain('JSON inválido');
    expect((await gplus(persona, 'create', 'things', '--data', '[1]')).code).toBe(2);
    expect((await gplus(persona, 'create', 'things', '--data', '{"id":"T-1"}')).err).toContain('ja_existe');

    const up = await gplus(persona, 'update', 'things', 'T-3', '--set', 'status=Concluído');
    expect(up.out).toContain('Alterado things/T-3');
    expect(mock.data.get('things')?.find((r) => r.id === 'T-3')).toMatchObject({ title: 'Coisa 3', status: 'Concluído' });
    await gplus(persona, 'update', 'things', 'T-3', '--data', '{"title":"Só"}', '--replace');
    expect(mock.data.get('things')?.find((r) => r.id === 'T-3')).toEqual({ title: 'Só', id: 'T-3' });
    expect((await gplus(persona, 'update', 'things', 'T-3')).code).toBe(2);
  });

  it('delete pede confirmação: sem --yes e sem terminal recusa; com resposta "n" cancela; "s" apaga', async () => {
    expect((await gplus(persona, 'delete', 'things', 'T-1')).code).toBe(2);
    expect(mock.data.get('things')).toHaveLength(25);
    expect((await gplus({ ...persona, answers: ['n'] }, 'delete', 'things', 'T-1')).out).toContain('Cancelado');
    expect(mock.data.get('things')).toHaveLength(25);
    expect((await gplus({ ...persona, answers: ['s'] }, 'delete', 'things', 'T-1')).out).toContain('Apagado things/T-1');
    expect((await gplus(persona, 'delete', 'things', 'T-2', '--yes')).code).toBe(0);
    expect(mock.data.get('things')).toHaveLength(23);
    expect((await gplus(persona, 'delete', 'things', 'T-2', '--yes')).code).toBe(1);
  });

  it('chave só de leitura: escrita volta com a explicação de permissão', async () => {
    const ro = { ...persona, env: { ...persona.env, GPLUS_KEY: READONLY_KEY } };
    expect((await gplus(ro, 'list', 'things')).code).toBe(0);
    const res = await gplus(ro, 'create', 'things', '--set', 'title=x');
    expect(res.code).toBe(1);
    expect(res.err).toContain('sem_permissao');
    expect(res.err).toContain('gplus whoami');
    const asJson = await gplus(ro, 'delete', 'things', 'T-1', '--yes', '--json');
    expect(JSON.parse(asJson.err)).toMatchObject({ error: { code: 'sem_permissao', status: 403 } });
  });

  it('manda X-Gplus-Via: cli em tudo', async () => {
    await gplus(persona, 'list', 'things');
    await gplus(persona, 'whoami');
    expect(mock.calls.length).toBeGreaterThan(1);
    expect(mock.calls.every((c) => c.via === 'cli')).toBe(true);
  });
});

describe('exportar e importar', () => {
  it('export salva JSON; import recria o que foi apagado e ignora o que já existe', async () => {
    const out = join(tmp.dir, 'things.json');
    const res = await gplus(persona, 'export', 'things', '--out', out);
    expect(res.code).toBe(0);
    const exported = JSON.parse(readFileSync(out, 'utf8')) as { id: string }[];
    expect(exported).toHaveLength(25);

    mock.data.set('things', mock.data.get('things')!.filter((r) => !['T-1', 'T-2'].includes(r.id)));
    const imp = await gplus(persona, 'import', 'things', out);
    expect(imp.out).toContain('2 criados');
    expect(imp.out).toContain('23 já existiam');
    expect(mock.data.get('things')).toHaveLength(25);
  });

  it('export em stdout, ndjson, --all em pasta com manifesto e dry-run', async () => {
    expect(JSON.parse((await gplus(persona, 'export', 'things')).out)).toHaveLength(25);
    const nd = join(tmp.dir, 'things.ndjson');
    await gplus(persona, 'export', 'things', '--format', 'ndjson', '--out', nd);
    expect(readFileSync(nd, 'utf8').trim().split('\n')).toHaveLength(25);
    expect((await gplus(persona, 'export', 'things', '--format', 'xml')).code).toBe(2);

    const folder = join(tmp.dir, 'tudo');
    const all = await gplus(persona, 'export', '--all', '--out', folder);
    expect(all.out).toContain('things');
    expect(existsSync(join(folder, 'things.json'))).toBe(true);
    expect(JSON.parse(readFileSync(join(folder, 'manifesto.json'), 'utf8')).collections[0]).toMatchObject({ collection: 'things', count: 25 });

    const dry = await gplus(persona, 'import', 'things', nd, '--dry-run');
    expect(dry.out).toContain('25 registros lidos');
    expect(mock.calls.filter((c) => c.method === 'POST')).toHaveLength(0);
  });

  it('import --upsert grava em lote pelo /sync e cria os sem id', async () => {
    const file = join(tmp.dir, 'novos.json');
    writeFileSync(file, JSON.stringify([{ id: 'T-1', title: 'Trocada' }, { id: 'N-1', title: 'Nova' }, { title: 'Sem id' }, { id: 'X', _meta: { ownerId: 'u1' }, title: 'Com meta' }]));
    const res = await gplus(persona, 'import', 'things', file, '--upsert');
    expect(res.code).toBe(0);
    expect(res.out).toContain('3 gravados');
    expect(res.out).toContain('1 criados');
    expect(mock.calls.filter((c) => c.path === '/api/v1/sync')).toHaveLength(1);
    expect(mock.data.get('things')?.find((r) => r.id === 'T-1')).toMatchObject({ title: 'Trocada' });
    expect(mock.data.get('things')?.find((r) => r.id === 'X')).not.toHaveProperty('_meta');
  });

  it('import com erro devolve código 1 e lista os erros; arquivo ruim é erro de uso', async () => {
    const file = join(tmp.dir, 'com-erro.json');
    writeFileSync(file, JSON.stringify([{ id: 'E-1', title: 'ok' }, { id: 'E-2', invalid: true }]));
    const res = await gplus(persona, 'import', 'things', file);
    expect(res.code).toBe(1);
    expect(res.out).toContain('1 criados');
    expect(res.out).toContain('#2 (E-2)');
    expect((await gplus(persona, 'import', 'things', join(tmp.dir, 'nao-existe.json'))).code).toBe(2);
    writeFileSync(file, '[1,2]');
    expect((await gplus(persona, 'import', 'things', file)).code).toBe(2);
  });

  it('import aceita ndjson e {items:[...]} (a resposta de uma lista)', async () => {
    const a = join(tmp.dir, 'a.ndjson');
    writeFileSync(a, '{"id":"ND-1","title":"um"}\n{"id":"ND-2","title":"dois"}\n');
    expect((await gplus(persona, 'import', 'things', a)).out).toContain('2 criados');
    const b = join(tmp.dir, 'b.json');
    writeFileSync(b, JSON.stringify({ items: [{ id: 'IT-1', title: 'x' }], total: 1 }));
    expect((await gplus(persona, 'import', 'things', b)).out).toContain('1 criados');
  });
});

describe('chaves, administração e IA', () => {
  it('keys list e revoke', async () => {
    expect((await gplus(persona, 'keys')).out).toContain('Chave antiga');
    expect((await gplus(persona, 'keys', 'revoke', 'k1')).out).toContain('revogada');
    expect((await gplus(persona, 'keys', 'revoke', 'zzz')).code).toBe(1);
  });

  it('keys create usa a sessão (senha), mostra o valor uma vez e --save guarda', async () => {
    const env = { ...persona.env, GPLUS_PASSWORD: 'senha-certa', GPLUS_CONFIG: join(tmp.dir, 'save.json') };
    const res = await gplus({ env }, 'keys', 'create', 'ChatGPT da Maria', '--email', 'm@x.c', '--days', '90', '--save');
    expect(res.out).toContain('gplus_NOVA_');
    expect(res.out).toContain('aparece só desta vez');
    expect(JSON.parse(readFileSync(env.GPLUS_CONFIG, 'utf8')).key).toContain('gplus_NOVA_');
    expect((await gplus({ env }, 'keys', 'create')).code).toBe(2);
  });

  it('users, audit, backup e restore avisam com clareza quando o servidor ainda não tem a rota', async () => {
    for (const argv of [['users'], ['audit'], ['backup', 'list'], ['backup', 'create'], ['restore', 'B1', '--yes']]) {
      const res = await gplus(persona, ...argv);
      expect(res.code, argv.join(' ')).toBe(1);
      expect(res.err).toContain('ainda não tem');
    }
    expect((await gplus(persona, 'users', 'set', 'u1')).code).toBe(2);
    expect((await gplus(persona, 'users', 'set', 'u1', '--role', 'REI')).code).toBe(2);
    expect((await gplus(persona, 'users', 'list', '--role', 'REI')).code).toBe(2);
    expect((await gplus(persona, 'restore', 'B1')).code).toBe(2); // sem --yes e sem terminal
  });

  it('collections e dashboard', async () => {
    expect((await gplus(persona, 'collections')).out).toContain('Coisas');
    expect((await gplus(persona, 'dashboard', '--json')).json<{ role: string }>().role).toBe('ARQUITETO');
  });

  it('actions gera o pacote do ChatGPT (genérico ou do servidor, com aviso de localhost)', async () => {
    const folder = join(tmp.dir, 'chatgpt');
    const res = await gplus(persona, 'actions', '--out', folder, '--public-url', 'https://g.exemplo.com');
    expect(res.code).toBe(0);
    const spec = JSON.parse(readFileSync(join(folder, 'openapi.json'), 'utf8'));
    expect(spec.servers[0].url).toBe('https://g.exemplo.com');
    expect(readFileSync(join(folder, 'LEIA-ME.md'), 'utf8')).not.toContain('é local');
    expect(readFileSync(join(folder, 'instrucoes-gpt.md'), 'utf8')).toContain('whoAmI');

    const live = await gplus(persona, 'actions', '--out', join(tmp.dir, 'live'), '--live');
    expect(live.out).toContain('só enxerga endereços públicos');
    const liveSpec = JSON.parse(readFileSync(join(tmp.dir, 'live', 'openapi.json'), 'utf8'));
    expect(liveSpec.paths['/api/v1/me'].get.summary.length).toBeLessThanOrEqual(300);
    expect(readFileSync(join(tmp.dir, 'live', 'LEIA-ME.md'), 'utf8')).toContain('é local');
    expect((await gplus(persona, 'actions', '--public-url', 'ftp://x')).code).toBe(2);
  });

  it('mcp sem chave é erro de uso', async () => {
    const res = await gplus({ env: { GPLUS_URL: mock.url, GPLUS_CONFIG: join(tmp.dir, 'nada.json') } }, 'mcp');
    expect(res.code).toBe(2);
    expect(res.err).toContain('GPLUS_KEY');
  });
});
