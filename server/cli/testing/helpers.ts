/* Ajudantes dos testes: Io em memória, pasta temporária e execução da CLI capturando a saída. */
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { run } from '../main';
import type { Io } from '../lib/io';

export type Captured = { code: number; out: string; err: string; json: <T = unknown>() => T };

export type Persona = {
  env: Record<string, string | undefined>;
  fetchImpl?: typeof fetch;
  /** Texto que "chega por pipe". */
  stdin?: string | null;
  /** Respostas às perguntas interativas, em ordem. */
  answers?: string[];
};

export function tempDir(prefix = 'gplus-cli-'): { dir: string; clean: () => void } {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  return { dir, clean: () => rmSync(dir, { recursive: true, force: true }) };
}

export async function gplus(persona: Persona, ...argv: string[]): Promise<Captured> {
  let out = '';
  let err = '';
  const answers = [...(persona.answers ?? [])];
  const io: Io = {
    out: (t) => { out += t; },
    err: (t) => { err += t; },
    env: persona.env,
    interactive: persona.answers !== undefined,
    readStdin: async () => persona.stdin ?? null,
    ask: async () => (persona.answers === undefined ? null : (answers.shift() ?? '')),
    sleep: async () => undefined,
    fetchImpl: persona.fetchImpl,
  };
  const code = await run(argv, io);
  return { code, out, err, json: <T,>() => JSON.parse(out) as T };
}
