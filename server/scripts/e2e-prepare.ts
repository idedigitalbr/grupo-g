/*
 * Prepara o banco descartável dos testes de navegador (gplus_e2e): recria, migra e semeia.
 * Uso: tsx scripts/e2e-prepare.ts   (o Playwright chama antes de subir o servidor)
 */
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { Client } from 'pg';
import { dbConfig, dbStart } from './db';

const E2E_DB = 'gplus_e2e';
const cfg = dbConfig();
await dbStart();

const admin = new Client({ host: cfg.host, port: cfg.port, user: cfg.user, password: cfg.password, database: 'postgres' });
await admin.connect();
await admin.query(`drop database if exists ${E2E_DB} with (force)`);
await admin.query(`create database ${E2E_DB}`);
await admin.end();

process.env.DATABASE_URL = `postgresql://${encodeURIComponent(cfg.user)}:${encodeURIComponent(cfg.password)}@${cfg.host}:${cfg.port}/${E2E_DB}`;
process.env.BETTER_AUTH_SECRET ??= 'segredo-e2e-com-mais-de-trinta-e-dois-caracteres';

const cli = createRequire(import.meta.url).resolve('prisma/build/index.js');
const migrate = spawnSync(process.execPath, [cli, 'migrate', 'deploy'], { env: process.env, encoding: 'utf8', windowsHide: true });
if (migrate.status !== 0) throw new Error(`migrate deploy falhou: ${migrate.stdout}${migrate.stderr}`);

const { seedDemo } = await import('../src/lib/seed');
const { db } = await import('../src/lib/db');
await seedDemo();
await db.$disconnect();
console.log(`Banco ${E2E_DB} pronto.`);
