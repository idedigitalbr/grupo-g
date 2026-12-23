/* eslint-disable @typescript-eslint/no-explicit-any -- registros de demonstração, sem esquema fixo */

/*
 * Regras puras da sincronização entre o `demoStore` (navegador) e o banco (API):
 *  - `applySnapshot`: coloca no estado do site o que a API devolveu em GET /api/v1/sync.
 *  - `diffToOps`: compara o estado com o que o banco já tem e devolve só o que mudou (envio em lote).
 * Sem rede e sem React aqui, para ser testado direto.
 */

export type SyncOp = { op: 'upsert' | 'delete'; collection: string; id: string; data?: Record<string, unknown> };
export type SyncResult = { collection: string; id: string; ok: boolean; status: number; code?: string; message?: string };

/** coleção -> (id do registro -> conteúdo canônico em texto) */
export type Baseline = Map<string, Map<string, string>>;

/**
 * Ficam só no navegador por enquanto:
 *  - `_state`: estado pessoal do painel (filtros, abas);
 *  - `stores` e `professionals`: a vitrine pública ainda lê os arquivos de exemplo (fase 9.7).
 */
export const LOCAL_ONLY_COLLECTIONS = new Set(['_state', 'stores', 'professionals']);

/** Vitrine pública: a API alimenta estas cópias só para leitura (as telas leem dbStores e dbProfessionals). */
export const READ_ONLY_MIRRORS: Record<string, string> = { stores: 'dbStores', professionals: 'dbProfessionals' };

/** Texto estável (chaves em ordem) para comparar registros sem depender da ordem que o banco devolve. */
export function canon(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canon).join(',')}]`;
  if (value && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canon(v)}`).join(',')}}`;
  }
  return JSON.stringify(value) ?? 'null';
}

const hasId = (item: unknown): item is Record<string, unknown> & { id: string } =>
  !!item && typeof item === 'object' && typeof (item as any).id === 'string' && (item as any).id.length > 0;

/** Tira o controle da API (`_meta`) do registro: o site não usa e atrapalharia a comparação. */
export function stripMeta<T extends Record<string, unknown>>(item: T): Omit<T, '_meta'> {
  const { _meta, ...rest } = item as any;
  void _meta;
  return rest;
}

const isSyncable = (items: unknown): items is Array<Record<string, unknown> & { id: string }> =>
  Array.isArray(items) && items.every(hasId) && new Set(items.map((item) => item.id)).size === items.length;

/** Registros criados pelas pessoas depois da carga inicial voltam primeiro e do mais novo para o mais antigo, como as telas os mostram ao criar. */
const RECENT_AFTER_MS = 60_000;
export function recentFirst<T extends Record<string, unknown>>(items: T[]): T[] {
  const created = (item: T) => Date.parse(String((item._meta as { createdAt?: string } | undefined)?.createdAt ?? '')) || 0;
  const times = items.map(created).filter(Boolean);
  if (!times.length) return items;
  const first = Math.min(...times);
  const isRecent = (item: T) => created(item) - first > RECENT_AFTER_MS;
  const recent = items.filter(isRecent).sort((a, b) => created(b) - created(a));
  return [...recent, ...items.filter((item) => !isRecent(item))];
}

/**
 * Junta o que a API devolveu ao estado do site. Só substitui coleções que o site já tem como lista
 * de registros com `id`; o resto (textos, números, abas) continua como estava.
 */
export function applySnapshot(base: any, collections: Record<string, unknown>): { data: any; baseline: Baseline } {
  const data = { ...base };
  const baseline: Baseline = new Map();
  for (const [name, raw] of Object.entries(collections)) {
    const mirror = READ_ONLY_MIRRORS[name];
    if (mirror && Array.isArray(raw)) data[mirror] = raw.filter((item): item is Record<string, unknown> => !!item && typeof item === 'object').map((item) => ({ ...stripMeta(item), verified: (item._meta as { verified?: boolean } | undefined)?.verified === true }));
    if (LOCAL_ONLY_COLLECTIONS.has(name)) continue;
    if (!Array.isArray(base?.[name]) || !Array.isArray(raw)) continue;
    const items = recentFirst(raw.filter((item): item is Record<string, unknown> => !!item && typeof item === 'object')).map(stripMeta);
    if (!isSyncable(items)) continue;
    data[name] = items;
    baseline.set(name, new Map(items.map((item) => [item.id, canon(item)])));
  }
  return { data, baseline };
}

/** O que mudou desde a última sincronização. Atualiza `baseline` para o estado atual (já está na fila de envio). */
export function diffToOps(data: any, baseline: Baseline): SyncOp[] {
  const ops: SyncOp[] = [];
  for (const [collection, known] of baseline) {
    const current = data?.[collection];
    if (!isSyncable(current)) continue; // coleção virou algo que não dá para sincronizar: não apaga nada por engano
    const seen = new Set<string>();
    for (const item of current) {
      seen.add(item.id);
      const text = canon(item);
      if (known.get(item.id) !== text) {
        ops.push({ op: 'upsert', collection, id: item.id, data: JSON.parse(JSON.stringify(item)) });
        known.set(item.id, text);
      }
    }
    for (const id of [...known.keys()]) {
      if (seen.has(id)) continue;
      ops.push({ op: 'delete', collection, id });
      known.delete(id);
    }
  }
  return ops;
}

export const opKey = (op: Pick<SyncOp, 'collection' | 'id'>) => `${op.collection}/${op.id}`;

export function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}
