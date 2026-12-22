/*
 * Prepara um banco de teste descartável (gplus_test) no PostgreSQL local:
 * sobe o servidor se preciso, recria o banco e aplica as migrações.
 */
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { Client } from 'pg';
import { dbConfig, dbStart } from '../scripts/db';

export const TEST_DB = 'gplus_test';

export default async function setup() {
  await dbStart();
  const cfg = dbConfig();
  const admin = new Client({ host: cfg.host, port: cfg.port, user: cfg.user, password: cfg.password, database: 'postgres' });
  await admin.connect();
  await admin.query(`drop database if exists ${TEST_DB} with (force)`);
  await admin.query(`create database ${TEST_DB}`);
  await admin.end();

  const url = `postgresql://${encodeURIComponent(cfg.user)}:${encodeURIComponent(cfg.password)}@${cfg.host}:${cfg.port}/${TEST_DB}`;
  const cli = createRequire(import.meta.url).resolve('prisma/build/index.js');
  const r = spawnSync(process.execPath, [cli, 'migrate', 'deploy'], { env: { ...process.env, DATABASE_URL: url }, encoding: 'utf8', windowsHide: true });
  if (r.status !== 0) throw new Error(`migrate deploy falhou: ${r.stdout}${r.stderr}`);
}
