/*
 * Administração: users, audit, backup, restore, seed.
 * users, audit, backup e restore usam rotas de administração do servidor (/api/v1/admin/...),
 * que só a conta ADMIN consegue chamar. O `seed` roda no próprio computador do servidor.
 */
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { GplusApiError } from '../lib/client';
import { confirm, need, type Command } from '../lib/command';
import { UsageError } from '../lib/io';
import { cell, table, when } from '../lib/output';

export const ROLES = ['CLIENTE', 'ARQUITETO', 'LOJISTA', 'PARCEIRO', 'COLABORADOR', 'ADMIN'] as const;

/** Rota de administração ainda não existe no servidor: mensagem clara em vez de "404". */
async function adminCall<T>(run: () => Promise<T>, what: string): Promise<T> {
  try {
    return await run();
  } catch (e) {
    if (e instanceof GplusApiError && e.status === 404 && e.code !== 'nao_encontrado') {
      throw new GplusApiError(404, 'rota_indisponivel', `Este servidor ainda não tem ${what}. Atualize o servidor para a versão com a API de administração.`);
    }
    throw e;
  }
}

export const users: Command = {
  name: 'users',
  summary: 'Contas da plataforma (só administração): listar por perfil e situação',
  usage: ['gplus users [list] [--role LOJISTA] [--status ativo] [--limit 18] [--after <cursor>]'],
  options: { role: { type: 'string' }, status: { type: 'string' }, limit: { type: 'string' }, after: { type: 'string' } },
  async run(ctx) {
    const action = ctx.positionals[0] ?? 'list';
    if (action !== 'list') throw new UsageError(`Ação desconhecida: "${action}".`, 'Por enquanto só existe: list (mudar perfil de uma conta ainda é feito pelo servidor).');
    const role = ctx.str('role')?.toUpperCase();
    if (role && !(ROLES as readonly string[]).includes(role)) throw new UsageError(`Perfil inválido: ${role}.`, `Perfis: ${ROLES.join(', ')}`);
    const page = await adminCall(() => ctx.client().adminUsers({ role, status: ctx.str('status'), limit: ctx.num('limit'), after: ctx.str('after') }), 'a lista de contas');
    const more = page.nextCursor ? `Ver mais: gplus users list --after ${page.nextCursor}\n` : '';
    ctx.print(
      `${page.items.length ? table(['id', 'nome', 'e-mail', 'perfil', 'situação', 'loja'], page.items.map((u) => [cell(u.id, 26), cell(u.name), cell(u.email, 32), cell(u.role), cell(u.status), cell(u.storeSlug)])) : '(nenhuma conta)\n'}\n${page.items.length} de ${page.total}\n${more}`,
      page,
    );
  },
};

export const audit: Command = {
  name: 'audit',
  summary: 'Auditoria: quem mudou o quê, e por qual meio (site, api, cli, mcp)',
  usage: ['gplus audit [--collection projects] [--via mcp] [--action update] [--actor <id>] [--limit 18] [--after <cursor>]'],
  options: { collection: { type: 'string' }, via: { type: 'string' }, action: { type: 'string' }, actor: { type: 'string' }, limit: { type: 'string' }, after: { type: 'string' } },
  async run(ctx) {
    const page = await adminCall(
      () => ctx.client().adminAudit({ collection: ctx.str('collection'), via: ctx.str('via'), action: ctx.str('action'), actorId: ctx.str('actor'), limit: ctx.num('limit'), after: ctx.str('after') }),
      'a consulta de auditoria',
    );
    const more = page.nextCursor ?`Ver mais: gplus audit --after ${page.nextCursor}\n` : '';
    ctx.print(
      `${page.items.length ? table(['quando', 'quem', 'meio', 'ação', 'o quê'], page.items.map((a) => [when(String(a.at ?? '')), cell(a.actorRole, 12), cell(a.via, 6), cell(a.action, 14), cell(a.summary, 60)])) : '(nada registrado)\n'}\n${page.items.length} de ${page.total}\n${more}`,
      page,
    );
  },
};

export const backup: Command = {
  name: 'backup',
  summary: 'Cópias de segurança do banco (só administração): criar e listar',
  usage: ['gplus backup create [--note "antes de importar"]', 'gplus backup list'],
  options: { note: { type: 'string' } },
  async run(ctx) {
    const action = ctx.positionals[0] ?? 'list';
    const client = ctx.client();
    if (action === 'create') {
      const made = await adminCall(() => client.adminCreateBackup({ note: ctx.str('note') }), 'o backup pela API');
      return void ctx.print(`Backup criado: ${String(made.id ?? '')}\n`, made);
    }
    if (action === 'list') {
      const { items } = await adminCall(() => client.adminBackups(), 'o backup pela API');
      return void ctx.print(
        items.length ? table(['id', 'criado em', 'tipo', 'tamanho', 'nota'], items.map((b) => [cell(b.id, 28), when(String(b.createdAt ?? '')), cell(b.kind), cell(b.sizeBytes ?? b.size), cell(b.note)])) : '(nenhum backup)\n',
        { items },
      );
    }
    throw new UsageError(`Ação desconhecida: "${action}".`, 'Use: create ou list');
  },
};

export const restore: Command = {
  name: 'restore',
  summary: 'Restaura o banco a partir de um backup (substitui os dados atuais)',
  usage: ['gplus restore <id-do-backup> [--yes]'],
  options: { yes: { type: 'boolean', short: 'y' } },
  async run(ctx) {
    const id = need(ctx, 0, 'o id do backup (veja: gplus backup list)', 'gplus restore <id-do-backup>');
    if (!(await confirm(ctx, `Restaurar o backup ${id}? Os dados atuais serão substituídos (o servidor guarda uma cópia antes).`))) return void ctx.print('Cancelado.\n', { cancelled: true });
    const done = await adminCall(() => ctx.client().adminRestoreBackup(id), 'a restauração pela API');
    ctx.print(`Backup ${id} restaurado.\n`, done);
  },
};

export const seed: Command = {
  name: 'seed',
  summary: 'Carrega os dados de demonstração no banco local (roda neste computador, não pela API)',
  usage: ['gplus seed'],
  async run(ctx) {
    const serverDir = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
    const script = resolve(serverDir, 'scripts', 'seed.ts');
    if (!existsSync(script)) throw new UsageError('Não encontrei scripts/seed.ts. O comando seed só funciona dentro da pasta do servidor.');
    if (ctx.io.env.NODE_ENV === 'production' && ctx.io.env.SEED_DEMO !== '1') throw new UsageError('Seed de demonstração bloqueado em produção (defina SEED_DEMO=1 para forçar).');
    const tsx = createRequire(import.meta.url).resolve('tsx/cli');
    const r = spawnSync(process.execPath, [tsx, script], { cwd: serverDir, encoding: 'utf8', windowsHide: true, env: { ...process.env, ...ctx.io.env } });
    if (r.status !== 0) throw new Error(`O seed falhou:\n${`${r.stdout ?? ''}${r.stderr ?? ''}`.trim()}`);
    ctx.print(`${(r.stdout ?? '').trim()}\n`, { ok: true, output: (r.stdout ?? '').trim() });
  },
};
