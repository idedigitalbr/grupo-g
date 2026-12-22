/*
 * Estrutura comum dos comandos: cada comando declara suas opções e recebe um contexto pronto
 * (cliente HTTP já configurado, entrada e saída, opções lidas).
 */
import { parseArgs, type ParseArgsConfig } from 'node:util';
import { readFileSync } from 'node:fs';
import { GplusClient, type Via } from './client';
import { resolveConnection, type Connection } from './config';
import { UsageError, type Io } from './io';
import { json } from './output';

export type OptionSpec = NonNullable<ParseArgsConfig['options']>;

export type Ctx = {
  io: Io;
  values: Record<string, string | boolean | (string | boolean)[] | undefined>;
  positionals: string[];
  /** `--json`: saída para máquinas. */
  asJson: boolean;
  connection: Connection;
  /** Cliente HTTP com a chave encontrada (opção, ambiente ou arquivo). */
  client: (via?: Via) => GplusClient;
  print: (human: string, machine?: unknown) => void;
  str: (name: string) => string | undefined;
  num: (name: string) => number | undefined;
  flag: (name: string) => boolean;
  list: (name: string) => string[];
};

export type Command = {
  name: string;
  summary: string;
  usage: string[];
  options?: OptionSpec;
  run: (ctx: Ctx) => Promise<void | number>;
};

/** Opções que valem para todos os comandos. */
export const GLOBAL_OPTIONS: OptionSpec = {
  url: { type: 'string' },
  key: { type: 'string' },
  json: { type: 'boolean' },
  help: { type: 'boolean', short: 'h' },
};

export function buildCtx(command: Command, argv: string[], io: Io): Ctx & { help: boolean } {
  let parsed;
  try {
    parsed = parseArgs({ args: argv, options: { ...GLOBAL_OPTIONS, ...(command.options ?? {}) }, allowPositionals: true, strict: true });
  } catch (e) {
    throw new UsageError(e instanceof Error ? e.message.replace(/^Unknown option/, 'Opção desconhecida').replace(/\. To specify a positional.*$/, '.') : String(e), `Veja: gplus ${command.name} --help`);
  }
  const values = parsed.values as Ctx['values'];
  const asJson = values.json === true;
  const connection = resolveConnection({ url: values.url as string | undefined, key: values.key as string | undefined }, io.env);
  const ctx: Ctx & { help: boolean } = {
    io,
    values,
    positionals: parsed.positionals,
    asJson,
    connection,
    help: values.help === true,
    client: (via = 'cli') => new GplusClient({ baseUrl: connection.url, key: connection.key, via, fetchImpl: io.fetchImpl, sleep: io.sleep }),
    print: (human, machine) => io.out(asJson ? json(machine ?? human) : human),
    str: (name) => {
      const v = values[name];
      return typeof v === 'string' ? v : undefined;
    },
    num: (name) => {
      const v = values[name];
      if (typeof v !== 'string') return undefined;
      const n = Number(v);
      if (!Number.isFinite(n) || n < 0) throw new UsageError(`--${name} precisa ser um número (recebi "${v}").`);
      return n;
    },
    flag: (name) => values[name] === true,
    list: (name) => {
      const v = values[name];
      return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : typeof v === 'string' ? [v] : [];
    },
  };
  return ctx;
}

export function need(ctx: Ctx, index: number, what: string, usage: string): string {
  const value = ctx.positionals[index];
  if (!value) throw new UsageError(`Faltou ${what}.`, `Uso: ${usage}`);
  return value;
}

/** Converte `valor` de `--set campo=valor`: JSON quando for JSON válido (números, true, listas), senão texto. */
export function parseValue(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return raw;
  }
}

/**
 * Monta o corpo de create/update a partir de --data (JSON), --file, --set campo=valor ou stdin (pipe).
 * Devolve `null` se nada foi informado.
 */
export async function readBody(ctx: Ctx): Promise<Record<string, unknown> | null> {
  const parts: Record<string, unknown>[] = [];
  const inline = ctx.str('data');
  const file = ctx.str('file');
  const sets = ctx.list('set');
  const object = (value: unknown, from: string): Record<string, unknown> => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new UsageError(`${from} precisa ser um objeto JSON ({ ... }).`);
    return value as Record<string, unknown>;
  };
  if (inline !== undefined) parts.push(object(parseJson(inline, '--data'), '--data'));
  if (file) {
    let text: string;
    try {
      text = readFileSync(file, 'utf8');
    } catch {
      throw new UsageError(`Não consegui ler o arquivo "${file}".`);
    }
    parts.push(object(parseJson(text, file), file));
  }
  if (sets.length) {
    const fields: Record<string, unknown> = {};
    for (const item of sets) {
      const at = item.indexOf('=');
      if (at < 1) throw new UsageError(`--set precisa ser campo=valor (recebi "${item}").`);
      fields[item.slice(0, at)] = parseValue(item.slice(at + 1));
    }
    parts.push(fields);
  }
  if (!parts.length) {
    const piped = await ctx.io.readStdin();
    if (piped?.trim()) parts.push(object(parseJson(piped, 'a entrada (stdin)'), 'a entrada (stdin)'));
  }
  return parts.length ? Object.assign({}, ...parts) : null;
}

export function parseJson(text: string, from: string): unknown {
  try {
    return JSON.parse(text);
  } catch (e) {
    throw new UsageError(`JSON inválido em ${from}: ${e instanceof Error ? e.message : String(e)}`);
  }
}

/** Pede confirmação (s/N). Sem terminal, exige --yes. */
export async function confirm(ctx: Ctx, question: string): Promise<boolean> {
  if (ctx.flag('yes')) return true;
  const answer = await ctx.io.ask(`${question} [s/N] `);
  if (answer === null) throw new UsageError('Esta ação precisa de confirmação. Rode de novo com --yes.');
  return /^(s|sim|y|yes)$/i.test(answer.trim());
}
