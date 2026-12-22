/* login, logout, whoami, config, keys, collections */
import { hostname } from 'node:os';
import type { GplusClient } from '../lib/client';
import { clearConfig, configPath, maskKey, normalizeUrl, readConfig, writeConfig } from '../lib/config';
import { need, type Command, type Ctx } from '../lib/command';
import { UsageError } from '../lib/io';
import { table, when } from '../lib/output';

const KEY_RE = /^gplus_[A-Za-z0-9_-]{20,}$/;

/** Senha: `--password-stdin`, variável GPLUS_PASSWORD ou pergunta com o texto escondido. Nunca por opção (aparece no histórico). */
async function readPassword(ctx: Ctx): Promise<string> {
  if (ctx.flag('password-stdin')) {
    const piped = await ctx.io.readStdin();
    const line = piped?.split(/\r?\n/)[0];
    if (!line) throw new UsageError('--password-stdin: nenhuma senha chegou pela entrada.');
    return line;
  }
  const fromEnv = ctx.io.env.GPLUS_PASSWORD;
  if (fromEnv) return fromEnv;
  const typed = await ctx.io.ask('Senha: ', { secret: true });
  if (!typed) throw new UsageError('Sem senha. Use --password-stdin ou a variável GPLUS_PASSWORD (a senha nunca vai em opção de linha de comando).');
  return typed;
}

async function readEmail(ctx: Ctx): Promise<string> {
  const email = ctx.str('email') ?? ctx.io.env.GPLUS_EMAIL ?? (await ctx.io.ask('E-mail: '));
  if (!email?.trim()) throw new UsageError('Faltou o e-mail (--email).');
  return email.trim();
}

function scopesOf(ctx: Ctx): string[] | undefined {
  const raw = ctx.str('scopes');
  return raw ? raw.split(',').map((s) => s.trim()).filter(Boolean) : undefined;
}

/** Entra com e-mail e senha só para criar uma chave de acesso (a senha não é guardada em lugar nenhum). */
async function createKeyWithPassword(ctx: Ctx, client: GplusClient, name: string) {
  const email = await readEmail(ctx);
  const password = await readPassword(ctx);
  const cookie = await client.signIn(email, password);
  return { email, created: await client.createKey({ name, scopes: scopesOf(ctx), expiresInDays: ctx.num('days') }, cookie) };
}

export const login: Command = {
  name: 'login',
  summary: 'Guarda a chave de acesso (ou cria uma a partir do e-mail e senha)',
  usage: [
    'gplus login --token gplus_xxxxx [--url http://localhost:3100]',
    'gplus login --email voce@exemplo.com [--password-stdin] [--name "Meu PC"] [--days 90] [--scopes projects:read,leads:write]',
  ],
  options: {
    token: { type: 'string' },
    email: { type: 'string' },
    'password-stdin': { type: 'boolean' },
    name: { type: 'string' },
    days: { type: 'string' },
    scopes: { type: 'string' },
  },
  async run(ctx) {
    const client = ctx.client();
    const stored = readConfig(ctx.io.env);
    let key = ctx.str('token');
    let created: { id: string; prefix: string } | null = null;

    if (!key && (ctx.str('email') || ctx.io.env.GPLUS_EMAIL)) {
      const made = await createKeyWithPassword(ctx, client, ctx.str('name') ?? `CLI em ${hostname()}`);
      key = made.created.key;
      created = made.created;
    }
    if (!key) {
      const typed = await ctx.io.ask('Cole a chave de acesso (gplus_...): ', { secret: true });
      if (!typed) throw new UsageError('Faltou a chave.', 'Use: gplus login --token gplus_xxxxx   ou   gplus login --email voce@exemplo.com');
      key = typed.trim();
    }
    if (!KEY_RE.test(key)) throw new UsageError('Isto não parece uma chave do G+ (ela começa com gplus_).');

    const me = await ctx.client().request<Awaited<ReturnType<GplusClient['me']>>>('GET', '/api/v1/me', { headers: { Authorization: `Bearer ${key}` }, auth: false });
    const file = writeConfig({ ...stored, url: ctx.connection.url, key, user: { name: me.name, role: me.role, email: me.email } }, ctx.io.env);
    ctx.print(
      `Entrou como ${me.name} (${me.role}) em ${ctx.connection.url}\n${created ? `Chave criada: ${created.prefix}… (o valor completo foi guardado em ${file})\n` : `Chave guardada em ${file}\n`}`,
      { ok: true, name: me.name, role: me.role, email: me.email, url: ctx.connection.url, configFile: file, keyId: created?.id ?? null },
    );
  },
};

export const logout: Command = {
  name: 'logout',
  summary: 'Esquece a chave guardada (com --revoke, revoga também no servidor)',
  usage: ['gplus logout [--revoke]'],
  options: { revoke: { type: 'boolean' } },
  async run(ctx) {
    const stored = readConfig(ctx.io.env);
    let revoked = false;
    if (ctx.flag('revoke') && stored.key) {
      const client = ctx.client();
      const keys = await client.keys();
      const mine = keys.find((k) => !k.revokedAt && stored.key!.startsWith(k.prefix));
      if (mine) {
        await client.revokeKey(mine.id);
        revoked = true;
      }
    }
    if (stored.url) writeConfig({ url: stored.url }, ctx.io.env);
    else clearConfig(ctx.io.env);
    ctx.print(`Chave removida deste computador.${revoked ? ' Ela também foi revogada no servidor.' : ''}\n`, { ok: true, revoked });
  },
};

export const whoami: Command = {
  name: 'whoami',
  summary: 'Mostra quem você é para o servidor e o que seu perfil pode fazer',
  usage: ['gplus whoami [--json]'],
  async run(ctx) {
    const me = await ctx.client().me();
    const rows = Object.entries(me.collections).map(([name, c]) => [name, c.label, c.create ? 'sim' : '-', c.update ? 'sim' : '-', c.delete ? 'sim' : '-']);
    const text = [
      `Nome:     ${me.name}`,
      `E-mail:   ${me.email}`,
      `Perfil:   ${me.role}`,
      me.storeSlug ? `Loja:     ${me.storeSlug}` : null,
      me.professionalSlug ? `Perfil público: ${me.professionalSlug}` : null,
      `Servidor: ${ctx.connection.url}`,
      `Acesso:   ${me.via}${me.scopes.length ? ` (escopos: ${me.scopes.join(', ')})` : ' (todos os escopos do perfil)'}`,
      '',
      'Coleções que você lê (e o que pode mudar):',
      table(['coleção', 'nome', 'criar', 'editar', 'apagar'], rows).trimEnd(),
      '',
    ].filter((l) => l !== null).join('\n');
    ctx.print(text, me);
  },
};

export const collections: Command = {
  name: 'collections',
  summary: 'Lista as coleções que você pode ler',
  usage: ['gplus collections [--json]'],
  async run(ctx) {
    const items = await ctx.client().collections();
    ctx.print(
      table(['coleção', 'nome', 'pública', 'criar', 'editar', 'apagar'], items.map((c) => [c.name, c.label, c.public ? 'sim' : '-', c.create ? 'sim' : '-', c.update ? 'sim' : '-', c.delete ? 'sim' : '-'])),
      { items },
    );
  },
};

export const config: Command = {
  name: 'config',
  summary: 'Mostra ou muda o endereço do servidor guardado neste computador',
  usage: ['gplus config [show]', 'gplus config set url http://localhost:3100', 'gplus config unset key|url', 'gplus config path'],
  async run(ctx) {
    const action = ctx.positionals[0] ?? 'show';
    const stored = readConfig(ctx.io.env);
    if (action === 'path') return void ctx.print(`${configPath(ctx.io.env)}\n`, { path: configPath(ctx.io.env) });
    if (action === 'show') {
      const c = ctx.connection;
      const info = { servidor: c.url, servidorVemDe: c.source.url, chave: maskKey(c.key), chaveVemDe: c.source.key, arquivo: configPath(ctx.io.env), usuarioSalvo: stored.user ?? null };
      return void ctx.print(
        [`Servidor: ${info.servidor}  (de: ${info.servidorVemDe})`, `Chave:    ${info.chave}  (de: ${info.chaveVemDe})`, stored.user ? `Conta:    ${stored.user.name} (${stored.user.role})` : null, `Arquivo:  ${info.arquivo}`, ''].filter((l) => l !== null).join('\n'),
        info,
      );
    }
    if (action === 'set') {
      const field = need(ctx, 1, 'o campo (url)', 'gplus config set url <endereço>');
      const value = need(ctx, 2, 'o valor', 'gplus config set url <endereço>');
      if (field !== 'url') throw new UsageError('Só o endereço (url) pode ser definido aqui. A chave é guardada por: gplus login');
      const url = normalizeUrl(value);
      writeConfig({ ...stored, url }, ctx.io.env);
      return void ctx.print(`Servidor definido: ${url}\n`, { ok: true, url });
    }
    if (action === 'unset') {
      const field = need(ctx, 1, 'o campo (key ou url)', 'gplus config unset key|url');
      if (field !== 'key' && field !== 'url') throw new UsageError('Use: gplus config unset key  ou  gplus config unset url');
      const next = { ...stored };
      delete next[field];
      if (field === 'key') delete next.user;
      writeConfig(next, ctx.io.env);
      return void ctx.print(`Removido: ${field}\n`, { ok: true });
    }
    throw new UsageError(`Ação desconhecida: "${action}".`, 'Use: show, set, unset ou path');
  },
};

export const keys: Command = {
  name: 'keys',
  summary: 'Chaves de acesso da sua conta: listar, criar e revogar',
  usage: [
    'gplus keys list',
    'gplus keys create "Nome da chave" --email voce@exemplo.com [--password-stdin] [--days 90] [--scopes projects:read,leads:write] [--save]',
    'gplus keys revoke <id>',
  ],
  options: {
    email: { type: 'string' },
    'password-stdin': { type: 'boolean' },
    days: { type: 'string' },
    scopes: { type: 'string' },
    save: { type: 'boolean' },
  },
  async run(ctx) {
    const action = ctx.positionals[0] ?? 'list';
    const client = ctx.client();
    if (action === 'list') {
      const items = await client.keys();
      return void ctx.print(
        items.length
          ? table(['id', 'nome', 'início da chave', 'escopos', 'validade', 'último uso', 'situação'], items.map((k) => [k.id, k.name, `${k.prefix}…`, k.scopes.join(',') || '(todos)', when(k.expiresAt), when(k.lastUsedAt), k.revokedAt ? 'revogada' : 'ativa']))
          : '(nenhuma chave)\n',
        { items },
      );
    }
    if (action === 'create') {
      const name = need(ctx, 1, 'o nome da chave', 'gplus keys create "Nome da chave" --email ...');
      const { created } = await createKeyWithPassword(ctx, client, name);
      if (ctx.flag('save')) {
        const me = await ctx.client().request<Awaited<ReturnType<GplusClient['me']>>>('GET', '/api/v1/me', { headers: { Authorization: `Bearer ${created.key}` }, auth: false });
        writeConfig({ ...readConfig(ctx.io.env), url: ctx.connection.url, key: created.key, user: { name: me.name, role: me.role, email: me.email } }, ctx.io.env);
      }
      return void ctx.print(
        `Chave criada: ${created.name}\n\n  ${created.key}\n\nGuarde agora: este valor aparece só desta vez.${ctx.flag('save') ? '\nEla foi guardada neste computador (gplus login).' : ''}\n`,
        created,
      );
    }
    if (action === 'revoke') {
      const id = need(ctx, 1, 'o id da chave', 'gplus keys revoke <id>');
      const done = await client.revokeKey(id);
      return void ctx.print(`Chave ${done.id} revogada.\n`, done);
    }
    throw new UsageError(`Ação desconhecida: "${action}".`, 'Use: list, create ou revoke');
  },
};

