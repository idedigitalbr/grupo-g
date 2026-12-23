import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/lib/db';
import { seedDemo } from '@/lib/seed';
import { createApiKey } from '@/lib/apikeys';
import { resetRateLimits } from '@/lib/ratelimit';
import { createBackup, listBackups, pgDumpAvailable, pruneBackups, restoreBackup, restoreConfirmation, selectRetention, verifyBackup, type BackupManifest } from '@/lib/backup';
import { GET as listRoute, POST as createRoute } from '@/app/api/v1/admin/backups/route';
import { GET as detailRoute } from '@/app/api/v1/admin/backups/[id]/route';
import { POST as restoreRoute } from '@/app/api/v1/admin/backups/[id]/restore/route';
import { actorByEmail, req } from './helpers';

let dir: string;
let adminKey: string;
let clienteKey: string;

/** Impressão digital das tabelas restauradas (a auditoria só cresce, por isso fica de fora). */
async function digest(): Promise<string> {
  const data = {
    user: await db.user.findMany({ orderBy: { id: 'asc' } }),
    account: await db.account.findMany({ orderBy: { id: 'asc' } }),
    /* `lastUsedAt` muda sozinho a cada chamada com chave, por isso não entra na comparação */
    apiKey: await db.apiKey.findMany({ orderBy: { id: 'asc' }, omit: { lastUsedAt: true } }),
    record: await db.record.findMany({ orderBy: { seq: 'asc' } }),
    upload: await db.upload.findMany({ orderBy: { id: 'asc' } }),
  };
  return createHash('sha256').update(JSON.stringify(data)).digest('hex');
}

const params = (id: string) => ({ params: Promise.resolve({ id }) });
const post = (path: string, key: string, body: unknown) => req(path, { method: 'POST', key, body: JSON.stringify(body) });

beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), 'gplus-backup-test-'));
  process.env.BACKUP_DIR = dir;
  await seedDemo();
  const admin = await actorByEmail('admin@gplus.local');
  const cliente = await actorByEmail('cliente@gplus.local');
  adminKey = (await createApiKey({ userId: admin.id, name: 'teste de backup' })).key;
  clienteKey = (await createApiKey({ userId: cliente.id, name: 'cliente' })).key;
});
beforeEach(() => resetRateLimits());
afterAll(async () => {
  await db.$disconnect();
  delete process.env.BACKUP_DIR;
  rmSync(dir, { recursive: true, force: true });
});

describe('backup com manifesto e checksum', () => {
  it('grava arquivo e manifesto fora do Git, com checksum, esquema e contagens', async () => {
    const m = await createBackup({ kind: 'json', note: 'teste' });
    expect(m.kind).toBe('json');
    expect(m.sha256).toMatch(/^[0-9a-f]{64}$/);
    expect(m.schemaVersion).toMatch(/^\d{14}_\w+/); // nome da última migração aplicada (muda a cada migração nova)
    expect(m.counts.user).toBeGreaterThanOrEqual(6);
    expect(m.counts.record).toBeGreaterThan(300);
    expect(readdirSync(dir)).toContain(m.file);
    expect(readdirSync(dir)).toContain(`${m.file}.manifest.json`);
    const onDisk = JSON.parse(readFileSync(join(dir, `${m.file}.manifest.json`), 'utf8')) as BackupManifest;
    expect(onDisk.sha256).toBe(m.sha256);
    const run = await db.backupRun.findUniqueOrThrow({ where: { id: m.id } });
    expect(run.checksum).toBe(m.sha256);
    expect(verifyBackup(m.id).manifest.id).toBe(m.id);
    expect(await db.auditLog.count({ where: { action: 'backup.create' } })).toBeGreaterThan(0);
    const listed = (await listBackups()).find((b) => b.id === m.id);
    expect(listed).toMatchObject({ onDisk: true, registered: true });
  });

  it('recusa backup alterado, sem arquivo, com contagem errada ou de outro esquema', async () => {
    const m = await createBackup({ kind: 'json' });
    const file = join(dir, m.file);
    const manifestFile = join(dir, `${m.file}.manifest.json`);
    const original = readFileSync(file);
    const manifestText = readFileSync(manifestFile, 'utf8');

    writeFileSync(file, Buffer.concat([original, Buffer.from('x')]));
    expect(() => verifyBackup(m.id)).toThrowError(/tamanho|checksum/);
    const flipped = Buffer.from(original);
    flipped[flipped.length - 1] ^= 0xff;
    writeFileSync(file, flipped);
    expect(() => verifyBackup(m.id)).toThrowError(/checksum/);
    writeFileSync(file, original);
    expect(verifyBackup(m.id).manifest.sha256).toBe(m.sha256);

    const wrongCount = { ...m, counts: { ...m.counts, record: m.counts.record + 1 } };
    writeFileSync(manifestFile, JSON.stringify(wrongCount));
    await expect(restoreBackup(m.id, { dryRun: true })).rejects.toMatchObject({ code: 'contagem_invalida' });

    writeFileSync(manifestFile, JSON.stringify({ ...m, schemaVersion: '20200101_outro' }));
    await expect(restoreBackup(m.id, { dryRun: true })).rejects.toMatchObject({ code: 'esquema_diferente' });

    writeFileSync(manifestFile, manifestText);
    rmSync(file);
    expect(() => verifyBackup(m.id)).toThrowError(/não está na pasta/);
    expect(() => verifyBackup('naoexiste12345')).toThrowError(/não encontrado/);
  });
});

describe('imagens (tabela upload) no backup', () => {
  const png = (n: number) => Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.from(Array.from({ length: 2000 }, (_, i) => (i * 7 + n) % 256))]);
  const ids = ['5b'.repeat(16), '6c'.repeat(16)];
  afterAll(() => db.upload.deleteMany({ where: { id: { in: [...ids, '7d'.repeat(16)] } } }));

  it('entra no backup JSON, volta byte a byte e o que veio depois do backup some', async () => {
    const bytes = [png(1), png(2)];
    await db.upload.deleteMany({ where: { id: { in: ids } } });
    for (const [i, id] of ids.entries()) await db.upload.create({ data: { id, ownerId: null, mime: 'image/png', size: bytes[i].length, data: bytes[i] } });
    const m = await createBackup({ kind: 'json' });
    expect(m.counts.upload).toBe(await db.upload.count());
    expect(m.counts.upload).toBeGreaterThanOrEqual(2);

    await db.upload.delete({ where: { id: ids[0] } });
    await db.upload.update({ where: { id: ids[1] }, data: { data: png(9) } });
    await db.upload.create({ data: { id: '7d'.repeat(16), mime: 'image/png', size: 10, data: png(3).subarray(0, 10) } });

    await restoreBackup(m.id, { confirm: restoreConfirmation(m.id) });
    expect(await db.upload.count()).toBe(m.counts.upload);
    for (const [i, id] of ids.entries()) {
      const row = await db.upload.findUniqueOrThrow({ where: { id } });
      expect(Buffer.compare(Buffer.from(row.data), bytes[i])).toBe(0);
      expect(row).toMatchObject({ mime: 'image/png', size: bytes[i].length });
    }
    expect(await db.upload.findUnique({ where: { id: '7d'.repeat(16) } })).toBeNull();
  });

  it('backup antigo, sem imagens, restaura sem apagar as imagens atuais', async () => {
    const { gunzipSync, gzipSync } = await import('node:zlib');
    const m = await createBackup({ kind: 'json' });
    const file = join(dir, m.file);
    const snap = JSON.parse(gunzipSync(readFileSync(file)).toString('utf8'));
    delete snap.tables.upload;
    const bytes = gzipSync(Buffer.from(JSON.stringify(snap)));
    writeFileSync(file, bytes);
    const { upload: _omit, ...counts } = m.counts;
    void _omit;
    writeFileSync(join(dir, `${m.file}.manifest.json`), JSON.stringify({ ...m, counts, sizeBytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') }));
    const before = await db.upload.count();
    expect(before).toBeGreaterThanOrEqual(2);
    const r = await restoreBackup(m.id, { confirm: restoreConfirmation(m.id) });
    expect(r.restored).toBe(true);
    expect(await db.upload.count()).toBe(before);
  });
});

describe('restauração (backup, apagar, restaurar, comparar)', () => {
  it('devolve exatamente os dados do backup e só com a frase de confirmação', async () => {
    const admin = await actorByEmail('admin@gplus.local');
    const session = await db.session.create({ data: { id: 'sessao-teste-backup', token: 'tok-backup-test', userId: admin.id, expiresAt: new Date(Date.now() + 3_600_000) } });
    const safetyBefore = await db.backupRun.count({ where: { note: { startsWith: 'Cópia automática antes' } } });
    const original = await digest();
    const countsBefore = { user: await db.user.count(), record: await db.record.count(), apiKey: await db.apiKey.count() };
    const m = await createBackup({ kind: 'json', note: 'ponto de restauração do teste' });

    /* estrago: apaga registros e contas, mexe em dados e cria coisas novas */
    await db.record.deleteMany({ where: { collection: 'stores' } });
    await db.user.deleteMany({ where: { role: { in: ['CLIENTE', 'LOJISTA'] } } });
    await db.record.updateMany({ where: { collection: 'events' }, data: { data: { quebrado: true } } });
    await db.record.create({ data: { collection: 'products', key: 'DEPOIS-DO-BACKUP', data: { x: 1 } } });
    await db.auditLog.create({ data: { actorRole: 'SISTEMA', via: 'sistema', action: 'teste.depois', summary: 'depois do backup' } });
    expect(await digest()).not.toBe(original);
    const brokenRecords = await db.record.count();

    /* sem confirmação, com a frase errada ou só simulando: nada muda */
    const broken = await digest();
    await expect(restoreBackup(m.id, {})).rejects.toMatchObject({ status: 400 });
    await expect(restoreBackup(m.id, { confirm: 'RESTAURAR' })).rejects.toMatchObject({ status: 400 });
    await expect(restoreBackup(m.id, { confirm: 'restaurar ' + m.id })).rejects.toMatchObject({ status: 400 });
    const dry = await restoreBackup(m.id, { dryRun: true });
    expect(dry).toMatchObject({ restored: false, dryRun: true, expected: m.counts });
    expect(await digest()).toBe(broken);
    expect(await db.backupRun.count({ where: { note: { startsWith: 'Cópia automática antes' } } })).toBe(safetyBefore);

    /* restaura de verdade */
    const result = await restoreBackup(m.id, { confirm: restoreConfirmation(m.id) });
    expect(result.restored).toBe(true);
    expect(result.safetyBackupId).toBeTruthy();
    expect(await digest()).toBe(original);
    expect({ user: await db.user.count(), record: await db.record.count(), apiKey: await db.apiKey.count() }).toEqual(countsBefore);
    expect(await db.record.findFirst({ where: { key: 'DEPOIS-DO-BACKUP' } })).toBeNull();

    /* a cópia de segurança guarda o estado estragado e pode ser restaurada */
    const safety = verifyBackup(result.safetyBackupId!).manifest;
    expect(safety.origin).toBe('seguranca');
    expect(safety.counts.record).toBe(brokenRecords);
    expect(brokenRecords).not.toBe(m.counts.record);

    /* auditoria nunca é apagada: o que veio depois do backup continua lá, e a restauração foi registrada */
    expect(await db.auditLog.count({ where: { action: 'teste.depois' } })).toBe(1);
    expect(await db.auditLog.count({ where: { action: 'backup.restore' } })).toBeGreaterThan(0);

    /* sessão aberta continua valendo e o contador de registros segue funcionando */
    expect(await db.session.findUnique({ where: { id: session.id } })).not.toBeNull();
    const novo = await db.record.create({ data: { collection: 'products', key: 'NOVO-APOS-RESTAURAR', data: { ok: true } } });
    expect(novo.seq).toBeGreaterThan((await db.record.aggregate({ _max: { seq: true }, where: { key: { not: 'NOVO-APOS-RESTAURAR' } } }))._max.seq ?? 0);
    await db.record.delete({ where: { id: novo.id } });
    await db.session.delete({ where: { id: session.id } });
  });

  it('a cópia de segurança desfaz uma restauração', async () => {
    const original = await digest();
    const m = await createBackup({ kind: 'json' });
    await db.record.deleteMany({ where: { collection: 'banners' } });
    const estragado = await digest();
    const r = await restoreBackup(m.id, { confirm: restoreConfirmation(m.id) });
    expect(await digest()).toBe(original);
    await restoreBackup(r.safetyBackupId!, { confirm: restoreConfirmation(r.safetyBackupId!) });
    expect(await digest()).toBe(estragado);
    await restoreBackup(m.id, { confirm: restoreConfirmation(m.id) }); // volta ao estado bom para os próximos testes
    expect(await digest()).toBe(original);
  });

  it('se algo falhar no meio, nada é alterado (transação única)', async () => {
    const m = await createBackup({ kind: 'json' });
    /* corrompe o conteúdo mantendo manifesto coerente: uma data inválida num registro */
    const { gunzipSync, gzipSync } = await import('node:zlib');
    const file = join(dir, m.file);
    const snap = JSON.parse(gunzipSync(readFileSync(file)).toString('utf8'));
    snap.tables.record[0].createdAt = 'isto-nao-e-data';
    const bytes = gzipSync(Buffer.from(JSON.stringify(snap)));
    writeFileSync(file, bytes);
    const manifest = { ...m, sizeBytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') };
    writeFileSync(join(dir, `${m.file}.manifest.json`), JSON.stringify(manifest));
    const before = await digest();
    await expect(restoreBackup(m.id, { confirm: restoreConfirmation(m.id) })).rejects.toMatchObject({ code: 'backup_ilegivel' });
    expect(await digest()).toBe(before);
  });
});

describe('retenção', () => {
  const at = (iso: string, origin: BackupManifest['origin'] = 'automatico', id = iso) => ({ id, createdAt: iso, origin });

  it('mantém o mais novo de cada um dos últimos 7 dias e de cada uma das últimas 4 semanas', () => {
    const items = [];
    for (let d = 0; d < 40; d++) {
      const day = new Date(Date.UTC(2026, 11, 22 - d)).toISOString().slice(0, 10);
      items.push(at(`${day}T03:00:00.000Z`), at(`${day}T01:00:00.000Z`));
    }
    const { keep, remove } = selectRetention(items, 7, 4);
    for (let d = 0; d < 7; d++) expect(keep).toContain(new Date(Date.UTC(2026, 11, 22 - d)).toISOString().slice(0, 10) + 'T03:00:00.000Z');
    expect(keep).not.toContain('2026-12-22T01:00:00.000Z'); // um por dia
    expect(keep.length).toBeGreaterThanOrEqual(7);
    expect(keep.length).toBeLessThanOrEqual(7 + 4);
    expect(remove.length + keep.length).toBe(items.length);
    expect(remove).toContain('2026-11-20T03:00:00.000Z');
  });

  it('nunca toca em backups manuais nem em cópias de segurança', () => {
    const items = [at('2026-01-01T00:00:00.000Z', 'manual'), at('2026-01-02T00:00:00.000Z', 'seguranca'), at('2026-01-03T00:00:00.000Z'), at('2026-01-04T00:00:00.000Z')];
    const { keep, remove } = selectRetention(items, 1, 0);
    expect(keep).toEqual(['2026-01-04T00:00:00.000Z']);
    expect(remove).toEqual(['2026-01-03T00:00:00.000Z']);
  });

  it('apaga arquivos e registros antigos de verdade', async () => {
    const a = await createBackup({ kind: 'json', origin: 'automatico' });
    const b = await createBackup({ kind: 'json', origin: 'automatico' });
    const manual = await createBackup({ kind: 'json', origin: 'manual' });
    const out = await pruneBackups({ keepDaily: 1, keepWeekly: 0 });
    expect(out.removed).not.toContain(manual.id);
    expect(existsSync(join(dir, manual.file))).toBe(true);
    const ids = (await listBackups()).map((x) => x.id);
    expect(ids).toContain(manual.id);
    expect(ids.filter((id) => id === a.id || id === b.id)).toHaveLength(1);
    expect(await db.backupRun.count({ where: { id: { in: out.removed } } })).toBe(0);
    for (const id of out.removed) expect(readdirSync(dir).some((n) => n.includes(id))).toBe(false);
  });
});

describe('API /api/v1/admin/backups', () => {
  it('só a administração entra: visitante 401, cliente 403', async () => {
    expect((await listRoute(req('/api/v1/admin/backups'))).status).toBe(401);
    expect((await listRoute(req('/api/v1/admin/backups', { key: clienteKey }))).status).toBe(403);
    expect((await createRoute(post('/api/v1/admin/backups', clienteKey, {}))).status).toBe(403);
    expect((await restoreRoute(post('/api/v1/admin/backups/x/restore', clienteKey, {}), params('x'))).status).toBe(403);
  });

  it('chave de administração com escopo limitado precisa do escopo de backups', async () => {
    const admin = await actorByEmail('admin@gplus.local');
    const limited = await createApiKey({ userId: admin.id, name: 'só projetos', scopes: ['projects:read'] });
    expect((await listRoute(req('/api/v1/admin/backups', { key: limited.key }))).status).toBe(403);
    const ok = await createApiKey({ userId: admin.id, name: 'backups leitura', scopes: ['backups:read'] });
    expect((await listRoute(req('/api/v1/admin/backups', { key: ok.key }))).status).toBe(200);
    expect((await createRoute(post('/api/v1/admin/backups', ok.key, {}))).status).toBe(403);
  });

  it('cria, lista, confere e restaura com auditoria', async () => {
    const created = await createRoute(post('/api/v1/admin/backups', adminKey, { note: 'pela API' }));
    expect(created.status).toBe(201);
    const m = (await created.json()) as BackupManifest;
    expect(m.origin).toBe('manual');
    expect((await createRoute(req('/api/v1/admin/backups', { method: 'POST', key: adminKey }))).status).toBe(201); // corpo é opcional

    const list = await (await listRoute(req('/api/v1/admin/backups', { key: adminKey }))).json();
    expect(list.items.some((i: { id: string }) => i.id === m.id)).toBe(true);
    expect(typeof list.pgDump).toBe('boolean');

    const detail = await (await detailRoute(req(`/api/v1/admin/backups/${m.id}`, { key: adminKey }), params(m.id))).json();
    expect(detail.integrity.ok).toBe(true);
    expect((await detailRoute(req('/api/v1/admin/backups/naoexiste1234', { key: adminKey }), params('naoexiste1234'))).status).toBe(404);

    /* estraga e tenta restaurar sem a frase: 400 e nada muda */
    await db.record.deleteMany({ where: { collection: 'coupons' } });
    const broken = await digest();
    const refused = await restoreRoute(post(`/api/v1/admin/backups/${m.id}/restore`, adminKey, { confirm: 'sim' }), params(m.id));
    expect(refused.status).toBe(400);
    expect(await digest()).toBe(broken);
    expect(await db.auditLog.count({ where: { action: 'backup.restore_failed' } })).toBeGreaterThan(0);

    const dry = await restoreRoute(post(`/api/v1/admin/backups/${m.id}/restore`, adminKey, { dryRun: true }), params(m.id));
    expect(dry.status).toBe(200);
    expect(await digest()).toBe(broken);

    const done = await restoreRoute(post(`/api/v1/admin/backups/${m.id}/restore`, adminKey, { confirm: restoreConfirmation(m.id) }), params(m.id));
    expect(done.status).toBe(200);
    const body = await done.json();
    expect(body).toMatchObject({ restored: true, backupId: m.id });
    expect(await db.record.count({ where: { collection: 'coupons' } })).toBeGreaterThan(0);

    const admin = await actorByEmail('admin@gplus.local');
    const log = await db.auditLog.findFirstOrThrow({ where: { action: 'backup.restore', actorId: admin.id }, orderBy: { at: 'desc' } });
    expect(log.via).toBe('api');
  });

  it('pg_dump: sem o programa instalado, pedir esse formato dá erro claro', async () => {
    if (pgDumpAvailable()) return; // com pg_dump instalado, o formato funciona e este caso não se aplica
    await expect(createBackup({ kind: 'pg_dump' })).rejects.toMatchObject({ code: 'pg_dump_indisponivel' });
  });
});
