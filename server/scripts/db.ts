/*
 * PostgreSQL local sem Docker: usa os binários do pacote `embedded-postgres`.
 * Uso: tsx scripts/db.ts start | stop | status | ensure
 * Os dados ficam em server/.data/pg (fora do Git). Tudo roda oculto.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from 'pg';
import { loadEnv } from './env';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);

export function pgBinDir(): string {
  const pkg = `@embedded-postgres/${process.platform === 'win32' ? 'windows' : process.platform}-${process.arch}`;
  for (const base of require.resolve.paths(pkg) ?? []) {
    const dir = join(base, pkg, 'native', 'bin');
    if (existsSync(dir)) return dir;
  }
  throw new Error(`Binários do PostgreSQL embutido não encontrados (${pkg}). Rode npm install.`);
}

const exe = (name: string) => join(pgBinDir(), process.platform === 'win32' ? `${name}.exe` : name);

export type DbConfig = { host: string; port: number; user: string; password: string; database: string; dataDir: string };

export function dbConfig(): DbConfig {
  loadEnv();
  const url = new URL(process.env.DATABASE_URL ?? 'postgresql://gplus:gplus_local@localhost:5433/gplus');
  return {
    host: url.hostname,
    port: Number(url.port || 5432),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: url.pathname.replace(/^\//, ''),
    dataDir: resolve(root, process.env.PGDATA_DIR ?? '.data/pg'),
  };
}

function run(cmd: string, args: string[]) {
  const r = spawnSync(cmd, args, { encoding: 'utf8', windowsHide: true });
  return { code: r.status ?? 1, out: `${r.stdout ?? ''}${r.stderr ?? ''}`.trim() };
}

async function canConnect(cfg: DbConfig, database = 'postgres'): Promise<boolean> {
  const client = new Client({ host: cfg.host, port: cfg.port, user: cfg.user, password: cfg.password, database, connectionTimeoutMillis: 1500 });
  try {
    await client.connect();
    await client.end();
    return true;
  } catch {
    try { await client.end(); } catch { /* sem conexão */ }
    return false;
  }
}

export async function dbStatus(): Promise<{ rodando: boolean; porta: number; pasta: string; banco: boolean }> {
  const cfg = dbConfig();
  const rodando = await canConnect(cfg);
  return { rodando, porta: cfg.port, pasta: cfg.dataDir, banco: rodando ? await canConnect(cfg, cfg.database) : false };
}

export async function dbStart(): Promise<void> {
  const cfg = dbConfig();
  if (await canConnect(cfg)) return;
  if (!existsSync(join(cfg.dataDir, 'PG_VERSION'))) {
    mkdirSync(dirname(cfg.dataDir), { recursive: true });
    const pwfile = join(dirname(cfg.dataDir), '.pwfile');
    writeFileSync(pwfile, cfg.password);
    const init = run(exe('initdb'), ['-D', cfg.dataDir, '-U', cfg.user, '--pwfile', pwfile, '--auth=scram-sha-256', '-E', 'UTF8', '--locale=C']);
    rmSync(pwfile, { force: true });
    if (init.code !== 0) throw new Error(`initdb falhou: ${init.out}`);
  }
  const log = join(dirname(cfg.dataDir), 'postgres.log');
  /* stdio ignorado: o servidor fica vivo em segundo plano e não pode segurar os canais do processo pai */
  const start = spawnSync(exe('pg_ctl'), ['start', '-D', cfg.dataDir, '-l', log, '-w', '-t', '60', '-o', `-p ${cfg.port} -c listen_addresses=localhost`], { stdio: 'ignore', windowsHide: true });
  if (start.status !== 0) throw new Error(`pg_ctl start falhou (veja ${log})`);
  if (!(await canConnect(cfg, cfg.database))) {
    const admin = new Client({ host: cfg.host, port: cfg.port, user: cfg.user, password: cfg.password, database: 'postgres' });
    await admin.connect();
    const found = await admin.query('select 1 from pg_database where datname = $1', [cfg.database]);
    if (!found.rowCount) await admin.query(`create database "${cfg.database.replace(/"/g, '')}"`);
    await admin.end();
  }
}

export async function dbStop(): Promise<void> {
  const cfg = dbConfig();
  if (!existsSync(join(cfg.dataDir, 'PG_VERSION'))) return;
  const r = run(exe('pg_ctl'), ['stop', '-D', cfg.dataDir, '-m', 'fast', '-w', '-t', '60']);
  if (r.code !== 0 && !/not running|não está em execução/i.test(r.out)) throw new Error(`pg_ctl stop falhou: ${r.out}`);
}

/** Apaga e recria o banco de desenvolvimento (vazio). Use `npm run db:reset` para recarregar tudo. */
export async function dbReset(): Promise<void> {
  const cfg = dbConfig();
  await dbStart();
  const admin = new Client({ host: cfg.host, port: cfg.port, user: cfg.user, password: cfg.password, database: 'postgres' });
  await admin.connect();
  const name = `"${cfg.database.replace(/"/g, '')}"`;
  await admin.query(`drop database if exists ${name} with (force)`);
  await admin.query(`create database ${name}`);
  await admin.end();
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const cmd = process.argv[2] ?? 'status';
  const fn = async () => {
    if (cmd === 'start' || cmd === 'ensure') { await dbStart(); console.log('Banco local no ar.'); }
    else if (cmd === 'reset') { await dbReset(); console.log('Banco recriado (vazio).'); }
    else if (cmd === 'stop') { await dbStop(); console.log('Banco local parado.'); }
    else console.log(JSON.stringify(await dbStatus(), null, 2));
  };
  fn().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
}
