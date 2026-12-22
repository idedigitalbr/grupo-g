/* mcp (servidor para IAs), actions (pacote do ChatGPT), dashboard */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { adaptForChatGpt, genericSpec, GPT_INSTRUCTIONS, readme } from '../chatgpt/pack';
import { GplusClient } from '../lib/client';
import type { Command } from '../lib/command';
import { UsageError } from '../lib/io';
import { json } from '../lib/output';
import { createMcpHandler, serveMcp } from '../mcp/server';

export const mcp: Command = {
  name: 'mcp',
  summary: 'Liga o servidor MCP (para Claude, Codex e outras IAs) com a sua chave',
  usage: ['gplus mcp', 'Configuração típica: { "command": "node", "args": ["<pasta do servidor>/cli/bin/gplus.mjs", "mcp"], "env": { "GPLUS_URL": "http://localhost:3100", "GPLUS_KEY": "gplus_..." } }'],
  async run(ctx) {
    if (!ctx.connection.key) {
      throw new UsageError('O servidor MCP precisa de uma chave de acesso.', 'Defina GPLUS_KEY no ambiente do servidor MCP, ou rode antes: gplus login --token gplus_...');
    }
    const client = new GplusClient({ baseUrl: ctx.connection.url, key: ctx.connection.key, via: 'mcp', fetchImpl: ctx.io.fetchImpl, sleep: ctx.io.sleep });
    /* stdout é só do protocolo: avisos vão para stderr */
    ctx.io.err(`gplus MCP ligado em ${ctx.connection.url} (aguardando mensagens)\n`);
    await serveMcp(createMcpHandler(client), { input: process.stdin, output: process.stdout, log: (l) => ctx.io.err(`${l}\n`) });
  },
};

export const actions: Command = {
  name: 'actions',
  summary: 'Gera o pacote para o ChatGPT (GPT com Actions): esquema OpenAPI, instruções e passo a passo',
  usage: ['gplus actions [--out pasta] [--public-url https://g-mais.exemplo.com] [--live]'],
  options: { out: { type: 'string', short: 'o' }, 'public-url': { type: 'string' }, live: { type: 'boolean' } },
  async run(ctx) {
    const serverUrl = (ctx.str('public-url') ?? ctx.connection.url).replace(/\/+$/, '');
    if (!/^https?:\/\//i.test(serverUrl)) throw new UsageError('--public-url precisa começar com http:// ou https://');
    const folder = resolve(ctx.str('out') ?? 'gplus-chatgpt');
    const spec = ctx.flag('live') ? adaptForChatGpt(await ctx.client().openapi(), serverUrl) : genericSpec(serverUrl);
    mkdirSync(folder, { recursive: true });
    writeFileSync(join(folder, 'openapi.json'), json(spec), 'utf8');
    writeFileSync(join(folder, 'instrucoes-gpt.md'), `${GPT_INSTRUCTIONS}\n`, 'utf8');
    writeFileSync(join(folder, 'LEIA-ME.md'), readme(serverUrl), 'utf8');
    const warn = /^https?:\/\/(localhost|127\.|\[::1\])/i.test(serverUrl) ? '\nAtenção: o ChatGPT só enxerga endereços públicos com https (veja o LEIA-ME).\n' : '';
    ctx.print(`Pacote do ChatGPT gravado em ${folder}\n  openapi.json (${ctx.flag('live') ? 'do servidor' : 'genérico'}), instrucoes-gpt.md, LEIA-ME.md\n${warn}`, { folder, server: serverUrl, live: ctx.flag('live') });
  },
};

export const dashboard: Command = {
  name: 'dashboard',
  summary: 'Resumo do painel do seu perfil (contagens e avisos)',
  usage: ['gplus dashboard [--json]'],
  async run(ctx) {
    const data = await ctx.client().dashboard();
    ctx.print(`${JSON.stringify(data, null, 2)}\n`, data);
  },
};
