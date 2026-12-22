/*
 * Saída legível (tabelas e registros) e saída `--json` para scripts e IAs.
 */
import type { ApiRecord } from './client';

export const json = (value: unknown): string => `${JSON.stringify(value, null, 2)}\n`;

const isScalar = (v: unknown): v is string | number | boolean | null => v === null || ['string', 'number', 'boolean'].includes(typeof v);

export function cell(value: unknown, max = 30): string {
  let text: string;
  if (value === null || value === undefined) text = '';
  else if (isScalar(value)) text = String(value);
  else if (Array.isArray(value)) text = `[${value.length}]`;
  else text = '{…}';
  text = text.replace(/\s+/g, ' ');
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

/** Tabela de texto alinhada. */
export function table(headers: string[], rows: string[][]): string {
  const widths = headers.map((h, i) => Math.max(h.length, ...rows.map((r) => (r[i] ?? '').length)));
  const line = (cols: string[]) => cols.map((c, i) => c.padEnd(widths[i])).join('  ').trimEnd();
  return `${[line(headers), line(widths.map((w) => '-'.repeat(w))), ...rows.map(line)].join('\n')}\n`;
}

const PREFERRED = ['name', 'nome', 'title', 'titulo', 'status', 'role', 'store', 'category', 'email'];

/** Escolhe até `max` colunas escalares: as mais comuns primeiro, depois as que vierem. */
export function pickColumns(items: ApiRecord[], max = 4): string[] {
  const keys: string[] = [];
  for (const item of items.slice(0, 20)) for (const k of Object.keys(item)) if (k !== 'id' && k !== '_meta' && !keys.includes(k)) keys.push(k);
  const scalar = keys.filter((k) => items.some((it) => isScalar(it[k]) && it[k] !== null && it[k] !== ''));
  const preferred = PREFERRED.filter((k) => scalar.includes(k));
  return [...preferred, ...scalar.filter((k) => !preferred.includes(k))].slice(0, max);
}

export function recordsTable(items: ApiRecord[]): string {
  if (!items.length) return '(nenhum registro)\n';
  const cols = pickColumns(items);
  return table(['id', ...cols], items.map((it) => [cell(it.id, 28), ...cols.map((c) => cell(it[c]))]));
}

/** Um registro por extenso: campo: valor. */
export function recordView(record: ApiRecord): string {
  const lines: string[] = [];
  for (const [k, v] of Object.entries(record)) {
    if (k === '_meta') continue;
    lines.push(isScalar(v) ? `${k}: ${v ?? ''}` : `${k}: ${JSON.stringify(v)}`);
  }
  const meta = record._meta;
  if (meta) lines.push(`(dono: ${meta.ownerId ?? '-'} · loja: ${meta.storeSlug ?? '-'} · atualizado: ${meta.updatedAt})`);
  return `${lines.join('\n')}\n`;
}

export function when(iso: string | null | undefined): string {
  if (!iso) return '-';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? String(iso) : d.toISOString().replace('T', ' ').slice(0, 16);
}
