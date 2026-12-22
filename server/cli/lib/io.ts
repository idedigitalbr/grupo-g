/*
 * Entrada e saída da CLI isoladas num objeto, para os testes trocarem tudo por memória.
 */
import { createInterface } from 'node:readline';
import type { Env } from './config';

export type Io = {
  out: (text: string) => void;
  err: (text: string) => void;
  env: Env;
  /** Lê tudo o que veio por pipe (stdin). `null` se o terminal é interativo. */
  readStdin: () => Promise<string | null>;
  /** Pergunta algo ao usuário. `secret` esconde o que é digitado. `null` se não há terminal. */
  ask: (question: string, options?: { secret?: boolean }) => Promise<string | null>;
  interactive: boolean;
  /** Espera (para testes não esperarem de verdade). */
  sleep?: (ms: number) => Promise<void>;
  fetchImpl?: typeof fetch;
};

export function processIo(): Io {
  return {
    out: (text) => process.stdout.write(text),
    err: (text) => process.stderr.write(text),
    env: process.env,
    interactive: Boolean(process.stdin.isTTY && process.stdout.isTTY),
    async readStdin() {
      if (process.stdin.isTTY) return null;
      const chunks: Buffer[] = [];
      for await (const chunk of process.stdin) chunks.push(chunk as Buffer);
      return Buffer.concat(chunks).toString('utf8');
    },
    ask(question, options = {}) {
      if (!process.stdin.isTTY) return Promise.resolve(null);
      return new Promise((resolve) => {
        const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
        if (options.secret) {
          const muted = rl as unknown as { _writeToOutput: (s: string) => void };
          muted._writeToOutput = (s: string) => {
            if (s.includes(question)) process.stdout.write(s);
          };
        }
        rl.question(question, (answer) => {
          rl.close();
          if (options.secret) process.stdout.write('\n');
          resolve(answer);
        });
      });
    },
  };
}

/** Erro de uso da CLI (opção faltando, comando desconhecido): sai com código 2 e mostra a mensagem. */
export class UsageError extends Error {
  constructor(message: string, public hint?: string) {
    super(message);
    this.name = 'UsageError';
  }
}
