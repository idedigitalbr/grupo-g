/*
 * Servidor MCP do Grupo G+ (Model Context Protocol, transporte stdio, JSON-RPC 2.0, uma mensagem por linha).
 * Sem dependências: implementa só o que as ferramentas precisam (initialize, ping, tools/list, tools/call).
 *
 * Cada pessoa liga o seu próprio servidor MCP com a sua chave de acesso (GPLUS_KEY): a IA enxerga e muda
 * exatamente o que o perfil dessa chave pode, nada além. Quem decide é sempre o servidor da plataforma.
 */
import { createInterface } from 'node:readline';
import type { Readable, Writable } from 'node:stream';
import { GplusApiError, type GplusClient } from '../lib/client';

export const MCP_VERSION = '0.1.0';
const SUPPORTED_PROTOCOLS = ['2025-06-18', '2025-03-26', '2024-11-05'];

type Json = Record<string, unknown>;
type Message = { jsonrpc?: string; id?: string | number | null; method?: string; params?: Json };
type Response = { jsonrpc: '2.0'; id: string | number | null; result?: unknown; error?: { code: number; message: string; data?: unknown } };

type Tool = {
  name: string;
  description: string;
  inputSchema: Json;
  annotations: { title: string; readOnlyHint: boolean; destructiveHint?: boolean; idempotentHint?: boolean; openWorldHint: false };
  run: (client: GplusClient, args: Json) => Promise<unknown>;
};

const collectionProp = { type: 'string', description: 'Nome da coleção, por exemplo projects, proposals, leads, products. Use gplus_list_collections para ver quais existem.' };
const idProp = { type: 'string', description: 'Id do registro.' };

function str(args: Json, name: string): string {
  const v = args[name];
  if (typeof v !== 'string' || !v.trim()) throw new GplusApiError(400, 'requisicao_invalida', `O argumento "${name}" é obrigatório (texto).`);
  return v.trim();
}

function obj(args: Json, name: string): Json {
  const v = args[name];
  if (!v || typeof v !== 'object' || Array.isArray(v)) throw new GplusApiError(400, 'requisicao_invalida', `O argumento "${name}" é obrigatório (objeto JSON).`);
  return v as Json;
}

function int(args: Json, name: string): number | undefined {
  const v = args[name];
  if (v === undefined || v === null) return undefined;
  if (typeof v !== 'number' || !Number.isInteger(v) || v < 0) throw new GplusApiError(400, 'requisicao_invalida', `O argumento "${name}" precisa ser um número inteiro.`);
  return v;
}

export const TOOLS: Tool[] = [
  {
    name: 'gplus_whoami',
    description: 'Mostra quem está conectado (nome, perfil, loja) e o que esse perfil pode ler, criar, editar e apagar em cada coleção. Comece por aqui.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    annotations: { title: 'Quem sou eu', readOnlyHint: true, openWorldHint: false },
    run: (client) => client.me(),
  },
  {
    name: 'gplus_list_collections',
    description: 'Lista as coleções de dados que este perfil pode ler (projetos, propostas, lojas, produtos, leads etc.) e se pode criar, editar ou apagar em cada uma.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    annotations: { title: 'Coleções', readOnlyHint: true, openWorldHint: false },
    run: async (client) => ({ items: await client.collections() }),
  },
  {
    name: 'gplus_list',
    description: 'Lista registros de uma coleção, 18 por vez. Para "ver mais", repita a chamada com `after` igual ao `nextCursor` recebido. Aceita busca por texto (`q`) e filtros exatos por campo (`filters`).',
    inputSchema: {
      type: 'object',
      properties: {
        collection: collectionProp,
        q: { type: 'string', description: 'Texto a procurar em qualquer campo do registro.' },
        filters: { type: 'object', additionalProperties: { type: 'string' }, description: 'Filtros exatos, por exemplo {"status": "Em andamento"}.' },
        limit: { type: 'integer', minimum: 1, maximum: 100, description: 'Quantos registros trazer (padrão 18).' },
        after: { type: 'integer', minimum: 0, description: 'Cursor `nextCursor` da página anterior.' },
      },
      required: ['collection'],
      additionalProperties: false,
    },
    annotations: { title: 'Listar registros', readOnlyHint: true, openWorldHint: false },
    run: (client, args) => {
      const filters = args.filters && typeof args.filters === 'object' && !Array.isArray(args.filters) ? Object.fromEntries(Object.entries(args.filters as Json).map(([k, v]) => [k, String(v)])) : undefined;
      return client.list(str(args, 'collection'), { q: typeof args.q === 'string' ? args.q : undefined, where: filters, limit: int(args, 'limit'), after: int(args, 'after') });
    },
  },
  {
    name: 'gplus_get',
    description: 'Lê um registro pelo id.',
    inputSchema: { type: 'object', properties: { collection: collectionProp, id: idProp }, required: ['collection', 'id'], additionalProperties: false },
    annotations: { title: 'Ler registro', readOnlyHint: true, openWorldHint: false },
    run: (client, args) => client.get(str(args, 'collection'), str(args, 'id')),
  },
  {
    name: 'gplus_create',
    description: 'Cria um registro numa coleção. `record` é o conteúdo; `id` é opcional (o servidor gera um se faltar). Só funciona se o perfil puder criar nessa coleção.',
    inputSchema: {
      type: 'object',
      properties: { collection: collectionProp, record: { type: 'object', description: 'Campos do registro, por exemplo {"title": "Casa Alfa", "status": "Em andamento"}.' } },
      required: ['collection', 'record'],
      additionalProperties: false,
    },
    annotations: { title: 'Criar registro', readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    run: (client, args) => client.create(str(args, 'collection'), obj(args, 'record')),
  },
  {
    name: 'gplus_update',
    description: 'Altera um registro. Por padrão muda só os campos enviados em `fields`; com `replace: true` troca o registro inteiro (campos que não forem enviados somem).',
    inputSchema: {
      type: 'object',
      properties: {
        collection: collectionProp,
        id: idProp,
        fields: { type: 'object', description: 'Campos a mudar, por exemplo {"status": "Concluído"}.' },
        replace: { type: 'boolean', description: 'true = substitui o registro inteiro. Padrão: false.' },
      },
      required: ['collection', 'id', 'fields'],
      additionalProperties: false,
    },
    annotations: { title: 'Alterar registro', readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    run: (client, args) => (args.replace === true ? client.replace(str(args, 'collection'), str(args, 'id'), obj(args, 'fields')) : client.update(str(args, 'collection'), str(args, 'id'), obj(args, 'fields'))),
  },
  {
    name: 'gplus_delete',
    description: 'Apaga um registro. Ação difícil de desfazer: só use quando a pessoa pediu claramente e passe `confirm: true`.',
    inputSchema: {
      type: 'object',
      properties: { collection: collectionProp, id: idProp, confirm: { type: 'boolean', description: 'Precisa ser true para apagar.' } },
      required: ['collection', 'id', 'confirm'],
      additionalProperties: false,
    },
    annotations: { title: 'Apagar registro', readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: false },
    run: (client, args) => {
      if (args.confirm !== true) throw new GplusApiError(400, 'requisicao_invalida', 'Para apagar, envie confirm: true (e só depois de a pessoa pedir isso claramente).');
      return client.remove(str(args, 'collection'), str(args, 'id'));
    },
  },
];

const INSTRUCTIONS = [
  'Plataforma Grupo G+ (arquitetos, lojas e clientes). Você age com a chave e o perfil da pessoa que conectou este servidor: o servidor da plataforma recusa o que o perfil não pode fazer.',
  'Comece com gplus_whoami para saber o perfil e as coleções disponíveis. Listas vêm 18 por vez: use nextCursor em `after` para ver mais.',
  'Antes de criar, alterar ou apagar, confirme com a pessoa o que será feito. Nunca invente dados: use só o que a pessoa informou ou o que está na plataforma.',
].join(' ');

function ok(id: Message['id'], result: unknown): Response {
  return { jsonrpc: '2.0', id: id ?? null, result };
}

function fail(id: Message['id'], code: number, message: string): Response {
  return { jsonrpc: '2.0', id: id ?? null, error: { code, message } };
}

/** Texto do erro para a IA entender e agir (ela vê o código e a mensagem em português). */
export function errorText(e: unknown): string {
  if (e instanceof GplusApiError) {
    const details = e.details ? ` Detalhes: ${JSON.stringify(e.details)}` : '';
    return `Erro${e.status ? ` ${e.status}` : ''} (${e.code}): ${e.message}${details}`;
  }
  return `Erro inesperado: ${e instanceof Error ? e.message : String(e)}`;
}

/** Processa uma mensagem. Notificações (sem id) não têm resposta (`null`). */
export function createMcpHandler(client: GplusClient, info: { name?: string; version?: string } = {}) {
  return async function handle(msg: Message): Promise<Response | null> {
    const isNotification = msg.id === undefined || msg.id === null;
    if (typeof msg.method !== 'string') return isNotification ? null : fail(msg.id, -32600, 'Mensagem inválida.');
    switch (msg.method) {
      case 'initialize': {
        const asked = typeof msg.params?.protocolVersion === 'string' ? msg.params.protocolVersion : '';
        return ok(msg.id, {
          protocolVersion: SUPPORTED_PROTOCOLS.includes(asked) ? asked : SUPPORTED_PROTOCOLS[0],
          capabilities: { tools: { listChanged: false } },
          serverInfo: { name: info.name ?? 'gplus', version: info.version ?? MCP_VERSION },
          instructions: INSTRUCTIONS,
        });
      }
      case 'ping':
        return ok(msg.id, {});
      case 'tools/list':
        return ok(msg.id, { tools: TOOLS.map(({ name, description, inputSchema, annotations }) => ({ name, title: annotations.title, description, inputSchema, annotations })) });
      case 'tools/call': {
        const name = msg.params?.name;
        const tool = TOOLS.find((t) => t.name === name);
        if (!tool) return fail(msg.id, -32602, `Ferramenta desconhecida: ${String(name)}`);
        const args = (msg.params?.arguments && typeof msg.params.arguments === 'object' ? msg.params.arguments : {}) as Json;
        try {
          const result = await tool.run(client, args);
          return ok(msg.id, { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }], structuredContent: result && typeof result === 'object' && !Array.isArray(result) ? result : undefined, isError: false });
        } catch (e) {
          return ok(msg.id, { content: [{ type: 'text', text: errorText(e) }], isError: true });
        }
      }
      default:
        return isNotification ? null : fail(msg.id, -32601, `Método não suportado: ${msg.method}`);
    }
  };
}

/** Liga o servidor a um par de streams (stdin e stdout no uso real). Termina quando a entrada fecha. */
export async function serveMcp(handle: ReturnType<typeof createMcpHandler>, streams: { input: Readable; output: Writable; log?: (line: string) => void }): Promise<void> {
  const rl = createInterface({ input: streams.input, crlfDelay: Infinity });
  const pending = new Set<Promise<void>>();
  const send = (res: Response) => streams.output.write(`${JSON.stringify(res)}\n`);
  for await (const line of rl) {
    if (!line.trim()) continue;
    let parsed: Message | Message[];
    try {
      parsed = JSON.parse(line) as Message | Message[];
    } catch {
      send(fail(null, -32700, 'JSON inválido.'));
      continue;
    }
    const batch = Array.isArray(parsed) ? parsed : [parsed];
    const job = (async () => {
      for (const m of batch) {
        try {
          const res = await handle(m);
          if (res) send(res);
        } catch (e) {
          streams.log?.(`erro interno: ${e instanceof Error ? e.message : String(e)}`);
          if (m.id !== undefined && m.id !== null) send(fail(m.id, -32603, 'Erro interno.'));
        }
      }
    })();
    pending.add(job);
    void job.finally(() => pending.delete(job));
  }
  await Promise.all(pending);
}
