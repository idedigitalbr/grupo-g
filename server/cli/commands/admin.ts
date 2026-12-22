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
  usage: [
    'gplus users [list] [--role LOJISTA] [--status ativo] [--limit 18] [--after <cursor>]',
    'gplus users set <id> [--role LOJISTA] [--status ativo|pendente|suspenso] [--store breton|none] [--professional slug|none] [--yes]',
  ],
  options: { role: { type: 'string' }, status: { type: 'string' }, limit: { type: 'string' }, after: { type: 'string' }, store: { type: 'string' }, professional: { type: 'string' }, yes: { type: 'boolean', short: 'y' } },
  async run(ctx) {
    const action = ctx.positionals[0] ?? 'list';
    if (action === 'set') {
      const id = ctx.positionals[1];
      if (!id) throw new UsageError('Falta o id da conta.', 'Use: gplus users set <id> --role LOJISTA');
      const patch: { role?: string; status?: string; storeSlug?: string | null; professionalSlug?: string | null } = {};
      const newRole = ctx.str('role')?.toUpperCase();
      if (newRole) {
        if (!(ROLES as readonly string[]).includes(newRole)) throw new UsageError(`Perfil inválido: ${newRole}.`, `Perfis: ${ROLES.join(', ')}`);
        patch.role = newRole;
      }
      if (ctx.str('status')) patch.status = ctx.str('status');
      if (ctx.str('store')) patch.storeSlug = ctx.str('store') === 'none' ? null : ctx.str('store');
      if (ctx.str('professional')) patch.professionalSlug = ctx.str('professional') === 'none' ? null : ctx.str('professional');
      if (!Object.keys(patch).length) throw new UsageError('Nada para alterar.', 'Informe --role, --status, --store ou --professional.');
      if (!(await confirm(ctx, `Alterar a conta ${id}: ${JSON.stringify(patch)}?`))) return void ctx.print('Cancelado.\n', { cancelled: true });
      const updated = await adminCall(() => ctx.client().adminUpdateUser(id, patch), 'a alteração de contas');
      ctx.print(`Conta atualizada: ${String(updated.email)} → ${String(updated.role)} (${String(updated.status)})\n`, updated);
      return;
    }
    if (action !== 'list') throw new UsageError(`Ação desconhecida: "${action}".`, 'Ações: list, set.');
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
  usage: ['gplus backup create [--note "antes de importar"] [--kind json|pg_dump|auto]', 'gplus backup list', 'gplus backup show <id>   (confere o tamanho e o checksum do arquivo)'],
  options: { note: { type: 'string' }, kind: { type: 'string' } },
  async run(ctx) {
    const action = ctx.positionals[0] ?? 'list';
    const client = ctx.client();
    if (action === 'create') {
      const kind = ctx.str('kind');
      if (kind && !['json', 'pg_dump', 'auto'].includes(kind)) throw new UsageError('--kind precisa ser json, pg_dump ou auto.');
      const made = await adminCall(() => client.adminCreateBackup({ note: ctx.str('note'), kind: kind as 'json' | 'pg_dump' | 'auto' | undefined }), 'o backup pela API');
      return void ctx.print(`Backup criado: ${String(made.id ?? '')}\n`, made);
    }
    if (action === 'list') {
      const { items, pgDump } = await adminCall(() => client.adminBackups(), 'o backup pela API');
      return void ctx.print(
        `${items.length ? table(['id', 'criado em', 'tipo', 'origem', 'tamanho (bytes)', 'nota'], items.map((b) => [cell(b.id, 28), when(String(b.createdAt ?? '')), cell(b.kind), cell(b.origin), cell(b.sizeBytes), cell(b.note)])) : '(nenhum backup)\n'}${pgDump === undefined ? '' : `\npg_dump neste servidor: ${pgDump ? 'sim' : 'não (usa o formato JSON)'}\n`}`,
        { items, pgDump },
      );
    }
    if (action === 'show') {
      const id = need(ctx, 1, 'o id do backup', 'gplus backup show <id>');
      const info = await adminCall(() => client.adminBackup(id), 'o backup pela API');
      const integrity = (info.integrity ?? {}) as { ok?: boolean; reason?: string };
      return void ctx.print(`Backup ${id}: ${String(info.kind ?? '')} de ${when(String(info.createdAt ?? ''))}\nIntegridade: ${integrity.ok ? 'ok' : `PROBLEMA (${integrity.reason ?? 'desconhecido'})`}\n`, info);
    }
    throw new UsageError(`Ação desconhecida: "${action}".`, 'Use: create, list ou show');
  },
};

export const restore: Command = {
  name: 'restore',
  summary: 'Restaura o banco a partir de um backup (substitui os dados atuais)',
  usage: ['gplus restore <id-do-backup> --dry-run   (só confere e mostra o que mudaria)', 'gplus restore <id-do-backup> [--yes]'],
  options: { yes: { type: 'boolean', short: 'y' }, 'dry-run': { type: 'boolean' } },
  async run(ctx) {
    const id = need(ctx, 0, 'o id do backup (veja: gplus backup list)', 'gplus restore <id-do-backup>');
    if (ctx.flag('dry-run')) {
      const preview = await adminCall(() => ctx.client().adminRestoreBackup(id, { dryRun: true }), 'a restauração pela API');
      return void ctx.print(`Teste da restauração de ${id} (nada foi alterado):\n${JSON.stringify(preview, null, 2)}\n`, preview);
    }
    if (!(await confirm(ctx, `Restaurar o backup ${id}? Os dados atuais serão substituídos (o servidor guarda uma cópia antes).`))) return void ctx.print('Cancelado.\n', { cancelled: true });
    const done = await adminCall(() => ctx.client().adminRestoreBackup(id), 'a restauração pela API');
    ctx.print(`Backup ${id} restaurado.\n${JSON.stringify(done, null, 2)}\n`, done);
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
