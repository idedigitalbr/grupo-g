import { useState } from 'react';
import GSelect from '../components/GSelect';
import { Button } from '@/components/ui/button';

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

type Props = { stages: readonly string[]; stage: string; onStage: (value: string) => void; sort: CrmSort; onSort: (value: CrmSort) => void; onlyPriced: boolean; onOnlyPriced: (value: boolean) => void; onClear: () => void; active: boolean };

/** "Mais filtros": etapa, ordem e só com valor definido. Abre e fecha como na referência. */
export default function CrmMoreFilters({ stages, stage, onStage, sort, onSort, onlyPriced, onOnlyPriced, onClear, active }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <div className="crm-more">
      <button type="button" className="crm-more-toggle" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        {open ? '▾' : '▸'} Mais filtros{active && <span className="crm-more-dot" aria-label="Há filtros ativos" />}
      </button>
      {open && (
        <div className="crm-more-body">
          <label><span>Etapa</span><GSelect ariaLabel="Filtrar por etapa" value={stage} options={[{ value: 'Todas', label: 'Todas as etapas' }, ...stages.map((item) => ({ value: item, label: item }))]} onChange={onStage} /></label>
          <label><span>Ordenar por</span><GSelect ariaLabel="Ordenar por" value={sort} options={SORTS} onChange={(value) => onSort(value as CrmSort)} /></label>
          <label className="crm-check"><input type="checkbox" checked={onlyPriced} onChange={(event) => onOnlyPriced(event.target.checked)} /> Só com valor definido</label>
          <Button type="button" variant="outline" onClick={onClear} disabled={!active}>Limpar filtros</Button>
        </div>
      )}
    </div>
  );
}
