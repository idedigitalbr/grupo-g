/*
 * gplus: linha de comando do Grupo G+.
 * Uso: gplus <comando> [opções]. `gplus --help` lista tudo.
 * Fala com a API v1 do servidor usando a chave de acesso do perfil de quem roda (nada de acesso direto ao banco).
 */
import { pathToFileURL } from 'node:url';
import { actions, dashboard, mcp } from './commands/ai';
import { audit, backup, restore, seed, users } from './commands/admin';
import { collections, config, keys, login, logout, whoami } from './commands/auth';
import { create, exportCmd, get, importCmd, list, remove, update } from './commands/data';
import { GplusApiError } from './lib/client';
import { buildCtx, type Command } from './lib/command';
import { processIo, UsageError, type Io } from './lib/io';
import { json } from './lib/output';

export const VERSION = '0.1.0';

export const COMMANDS: Command[] = [login, logout, whoami, config, collections, list, get, create, update, remove, exportCmd, importCmd, dashboard, keys, users, audit, backup, restore, seed, mcp, actions];

const GROUPS: [string, string[]][] = [
  ['Conta', ['login', 'logout', 'whoami', 'config', 'keys']],
  ['Dados', ['collections', 'list', 'get', 'create', 'update', 'delete', 'export', 'import', 'dashboard']],
  ['Administração (perfil ADMIN)', ['users', 'audit', 'backup', 'restore', 'seed']],
  ['Inteligência artificial', ['mcp', 'actions']],
];

export function helpText(): string {
  const byName = new Map(COMMANDS.map((c) => [c.name, c]));
  const lines = [`gplus ${VERSION}: linha de comando do Grupo G+`, '', 'Uso: gplus <comando> [opções]', ''];
  for (const [title, names] of GROUPS) {
    lines.push(`${title}:`);
    for (const n of names) lines.push(`  ${n.padEnd(12)} ${byName.get(n)?.summary ?? ''}`);
    lines.push('');
  }
  lines.push(
    'Opções de todos os comandos:',
    '  --url <endereço>   servidor (padrão: GPLUS_URL, o arquivo de configuração ou http://localhost:3100)',
    '  --key <chave>      chave de acesso (padrão: GPLUS_KEY ou a que o login guardou)',
    '  --json             resposta em JSON, para scripts e IAs',
    '  -h, --help         ajuda do comando',
    '',
    'Primeiros passos:',
    '  gplus login --token gplus_xxxxx     (ou: gplus login --email voce@exemplo.com)',
    '  gplus whoami',
    '  gplus list projects',
    '',
  );
  return lines.join('\n');
}

export function commandHelp(c: Command): string {
  return `gplus ${c.name}: ${c.summary}\n\nUso:\n${c.usage.map((u) => `  ${u}`).join('\n')}\n\nOpções de todos os comandos: --url, --key, --json, -h\n`;
}

const HINTS: Record<string, string> = {
  nao_autenticado: 'Dica: entre com  gplus login --token gplus_...  ou defina GPLUS_KEY.',
  sem_permissao: 'Dica: o perfil desta chave não pode fazer isto (veja o que pode com: gplus whoami).',
  limite_excedido: 'Dica: muitas chamadas seguidas. Espere um pouco e tente de novo.',
};

/** Roda a CLI. Devolve o código de saída: 0 ok, 1 erro da API ou de execução, 2 erro de uso. */
export async function run(argv: string[], io: Io = processIo()): Promise<number> {
  const wantsJson = argv.includes('--json');
  try {
    const [first, ...rest] = argv;
    if (!first || first === 'help' || first === '--help' || first === '-h') {
      const target = first === 'help' ? COMMANDS.find((c) => c.name === rest[0]) : undefined;
      io.out(target ? commandHelp(target) : helpText());
      return 0;
    }
    if (first === '--version' || first === '-v' || first === 'version') {
      io.out(`${VERSION}\n`);
      return 0;
    }
    const command = COMMANDS.find((c) => c.name === first);
    if (!command) throw new UsageError(`Comando desconhecido: "${first}".`, 'Veja os comandos com: gplus --help');
    const ctx = buildCtx(command, rest, io);
    if (ctx.help) {
      io.out(commandHelp(command));
      return 0;
    }
    return (await command.run(ctx)) ?? 0;
  } catch (e) {
    if (e instanceof UsageError) {
      io.err(wantsJson ? json({ error: { code: 'uso_incorreto', message: e.message, hint: e.hint } }) : `${e.message}${e.hint ? `\n${e.hint}` : ''}\n`);
      return 2;
    }
    if (e instanceof GplusApiError) {
      const hint = HINTS[e.code];
      io.err(wantsJson ? json({ error: { code: e.code, message: e.message, status: e.status, details: e.details } }) : `Erro (${e.code}): ${e.message}\n${hint ? `${hint}\n` : ''}`);
      return 1;
    }
    const message = e instanceof Error ? e.message : String(e);
    io.err(wantsJson ? json({ error: { code: 'erro', message } }) : `Erro: ${message}\n`);
    return 1;
  }
}

/* Executado direto (node cli/bin/gplus.mjs ...): roda e sai com o código certo. */
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = await run(process.argv.slice(2));
}
