import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/** Carrega `.env` (ou, se não existir, `.env.example`) sem sobrescrever variáveis já definidas. */
export function loadEnv(): void {
  for (const name of ['.env', '.env.example']) {
    const file = resolve(root, name);
    if (existsSync(file)) {
      process.loadEnvFile(file);
      return;
    }
  }
}
