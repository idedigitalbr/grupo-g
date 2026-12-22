/* list, get, create, update, delete, export, import */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { GplusApiError, type ApiRecord } from '../lib/client';
import { confirm, need, parseJson, readBody, type Command } from '../lib/command';
import { UsageError } from '../lib/io';
import { json, recordView, recordsTable } from '../lib/output';

/** `--where campo=valor` (pode repetir) vira filtro da listagem. */
function whereOf(values: string[]): Record<string, string> {
  const where: Record<string, string> = {};
  for (const item of values) {
    const at = item.indexOf('=');
    if (at < 1) throw new UsageError(`--where precisa ser campo=valor (recebi "${item}").`);
    where[item.slice(0, at)] = item.slice(at + 1);
  }
  return where;
}

export const list: Command = {
  name: 'list',
  summary: 'Lista os registros de uma coleção (18 por vez; "Ver mais" com --after)',
  usage: ['gplus list <coleção> [-q texto] [--where campo=valor] [--limit 18] [--after N] [--all [--max 1000]] [--json]'],
  options: {
    q: { type: 'string', short: 'q' },
    where: { type: 'string', multiple: true },
    limit: { type: 'string' },
    after: { type: 'string' },
    all: { type: 'boolean' },
    max: { type: 'string' },
  },
  async run(ctx) {
    const collection = need(ctx, 0, 'a coleção', 'gplus list <coleção>');
    const client = ctx.client();
    const where = whereOf(ctx.list('where'));
    if (ctx.flag('all')) {
      const result = await client.listAll(collection, { q: ctx.str('q'), where, limit: ctx.num('limit'), max: ctx.num('max') });
      const note = result.truncated ? '(lista cortada: aumente o limite com --max)\n' : '';
      return void ctx.print(`${recordsTable(result.items)}\n${result.items.length} de ${result.total}\n${note}`, { items: result.items, total: result.total, truncated: result.truncated });
    }
    const page = await client.list(collection, { q: ctx.str('q'), where, limit: ctx.num('limit'), after: ctx.num('after') });
    const more = page.nextCursor !== null && page.nextCursor !== undefined ? `Ver mais: gplus list ${collection} --after ${page.nextCursor}\n` : '';
    ctx.print(`${recordsTable(page.items)}\n${page.items.length} de ${page.total}\n${more}`, page);
  },
};

export const get: Command = {
  name: 'get',
  summary: 'Mostra um registro',
  usage: ['gplus get <coleção> <id> [--json]'],
  async run(ctx) {
    const record = await ctx.client().get(need(ctx, 0, 'a coleção', 'gplus get <coleção> <id>'), need(ctx, 1, 'o id', 'gplus get <coleção> <id>'));
    ctx.print(recordView(record), record);
  },
};

const BODY_OPTIONS = { data: { type: 'string' }, file: { type: 'string' }, set: { type: 'string', multiple: true } } as const;

export const create: Command = {
  name: 'create',
  summary: 'Cria um registro (JSON em --data, --file, campos com --set ou pela entrada)',
  usage: [
    'gplus create <coleção> --data \'{"title":"Casa Alfa","status":"Em andamento"}\'',
    'gplus create <coleção> --set title="Casa Alfa" --set budget=120000',
    'gplus create <coleção> --file registro.json',
    'Get-Content registro.json | gplus create <coleção>',
  ],
  options: BODY_OPTIONS,
  async run(ctx) {
    const collection = need(ctx, 0, 'a coleção', 'gplus create <coleção> --data \'{...}\'');
    const body = await readBody(ctx);
    if (!body) throw new UsageError('Faltou o conteúdo do registro.', 'Use --data \'{...}\', --file arquivo.json, --set campo=valor ou envie o JSON pela entrada.');
    const record = await ctx.client().create(collection, body);
    ctx.print(`Criado ${collection}/${record.id}\n`, record);
  },
};

export const update: Command = {
  name: 'update',
  summary: 'Altera um registro (só os campos enviados; com --replace troca tudo)',
  usage: ['gplus update <coleção> <id> --set status="Concluído" [--data \'{...}\'] [--file arquivo.json] [--replace]'],
  options: { ...BODY_OPTIONS, replace: { type: 'boolean' } },
  async run(ctx) {
    const collection = need(ctx, 0, 'a coleção', 'gplus update <coleção> <id> --set campo=valor');
    const id = need(ctx, 1, 'o id', 'gplus update <coleção> <id> --set campo=valor');
    const body = await readBody(ctx);
    if (!body) throw new UsageError('Faltou o que alterar.', 'Use --set campo=valor, --data \'{...}\' ou --file arquivo.json.');
    const client = ctx.client();
    const record = ctx.flag('replace') ? await client.replace(collection, id, body) : await client.update(collection, id, body);
    ctx.print(`${ctx.flag('replace') ? 'Substituído' : 'Alterado'} ${collection}/${record.id}\n`, record);
  },
};

export const remove: Command = {
  name: 'delete',
  summary: 'Apaga um registro (pede confirmação; use --yes em scripts)',
  usage: ['gplus delete <coleção> <id> [--yes]'],
  options: { yes: { type: 'boolean', short: 'y' } },
  async run(ctx) {
    const collection = need(ctx, 0, 'a coleção', 'gplus delete <coleção> <id>');
    const id = need(ctx, 1, 'o id', 'gplus delete <coleção> <id>');
    if (!(await confirm(ctx, `Apagar ${collection}/${id}?`))) return void ctx.print('Cancelado.\n', { cancelled: true });
    const done = await ctx.client().remove(collection, id);
    ctx.print(`Apagado ${collection}/${done.id}\n`, done);
  },
};

/* ------------------------------ exportar e importar ------------------------------ */

function serialize(items: ApiRecord[], format: string): string {
  return format === 'ndjson' ? items.map((i) => JSON.stringify(i)).join('\n') + (items.length ? '\n' : '') : json(items);
}

function writeFileMkdir(file: string, content: string): void {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content, 'utf8');
}

export const exportCmd: Command = {
  name: 'export',
  summary: 'Salva os registros de uma coleção (ou de todas, com --all) em arquivos',
  usage: ['gplus export <coleção> [--out arquivo.json] [--format json|ndjson]', 'gplus export --all [--out pasta]'],
  options: { out: { type: 'string', short: 'o' }, format: { type: 'string' }, all: { type: 'boolean' }, 'no-meta': { type: 'boolean' } },
  async run(ctx) {
    const format = ctx.str('format') ?? 'json';
    if (format !== 'json' && format !== 'ndjson') throw new UsageError('--format precisa ser json ou ndjson.');
    const strip = (items: ApiRecord[]) => (ctx.flag('no-meta') ? items.map(({ _meta: _drop, ...rest }) => rest as ApiRecord) : items);
    const client = ctx.client();

    if (ctx.flag('all')) {
      const names = (await client.collections()).map((c) => c.name);
      const folder = resolve(ctx.str('out') ?? `gplus-export-${new Date().toISOString().slice(0, 10)}`);
      const summary: { collection: string; count: number; error?: string }[] = [];
      for (const name of names) {
        try {
          const { items } = await client.listAll(name);
          writeFileMkdir(join(folder, `${name}.${format}`), serialize(strip(items), format));
          summary.push({ collection: name, count: items.length });
        } catch (e) {
          if (!(e instanceof GplusApiError) || e.status === 0) throw e;
          summary.push({ collection: name, count: 0, error: e.message });
        }
      }
      writeFileMkdir(join(folder, 'manifesto.json'), json({ exportedAt: new Date().toISOString(), server: ctx.connection.url, collections: summary }));
      const lines = summary.map((s) => `  ${s.collection.padEnd(20)} ${s.error ? `ERRO: ${s.error}` : `${s.count} registros`}`);
      return void ctx.print(`Exportado para ${folder}\n${lines.join('\n')}\n`, { folder, collections: summary });
    }

    const collection = need(ctx, 0, 'a coleção (ou --all)', 'gplus export <coleção> [--out arquivo]');
    const { items, total } = await client.listAll(collection);
    const content = serialize(strip(items), format);
    const out = ctx.str('out');
    if (!out) return void ctx.io.out(content);
    writeFileMkdir(resolve(out), content);
    ctx.io.err(`${items.length} de ${total} registros salvos em ${resolve(out)}\n`);
    if (ctx.asJson) ctx.io.out(json({ file: resolve(out), count: items.length, total }));
  },
};

function parseImportFile(file: string): Record<string, unknown>[] {
  let text: string;
  try {
    text = readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
  } catch {
    throw new UsageError(`Não consegui ler o arquivo "${file}".`);
  }
  const asNdjson = /\.(ndjson|jsonl)$/i.test(file) || (!text.trimStart().startsWith('[') && !text.trimStart().startsWith('{'));
  const rows: unknown[] = asNdjson
    ? text.split(/\r?\n/).filter((l) => l.trim()).map((l, i) => parseJson(l, `${file} linha ${i + 1}`))
    : (() => {
        const data = parseJson(text, file);
        if (Array.isArray(data)) return data;
        const items = (data as { items?: unknown }).items;
        return Array.isArray(items) ? items : [data];
      })();
  rows.forEach((r, i) => {
    if (!r || typeof r !== 'object' || Array.isArray(r)) throw new UsageError(`Registro ${i + 1} de ${file} não é um objeto JSON.`);
  });
  return rows as Record<string, unknown>[];
}

export const importCmd: Command = {
  name: 'import',
  summary: 'Envia registros de um arquivo (json ou ndjson) para uma coleção',
  usage: ['gplus import <coleção> <arquivo> [--upsert] [--keep-meta] [--dry-run] [--stop-on-error]'],
  options: { upsert: { type: 'boolean' }, 'keep-meta': { type: 'boolean' }, 'dry-run': { type: 'boolean' }, 'stop-on-error': { type: 'boolean' } },
  async run(ctx) {
    const collection = need(ctx, 0, 'a coleção', 'gplus import <coleção> <arquivo>');
    const file = need(ctx, 1, 'o arquivo', 'gplus import <coleção> <arquivo>');
    const rows = parseImportFile(file);
    if (ctx.flag('dry-run')) return void ctx.print(`Teste: ${rows.length} registros lidos de ${file}. Nada foi enviado.\n`, { dryRun: true, count: rows.length });

    const client = ctx.client();
    const result = { created: 0, skipped: 0, written: 0, errors: [] as { index: number; id?: string; code: string; message: string }[] };

    /* --upsert: o que tem id vai em lotes pela rota /sync (rápido); o que não tem id é criado um a um */
    if (ctx.flag('upsert')) {
      const prepared = rows.map((raw, i) => {
        const { _meta, ...rest } = raw;
        return { index: i + 1, record: ctx.flag('keep-meta') && _meta ? raw : rest };
      });
      const withId = prepared.filter((p) => typeof p.record.id === 'string');
      for (let at = 0; at < withId.length; at += 200) {
        const chunk = withId.slice(at, at + 200);
        const { results } = await client.sync(chunk.map((p) => ({ op: 'upsert' as const, collection, id: p.record.id as string, data: Object.fromEntries(Object.entries(p.record).filter(([k]) => k !== 'id')) })));
        results.forEach((r, i) => {
          if (r.ok) result.written++;
          else result.errors.push({ index: chunk[i].index, id: chunk[i].record.id as string, code: r.code ?? 'erro', message: r.message ?? `Falhou (${r.status})` });
        });
        if (ctx.flag('stop-on-error') && result.errors.length) break;
      }
      for (const p of prepared.filter((x) => typeof x.record.id !== 'string')) {
        if (ctx.flag('stop-on-error') && result.errors.length) break;
        try {
          await client.create(collection, p.record);
          result.created++;
        } catch (e) {
          if (!(e instanceof GplusApiError) || e.status === 0) throw e;
          result.errors.push({ index: p.index, code: e.code, message: e.message });
        }
      }
      return finish();
    }

    /* sem --upsert: só cria; quem já existe é ignorado e contado */
    for (const [index, raw] of rows.entries()) {
      const { _meta, ...rest } = raw;
      const record = ctx.flag('keep-meta') && _meta ? raw : rest;
      const id = typeof record.id === 'string' ? record.id : undefined;
      try {
        await client.create(collection, record);
        result.created++;
      } catch (e) {
        if (!(e instanceof GplusApiError) || e.status === 0) throw e;
        if (e.code === 'ja_existe') {
          result.skipped++;
          continue;
        }
        result.errors.push({ index: index + 1, id, code: e.code, message: e.message });
        if (ctx.flag('stop-on-error')) break;
      }
    }
    return finish();

    function finish(): number | void {
      const lines = [
        `Importação em ${collection}: ${result.created} criados, ${result.written ? `${result.written} gravados (criados ou atualizados), ` : ''}${result.skipped} já existiam (ignorados), ${result.errors.length} com erro.`,
      ];
      for (const err of result.errors.slice(0, 10)) lines.push(`  #${err.index}${err.id ? ` (${err.id})` : ''}: ${err.message}`);
      if (result.errors.length > 10) lines.push(`  ... e mais ${result.errors.length - 10} erros (use --json para ver todos)`);
      ctx.print(`${lines.join('\n')}\n`, result);
      if (result.errors.length) return 1;
    }
  },
};
