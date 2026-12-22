/*
 * Configuração da CLI: onde está o servidor e qual chave de acesso usar.
 * Ordem de prioridade: opções da linha de comando > variáveis de ambiente > arquivo de configuração.
 * O arquivo fica em ~/.gplus/config.json (ou no caminho de GPLUS_CONFIG) e só o dono pode ler.
 */
import { chmodSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';

export const DEFAULT_URL = 'http://localhost:3100';

export type StoredConfig = {
  url?: string;
  key?: string;
  /** Só informativo (mostrado em `gplus config`): quem era o dono da chave quando ela foi salva. */
  user?: { name: string; role: string; email?: string };
};

export type Env = Record<string, string | undefined>;

export function configPath(env: Env = process.env): string {
  return env.GPLUS_CONFIG?.trim() || join(homedir(), '.gplus', 'config.json');
}

export function readConfig(env: Env = process.env): StoredConfig {
  const file = configPath(env);
  if (!existsSync(file)) return {};
  try {
    const data = JSON.parse(readFileSync(file, 'utf8')) as unknown;
    return data && typeof data === 'object' && !Array.isArray(data) ? (data as StoredConfig) : {};
  } catch {
    return {};
  }
}

export function writeConfig(config: StoredConfig, env: Env = process.env): string {
  const file = configPath(env);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify(config, null, 2)}\n`, { encoding: 'utf8', mode: 0o600 });
  try {
    chmodSync(file, 0o600);
  } catch {
    /* Windows: as permissões do usuário já protegem a pasta pessoal */
  }
  return file;
}

export function clearConfig(env: Env = process.env): boolean {
  const file = configPath(env);
  if (!existsSync(file)) return false;
  rmSync(file, { force: true });
  return true;
}

export type Connection = { url: string; key: string | null; source: { url: string; key: string } };

/** Junta flags, ambiente e arquivo. `source` diz de onde veio cada valor (útil em `config show`). */
export function resolveConnection(flags: { url?: string; key?: string }, env: Env = process.env): Connection {
  const stored = readConfig(env);
  const pick = (flag: string | undefined, envValue: string | undefined, file: string | undefined, fallback: string | null): [string | null, string] => {
    if (flag?.trim()) return [flag.trim(), 'opção'];
    if (envValue?.trim()) return [envValue.trim(), 'ambiente'];
    if (file?.trim()) return [file.trim(), 'arquivo'];
    return [fallback, fallback ? 'padrão' : 'nenhuma'];
  };
  const [url, urlFrom] = pick(flags.url, env.GPLUS_URL, stored.url, DEFAULT_URL);
  const [key, keyFrom] = pick(flags.key, env.GPLUS_KEY, stored.key, null);
  return { url: normalizeUrl(url ?? DEFAULT_URL), key, source: { url: urlFrom, key: keyFrom } };
}

export function normalizeUrl(url: string): string {
  const trimmed = url.trim().replace(/\/+$/, '');
  if (!/^https?:\/\//i.test(trimmed)) throw new Error(`Endereço inválido: "${url}". Use algo como http://localhost:3100`);
  return trimmed;
}

/** Mostra só o começo da chave (nunca inteira). */
export function maskKey(key: string | null | undefined): string {
  if (!key) return '(nenhuma)';
  return `${key.slice(0, 12)}…`;
}
