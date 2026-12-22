/*
 * Backup e restauração pela linha de comando (tudo oculto, só texto).
 *
 *   tsx scripts/backup.ts create [--note "texto"] [--origin manual|automatico] [--kind json|pg_dump] [--prune]
 *   tsx scripts/backup.ts list
 *   tsx scripts/backup.ts verify <id|caminho-do-manifesto>
 *   tsx scripts/backup.ts restore <id|caminho-do-manifesto> [--dry-run] [--confirm "RESTAURAR <id>"]
 *   tsx scripts/backup.ts prune
 *   tsx scripts/backup.ts schedule [--install | --remove]     (rotina diária no Windows; mostra a linha do cron para a VPS)
 *
 * Restaurar sem `--confirm` com a frase exata não apaga nada: só mostra o que seria feito.
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEnv } from './env';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
process.chdir(root);
loadEnv();

const TASK_NAME = 'GrupoG-Backup-Diario';

function parse(argv: string[]) {
  const flags: Record<string, string | true> = {};
  const rest: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) { rest.push(a); continue; }
    const next = argv[i + 1];
    if (next !== undefined && !next.startsWith('--')) { flags[a.slice(2)] = next; i++; } else flags[a.slice(2)] = true;
  }
  return { flags, rest };
}

const text = (v: string | true | undefined): string | undefined => (typeof v === 'string' ? v : undefined);

function launcher(): { cmdFile: string; command: string } {
  const tsx = createRequire(import.meta.url).resolve('tsx/cli');
  const cmdFile = resolve(root, '.data', 'backup-diario.cmd');
  const body = `@echo off\r\ncd /d "${root}"\r\n"${process.execPath}" "${tsx}" scripts\\backup.ts create --origin automatico --prune >> ".data\\backup.log" 2>&1\r\n`;
  return { cmdFile, command: body };
}

function schedule(flags: Record<string, string | true>) {
  const { cmdFile, command } = launcher();
  const create = ['/Create', '/TN', TASK_NAME, '/SC', 'DAILY', '/ST', text(flags.at) ?? '03:00', '/F', '/TR', `conhost.exe --headless cmd /c "${cmdFile}"`];
  if (flags.remove) {
    const r = spawnSync('schtasks', ['/Delete', '/TN', TASK_NAME, '/F'], { encoding: 'utf8', windowsHide: true });
    console.log(r.status === 0 ? 'Rotina diária removida.' : `Não foi possível remover: ${(r.stdout + r.stderr).trim()}`);
    return;
  }
  if (flags.install) {
    if (process.platform !== 'win32') { console.error('A instalação automática é só para Windows. Use a linha do cron abaixo.'); process.exit(1); }
    mkdirSync(dirname(cmdFile), { recursive: true });
    writeFileSync(cmdFile, command);
    const r = spawnSync('schtasks', create, { encoding: 'utf8', windowsHide: true });
    if (r.status !== 0) { console.error(`schtasks falhou: ${(r.stdout + r.stderr).trim()}`); process.exit(1); }
    console.log(`Rotina diária instalada (${TASK_NAME}, ${text(flags.at) ?? '03:00'}), sem janela. Registro em .data\\backup.log.`);
    return;
  }
  console.log('Nada foi instalado (use --install para instalar no Windows ou --remove para tirar).\n');
  console.log(`Windows (Agendador de Tarefas, oculto):\n  schtasks ${create.map((p) => (/\s/.test(p) ? `"${p.replace(/"/g, '\\"')}"` : p)).join(' ')}\n`);
  console.log(`VPS (cron, todo dia às 03:00):\n  0 3 * * * cd ${root.replace(/\\/g, '/')} && npx tsx scripts/backup.ts create --origin automatico --prune >> backups/backup.log 2>&1`);
}

async function main() {
  const { flags, rest } = parse(process.argv.slice(2));
  const cmd = rest[0] ?? 'list';
  if (cmd === 'schedule') return schedule(flags);

  const { dbStart } = await import('./db');
  await dbStart();
  const lib = await import('../src/lib/backup');
  const { db } = await import('../src/lib/db');
  const who = { via: 'cli' as const };
  try {
    if (cmd === 'create') {
      const origin = text(flags.origin) === 'automatico' ? 'automatico' : 'manual';
      const kind = text(flags.kind) as 'json' | 'pg_dump' | undefined;
      const m = await lib.createBackup({ ...who, origin, kind, note: text(flags.note) ?? null });
      console.log(`Backup criado: ${m.id}\n  arquivo: ${m.file} (${m.kind}, ${m.sizeBytes} bytes)\n  sha256: ${m.sha256}\n  esquema: ${m.schemaVersion}\n  contagens: ${JSON.stringify(m.counts)}`);
      if (flags.prune) {
        const p = await lib.pruneBackups(who);
        console.log(`Retenção aplicada: ${p.removed.length} removido(s), ${p.kept.length} mantido(s).`);
      }
    } else if (cmd === 'list') {
      const items = await lib.listBackups();
      if (!items.length) console.log('Nenhum backup ainda.');
      for (const i of items) console.log(`${i.id}  ${i.createdAt}  ${i.kind.padEnd(7)} ${i.origin.padEnd(10)} ${String(i.sizeBytes).padStart(9)} B  ${i.onDisk ? 'ok' : 'ARQUIVO AUSENTE'}${i.note ? `  — ${i.note}` : ''}`);
    } else if (cmd === 'verify') {
      if (!rest[1]) throw new Error('Informe o id ou o caminho do manifesto.');
      const v = lib.verifyBackup(rest[1]);
      console.log(`Backup ${v.manifest.id} íntegro (checksum e tamanho conferem). Esquema ${v.manifest.schemaVersion}; contagens ${JSON.stringify(v.manifest.counts)}.`);
    } else if (cmd === 'restore') {
      if (!rest[1]) throw new Error('Informe o id ou o caminho do manifesto.');
      const confirm = text(flags.confirm);
      const dry = !!flags['dry-run'] || !confirm;
      const r = await lib.restoreBackup(rest[1], { ...who, dryRun: dry, confirm });
      if (dry) {
        const id = r.backupId;
        console.log(`Simulação (nada foi alterado). Hoje: ${JSON.stringify(r.before)}. Depois: ${JSON.stringify(r.expected)}.`);
        console.log(`Para restaurar de verdade rode de novo com:  --confirm "${lib.restoreConfirmation(id)}"`);
      } else {
        console.log(`Restaurado. Cópia de segurança do estado anterior: ${r.safetyBackupId}.\n  antes: ${JSON.stringify(r.before)}\n  depois: ${JSON.stringify(r.after)}`);
      }
    } else if (cmd === 'prune') {
      const p = await lib.pruneBackups(who);
      console.log(`Removidos: ${p.removed.length}. Mantidos (automáticos): ${p.kept.length}.`);
    } else {
      throw new Error(`Comando desconhecido: ${cmd}. Use create, list, verify, restore, prune ou schedule.`);
    }
  } finally {
    await db.$disconnect();
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
