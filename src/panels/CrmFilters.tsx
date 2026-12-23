/** Primeiro número de um valor em texto: "R$ 35 mil – R$ 50 mil" vira 35000; "R$ 42.000" vira 42000; "A definir" vira 0. */
export function parseMoney(value: string): number {
  const match = value.match(/(\d[\d.]*)(?:,(\d+))?\s*(mil)?/i);
  if (!match) return 0;
  const base = Number(match[1].replace(/\./g, '') + (match[2] ? `.${match[2]}` : ''));
  return match[3] ? base * 1000 : base;
}

export type CrmSort = 'recentes' | 'valor' | 'nome';
export const SORTS: { value: CrmSort; label: string }[] = [{ value: 'recentes', label: 'Mais recentes' }, { value: 'valor', label: 'Maior valor' }, { value: 'nome', label: 'Nome (A–Z)' }];

export function sortRows<T extends { name: string; value: string }>(rows: T[], sort: CrmSort): T[] {
  if (sort === 'valor') return [...rows].sort((a, b) => parseMoney(b.value) - parseMoney(a.value));
  if (sort === 'nome') return [...rows].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  return rows;
}
