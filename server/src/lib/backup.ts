import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';
import { Prisma } from '@/generated/prisma/client';
import type { Actor, Via } from '@/lib/actor';
import { audit } from '@/lib/audit';
import { db } from '@/lib/db';
import { ApiError, badRequest, notFound } from '@/lib/errors';

/*
 * Backup e restauração do Grupo G+.
 *
 * - Dois formatos: `json` (instantâneo lógico compactado, funciona em qualquer máquina) e `pg_dump`
 *   (usado quando o programa existe no PC ou na VPS).
 * - Todo backup grava um manifesto ao lado do arquivo: versão do esquema, contagens e checksum SHA-256.
 * - Restaurar NUNCA acontece sem a frase de confirmação exata (veja `restoreConfirmation`),
 *   sempre faz uma cópia de segurança antes e roda numa transação única que desfaz tudo se algo não bater.
 * - A pasta de backups fica fora do Git (`server/backups/`, configurável em BACKUP_DIR).
 */

export const BACKUP_FORMAT = 1;

export type BackupKind = 'json' | 'pg_dump';
export type BackupOrigin = 'manual' | 'automatico' | 'seguranca';
export type TableName = 'user' | 'account' | 'apiKey' | 'record' | 'auditLog' | 'upload';
export type Counts = Record<TableName, number>;
/** Manifestos antigos (antes das imagens) não têm a contagem de `upload`. */
type ManifestCounts = Omit<Counts, 'upload'> & { upload?: number };

export type BackupManifest = {
  format: number;
  id: string;
  createdAt: string;
  kind: BackupKind;
  origin: BackupOrigin;
  file: string;
  sizeBytes: number;
  sha256: string;
  schemaVersion: string;
  counts: ManifestCounts;
  note: string | null;
};

export type BackupListItem = BackupManifest & { onDisk: boolean; registered: boolean };

type Who = { actor?: Actor | null; via?: Via };

/** Tabelas copiadas no instantâneo JSON, na ordem de inserção (quem depende vem depois). */
const TABLES: { name: TableName; dates: string[] }[] = [
  { name: 'user', dates: ['createdAt', 'updatedAt'] },
  { name: 'account', dates: ['createdAt', 'updatedAt', 'accessTokenExpiresAt', 'refreshTokenExpiresAt'] },
  { name: 'apiKey', dates: ['createdAt', 'expiresAt', 'lastUsedAt', 'revokedAt'] },
  { name: 'record', dates: ['createdAt', 'updatedAt', 'deletedAt'] },
  { name: 'auditLog', dates: ['at'] },
  { name: 'upload', dates: ['createdAt'] },
];

/** Tabelas trocadas por inteiro na restauração. A auditoria nunca é apagada (só recebe o que faltar). */
const REPLACED: TableName[] = ['user', 'account', 'apiKey', 'record', 'upload'];

const INSERT_BATCH = 1000;

/* ---------- pasta, nomes e confirmação ---------- */

export function backupDir(dir?: string): string {
  const path = resolve(process.cwd(), dir ?? process.env.BACKUP_DIR ?? 'backups');
  mkdirSync(path, { recursive: true });
  return path;
}

const ID_RE = /^[A-Za-z0-9]{8,40}$/;
export const isBackupId = (value: string): boolean => ID_RE.test(value);

/** A frase que quem restaura precisa enviar, exatamente assim. Inclui o id para não restaurar o backup errado. */
export function restoreConfirmation(id: string): string {
  return `RESTAURAR ${id}`;
}

function stamp(d: Date): string {
  return d.toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z').replace('T', '-');
}

function sha256(buf: Buffer): string {
  return createHash('sha256').update(buf).digest('hex');
}

/* ---------- exclusão mútua (um backup ou restauração por vez neste processo) ---------- */

let queue: Promise<unknown> = Promise.resolve();
function exclusive<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(fn, fn);
  queue = run.catch(() => undefined);
  return run;
}

/* ---------- esquema e contagens ---------- */

type Client = Pick<Prisma.TransactionClient, 'user' | 'account' | 'apiKey' | 'record' | 'auditLog' | 'upload'>;

export async function currentCounts(client: Client = db): Promise<Counts> {
  const [user, account, apiKey, record, auditLog, upload] = await Promise.all([
    client.user.count(), client.account.count(), client.apiKey.count(), client.record.count(), client.auditLog.count(), client.upload.count(),
  ]);
  return { user, account, apiKey, record, auditLog, upload };
}

/** Última migração aplicada ao banco (identifica a versão do esquema). */
export async function schemaVersion(): Promise<string> {
  try {
    const rows = await db.$queryRaw<{ migration_name: string }[]>`
      select migration_name from _prisma_migrations where finished_at is not null order by finished_at desc, migration_name desc limit 1`;
    return rows[0]?.migration_name ?? 'desconhecida';
  } catch {
    return 'desconhecida';
  }
}

/* ---------- pg_dump (opcional) ---------- */

function findTool(name: 'pg_dump' | 'pg_restore'): string | null {
  const configured = name === 'pg_dump' ? process.env.PG_DUMP_PATH : process.env.PG_RESTORE_PATH;
  const candidates = [configured, name].filter((c): c is string => !!c);
  for (const cmd of candidates) {
    const r = spawnSync(cmd, ['--version'], { encoding: 'utf8', windowsHide: true });
    if (r.status === 0) return cmd;
  }
  return null;
}

export function pgDumpAvailable(): boolean {
  return !!findTool('pg_dump') && !!findTool('pg_restore');
}

function pgArgs(): { args: string[]; env: NodeJS.ProcessEnv } {
  const url = new URL(process.env.DATABASE_URL ?? '');
  return {
    args: ['-h', url.hostname, '-p', url.port || '5432', '-U', decodeURIComponent(url.username), '-d', url.pathname.replace(/^\//, '')],
    env: { ...process.env, PGPASSWORD: decodeURIComponent(url.password) },
  };
}

/* ---------- criar backup ---------- */

/** `upload` pode faltar em backups feitos antes das imagens existirem. Nele, `data` (bytes) vai em base64. */
type Snapshot = { format: number; createdAt: string; tables: Partial<Record<TableName, Record<string, unknown>[]>> & Record<Exclude<TableName, 'upload'>, Record<string, unknown>[]> };

async function takeSnapshot(): Promise<Snapshot> {
  /* leitura consistente: tudo no mesmo instante, mesmo que o site esteja gravando */
  return db.$transaction(
    async (tx) => {
      const [user, account, apiKey, record, auditLog, uploads] = await Promise.all([
        tx.user.findMany({ orderBy: { id: 'asc' } }),
        tx.account.findMany({ orderBy: { id: 'asc' } }),
        tx.apiKey.findMany({ orderBy: { id: 'asc' } }),
        tx.record.findMany({ orderBy: { seq: 'asc' } }),
        tx.auditLog.findMany({ orderBy: { id: 'asc' } }),
        tx.upload.findMany({ orderBy: { id: 'asc' } }),
      ]);
      const upload = uploads.map((u) => ({ ...u, data: Buffer.from(u.data).toString('base64') }));
      return { format: BACKUP_FORMAT, createdAt: new Date().toISOString(), tables: { user, account, apiKey, record, auditLog, upload } as Snapshot['tables'] };
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead, timeout: 120_000, maxWait: 30_000 },
  );
}

export type CreateOptions = Who & { kind?: BackupKind | 'auto'; origin?: BackupOrigin; note?: string | null; dir?: string };

export function createBackup(options: CreateOptions = {}): Promise<BackupManifest> {
  return exclusive(() => createBackupNow(options));
}

async function createBackupNow(options: CreateOptions): Promise<BackupManifest> {
  const dir = backupDir(options.dir);
  const wanted = options.kind ?? (process.env.BACKUP_KIND as BackupKind | 'auto' | undefined) ?? 'auto';
  const kind: BackupKind = wanted === 'auto' ? (pgDumpAvailable() ? 'pg_dump' : 'json') : wanted;
  if (kind === 'pg_dump' && !pgDumpAvailable()) throw new ApiError(409, 'pg_dump_indisponivel', 'pg_dump/pg_restore não foram encontrados. Use o formato json ou instale o PostgreSQL client.');

  const createdAt = new Date();
  const id = `${createdAt.getTime().toString(36)}${createHash('sha256').update(String(Math.random())).digest('hex').slice(0, 10)}`;
  const file = `gplus-${stamp(createdAt)}-${id}.${kind === 'json' ? 'json.gz' : 'dump'}`;
  const path = join(dir, file);
  const tmp = `${path}.parcial`;

  let counts: Counts;
  try {
    if (kind === 'json') {
      const snap = await takeSnapshot();
      counts = Object.fromEntries(TABLES.map((t) => [t.name, snap.tables[t.name]?.length ?? 0])) as Counts;
      writeFileSync(tmp, gzipSync(Buffer.from(JSON.stringify(snap), 'utf8'), { level: 9 }));
    } else {
      counts = await currentCounts();
      const { args, env } = pgArgs();
      const r = spawnSync(findTool('pg_dump')!, [...args, '--format=custom', '--no-owner', '--file', tmp], { env, encoding: 'utf8', windowsHide: true });
      if (r.status !== 0) throw new ApiError(500, 'pg_dump_falhou', `pg_dump falhou: ${(r.stderr || r.stdout || '').trim().slice(0, 300)}`);
    }
    renameSync(tmp, path);
  } catch (e) {
    rmSync(tmp, { force: true });
    throw e;
  }

  const bytes = readFileSync(path);
  const manifest: BackupManifest = {
    format: BACKUP_FORMAT, id, createdAt: createdAt.toISOString(), kind, origin: options.origin ?? 'manual', file,
    sizeBytes: bytes.length, sha256: sha256(bytes), schemaVersion: await schemaVersion(), counts, note: options.note ?? null,
  };
  writeFileSync(join(dir, `${file}.manifest.json`), JSON.stringify(manifest, null, 2));
  await db.backupRun.create({
    data: { id, createdAt, kind, file, sizeBytes: manifest.sizeBytes, checksum: manifest.sha256, schemaVersion: manifest.schemaVersion, counts, note: manifest.note },
  });
  await audit({
    actor: options.actor ?? null, via: options.via, action: 'backup.create',
    summary: `Criou o backup ${id} (${kind}, ${options.origin ?? 'manual'}, ${manifest.sizeBytes} bytes)`,
    meta: { backupId: id, kind, origin: manifest.origin, sha256: manifest.sha256, counts },
  });
  return manifest;
}

/* ---------- listar e conferir ---------- */

function readManifests(dir: string): BackupManifest[] {
  const out: BackupManifest[] = [];
  for (const name of readdirSync(dir)) {
    if (!name.endsWith('.manifest.json')) continue;
    try {
      const m = JSON.parse(readFileSync(join(dir, name), 'utf8')) as BackupManifest;
      if (m && typeof m.id === 'string' && typeof m.file === 'string' && m.format === BACKUP_FORMAT) out.push(m);
    } catch {
      /* manifesto ilegível: aparece como ausente na lista, não derruba a listagem */
    }
  }
  return out;
}

/** Lista os backups (mais novo primeiro). A pasta é a fonte da verdade; o banco só indexa. */
export async function listBackups(options: { dir?: string } = {}): Promise<BackupListItem[]> {
  const dir = backupDir(options.dir);
  const runs = await db.backupRun.findMany({ orderBy: { createdAt: 'desc' } });
  const registered = new Set(runs.map((r) => r.id));
  const byId = new Map<string, BackupListItem>();
  for (const m of readManifests(dir)) {
    byId.set(m.id, { ...m, onDisk: existsSync(join(dir, basename(m.file))), registered: registered.has(m.id) });
  }
  for (const r of runs) {
    if (byId.has(r.id)) continue;
    byId.set(r.id, {
      format: BACKUP_FORMAT, id: r.id, createdAt: r.createdAt.toISOString(), kind: r.kind as BackupKind, origin: 'manual', file: r.file,
      sizeBytes: r.sizeBytes, sha256: r.checksum, schemaVersion: r.schemaVersion, counts: r.counts as Counts, note: r.note, onDisk: false, registered: true,
    });
  }
  return [...byId.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export type Verified = { manifest: BackupManifest; path: string; bytes: Buffer };

/** Confere manifesto, tamanho e checksum do arquivo. Lança erro claro se algo não bater. */
export function verifyBackup(idOrManifestPath: string, options: { dir?: string } = {}): Verified {
  const dir = backupDir(options.dir);
  let manifestPath: string | undefined;
  if (ID_RE.test(idOrManifestPath)) {
    manifestPath = readdirSync(dir).filter((n) => n.endsWith('.manifest.json')).map((n) => join(dir, n)).find((p) => {
      try { return (JSON.parse(readFileSync(p, 'utf8')) as BackupManifest).id === idOrManifestPath; } catch { return false; }
    });
  } else if (existsSync(idOrManifestPath) && idOrManifestPath.endsWith('.manifest.json')) {
    manifestPath = resolve(idOrManifestPath); // só a CLI passa caminho; a API passa sempre o id
  }
  if (!manifestPath) throw notFound('Backup');

  let manifest: BackupManifest;
  try {
    manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as BackupManifest;
  } catch {
    throw new ApiError(409, 'manifesto_invalido', 'O manifesto do backup está ilegível.');
  }
  if (manifest.format !== BACKUP_FORMAT) throw new ApiError(409, 'manifesto_invalido', `Formato de backup ${manifest.format} não é suportado.`);
  if (!manifest.counts || typeof manifest.sha256 !== 'string' || !manifest.file) throw new ApiError(409, 'manifesto_invalido', 'O manifesto do backup está incompleto.');
  const path = join(resolve(manifestPath, '..'), basename(manifest.file));
  if (!existsSync(path)) throw new ApiError(409, 'arquivo_ausente', 'O arquivo do backup não está na pasta de backups.');
  const bytes = readFileSync(path);
  if (statSync(path).size !== manifest.sizeBytes) throw new ApiError(409, 'checksum_invalido', 'O tamanho do arquivo não bate com o manifesto.');
  if (sha256(bytes) !== manifest.sha256) throw new ApiError(409, 'checksum_invalido', 'O checksum do arquivo não bate com o manifesto: o backup foi alterado ou corrompido.');
  return { manifest, path, bytes };
}

/* ---------- restaurar ---------- */

export type RestoreOptions = Who & {
  /** Frase exata devolvida por `restoreConfirmation(id)`. Sem ela, nada é apagado. */
  confirm?: string;
  /** Só confere o backup e mostra o que mudaria, sem tocar nos dados. */
  dryRun?: boolean;
  dir?: string;
};

export type RestoreResult = {
  restored: boolean;
  dryRun: boolean;
  backupId: string;
  kind: BackupKind;
  schemaVersion: string;
  safetyBackupId: string | null;
  before: Counts;
  expected: ManifestCounts;
  after: Counts | null;
};

function parseSnapshot(bytes: Buffer, manifest: BackupManifest): Snapshot {
  let snap: Snapshot;
  try {
    snap = JSON.parse(gunzipSync(bytes).toString('utf8')) as Snapshot;
  } catch {
    throw new ApiError(409, 'backup_ilegivel', 'Não foi possível ler o conteúdo do backup.');
  }
  for (const t of TABLES) {
    const rows = snap.tables?.[t.name];
    /* backups antigos não têm as imagens: a restauração deixa a tabela `upload` como está */
    if (t.name === 'upload' && rows === undefined && manifest.counts.upload === undefined) continue;
    if (!Array.isArray(rows)) throw new ApiError(409, 'backup_ilegivel', `Falta a tabela ${t.name} no backup.`);
    if (rows.length !== manifest.counts[t.name]) throw new ApiError(409, 'contagem_invalida', `A contagem de ${t.name} no arquivo (${rows.length}) não bate com o manifesto (${manifest.counts[t.name]}).`);
    if (t.name === 'upload') {
      for (const row of rows) {
        if (typeof row.data !== 'string') throw new ApiError(409, 'backup_ilegivel', 'Imagem sem conteúdo no backup.');
        row.data = Buffer.from(row.data, 'base64');
      }
    }
    for (const row of rows) {
      for (const f of t.dates) {
        const v = row[f];
        if (v == null) continue;
        const d = new Date(String(v));
        if (Number.isNaN(d.getTime())) throw new ApiError(409, 'backup_ilegivel', `Data inválida em ${t.name}.${f}.`);
        row[f] = d;
      }
    }
  }
  return snap;
}

async function insertAll<T>(rows: T[], insert: (batch: T[]) => Promise<unknown>) {
  for (let i = 0; i < rows.length; i += INSERT_BATCH) await insert(rows.slice(i, i + INSERT_BATCH));
}

export function restoreBackup(idOrManifestPath: string, options: RestoreOptions = {}): Promise<RestoreResult> {
  return exclusive(() => restoreBackupNow(idOrManifestPath, options));
}

async function restoreBackupNow(idOrManifestPath: string, options: RestoreOptions): Promise<RestoreResult> {
  const { manifest, bytes, path } = verifyBackup(idOrManifestPath, { dir: options.dir });
  const current = await schemaVersion();
  if (manifest.schemaVersion !== current) {
    throw new ApiError(409, 'esquema_diferente', `O backup é da versão de esquema ${manifest.schemaVersion} e o banco está em ${current}. Aplique as migrações correspondentes antes de restaurar.`);
  }
  const before = await currentCounts();
  const base = { backupId: manifest.id, kind: manifest.kind, schemaVersion: manifest.schemaVersion, before, expected: manifest.counts };
  const snap = manifest.kind === 'json' ? parseSnapshot(bytes, manifest) : null; // valida antes de qualquer confirmação

  if (options.dryRun) return { restored: false, dryRun: true, safetyBackupId: null, after: null, ...base };

  if (options.confirm !== restoreConfirmation(manifest.id)) {
    throw badRequest(`Restaurar substitui os dados atuais. Para continuar, confirme com a frase exata: "${restoreConfirmation(manifest.id)}".`, { confirmacaoEsperada: restoreConfirmation(manifest.id) });
  }

  /* cópia de segurança do estado atual; se falhar, nada é restaurado */
  const safety = await createBackupNow({ actor: options.actor, via: options.via, origin: 'seguranca', note: `Cópia automática antes de restaurar ${manifest.id}`, dir: options.dir, kind: manifest.kind });

  if (manifest.kind === 'json' && snap) {
    await restoreJson(snap, manifest);
  } else {
    const { args, env } = pgArgs();
    const r = spawnSync(findTool('pg_restore')!, [...args, '--clean', '--if-exists', '--no-owner', '--single-transaction', path], { env, encoding: 'utf8', windowsHide: true });
    if (r.status !== 0) throw new ApiError(500, 'pg_restore_falhou', `pg_restore falhou (nada foi alterado): ${(r.stderr || r.stdout || '').trim().slice(0, 300)}`);
    const after = await currentCounts();
    for (const name of Object.keys(manifest.counts) as TableName[]) {
      if (manifest.counts[name] !== undefined && after[name] !== manifest.counts[name]) throw new ApiError(500, 'contagem_divergente', `Depois do pg_restore, ${name} tem ${after[name]} registros e o manifesto previa ${manifest.counts[name]}. Restaure a cópia de segurança ${safety.id}.`);
    }
  }

  const after = await currentCounts();
  await audit({
    actor: options.actor ?? null, via: options.via, action: 'backup.restore',
    summary: `Restaurou o backup ${manifest.id} (${manifest.kind}); cópia de segurança ${safety.id}`,
    meta: { backupId: manifest.id, safetyBackupId: safety.id, before, after },
  });
  return { restored: true, dryRun: false, safetyBackupId: safety.id, after, ...base };
}

async function restoreJson(snap: Snapshot, manifest: BackupManifest): Promise<void> {
  const t = snap.tables;
  const uploads = t.upload; // ausente em backup antigo: as imagens atuais ficam como estão
  const asInput = <T>(rows: Record<string, unknown>[]) => rows as unknown as T[];
  await db.$transaction(
    async (tx) => {
      /* quem está logado agora continua logado, desde que a conta exista no backup */
      const sessions = await tx.session.findMany();
      const kept = new Set(t.user.map((u) => String(u.id)));

      await tx.record.deleteMany();
      if (uploads) await tx.upload.deleteMany();
      await tx.apiKey.deleteMany();
      await tx.account.deleteMany();
      await tx.user.deleteMany(); // apaga as sessões em cascata; elas voltam logo abaixo

      await insertAll(asInput<Prisma.UserCreateManyInput>(t.user), (data) => tx.user.createMany({ data }));
      await insertAll(asInput<Prisma.AccountCreateManyInput>(t.account), (data) => tx.account.createMany({ data }));
      await insertAll(asInput<Prisma.ApiKeyCreateManyInput>(t.apiKey), (data) => tx.apiKey.createMany({ data }));
      await insertAll(asInput<Prisma.RecordCreateManyInput>(t.record), (data) => tx.record.createMany({ data }));
      if (uploads) await insertAll(asInput<Prisma.UploadCreateManyInput>(uploads), (data) => tx.upload.createMany({ data }));
      const logs = asInput<Prisma.AuditLogCreateManyInput>(t.auditLog.map((r) => ({ ...r, meta: r.meta ?? Prisma.DbNull })));
      await insertAll(logs, (data) => tx.auditLog.createMany({ data, skipDuplicates: true }));
      const alive = sessions.filter((s) => kept.has(s.userId));
      if (alive.length) await tx.session.createMany({ data: alive });

      /* o contador de `seq` continua depois do maior número restaurado */
      await tx.$executeRaw`select setval(pg_get_serial_sequence('record', 'seq'), coalesce((select max(seq) from record), 1), (select count(*) > 0 from record))`;

      const now = await currentCounts(tx);
      for (const name of REPLACED) {
        if (manifest.counts[name] === undefined) continue;
        if (now[name] !== manifest.counts[name]) throw new ApiError(500, 'contagem_divergente', `Depois de restaurar, ${name} tem ${now[name]} registros e o manifesto previa ${manifest.counts[name]}. Nada foi alterado.`);
      }
      if (now.auditLog < manifest.counts.auditLog) throw new ApiError(500, 'contagem_divergente', 'A auditoria ficou com menos registros do que o backup. Nada foi alterado.');
    },
    { timeout: 300_000, maxWait: 30_000 },
  );
}

/* ---------- retenção ---------- */

function weekKey(d: Date): string {
  const monday = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
  return monday.toISOString().slice(0, 10);
}

/**
 * Decide quais backups automáticos ficam: o mais novo de cada um dos últimos `keepDaily` dias com backup
 * e o mais novo de cada uma das últimas `keepWeekly` semanas com backup. Manuais e cópias de segurança nunca entram.
 */
export function selectRetention(items: Pick<BackupManifest, 'id' | 'createdAt' | 'origin'>[], keepDaily: number, keepWeekly: number): { keep: string[]; remove: string[] } {
  const auto = items.filter((i) => i.origin === 'automatico').sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const keep = new Set<string>();
  const days = new Set<string>();
  const weeks = new Set<string>();
  for (const i of auto) { // do mais novo para o mais velho: o primeiro de cada dia/semana é o que fica
    const day = i.createdAt.slice(0, 10);
    if (!days.has(day) && days.size < keepDaily) { days.add(day); keep.add(i.id); }
  }
  for (const i of auto) {
    const week = weekKey(new Date(i.createdAt));
    if (!weeks.has(week) && weeks.size < keepWeekly) { weeks.add(week); keep.add(i.id); }
  }
  return { keep: [...keep], remove: auto.filter((i) => !keep.has(i.id)).map((i) => i.id) };
}

export function retentionFromEnv(): { keepDaily: number; keepWeekly: number } {
  const num = (v: string | undefined, d: number) => (v && Number.isInteger(Number(v)) && Number(v) >= 0 ? Number(v) : d);
  return { keepDaily: num(process.env.BACKUP_KEEP_DAILY, 7), keepWeekly: num(process.env.BACKUP_KEEP_WEEKLY, 4) };
}

export async function pruneBackups(options: Who & { keepDaily?: number; keepWeekly?: number; dir?: string } = {}): Promise<{ removed: string[]; kept: string[] }> {
  const dir = backupDir(options.dir);
  const env = retentionFromEnv();
  const { keep, remove } = selectRetention(await listBackups({ dir }), options.keepDaily ?? env.keepDaily, options.keepWeekly ?? env.keepWeekly);
  for (const id of remove) {
    const m = readManifests(dir).find((x) => x.id === id);
    if (m) {
      rmSync(join(dir, basename(m.file)), { force: true });
      rmSync(join(dir, `${basename(m.file)}.manifest.json`), { force: true });
    }
    await db.backupRun.deleteMany({ where: { id } });
  }
  if (remove.length) {
    await audit({ actor: options.actor ?? null, via: options.via, action: 'backup.prune', summary: `Removeu ${remove.length} backup(s) automático(s) antigos`, meta: { removed: remove } });
  }
  return { removed: remove, kept: keep };
}
