import type { ReactNode } from 'react';
import { Popover } from 'radix-ui';
import { SlidersHorizontal } from 'lucide-react';
import GSelect from '../components/GSelect';
import type { CrmSort } from './CrmFilters';
import { SORTS } from './CrmFilters';
import { CrmTabs, type CrmTabId } from './CrmTabs';
import type { Engine } from './engine';
import { Icon } from './ui';

/** Cabeçalho da página de CRM: título à esquerda, indicadores numa faixa compacta e a ação principal à direita. */
export function CrmHead({ engine, title, kpis, action }: { engine: Engine; title: string; kpis: { label: string; value: string; icon: string }[]; action?: ReactNode }) {
  return (
    <>
      <div className="crm-cq">
      <div className="crm-head">
        <h1>{title}</h1>
        <div className="crm-kpis" role="list" aria-label="Indicadores">
          {kpis.map((kpi) => (
            <div className="crm-kpi" role="listitem" key={kpi.label}>
              <Icon engine={engine} name={kpi.icon} className="w-5 h-5" />
              <div><small>{kpi.label}</small><strong>{kpi.value}</strong></div>
            </div>
          ))}
        </div>
        {action && <div className="crm-head-action">{action}</div>}
      </div>
      </div>
      <h2 className="sr-only">Conteúdo da página</h2>
    </>
  );
}

export type CrmControls = {
  placeholder: string;
  query: string; onQuery: (value: string) => void;
  stages: { value: string; label: string }[]; stage: string; onStage: (value: string) => void;
  sort: CrmSort; onSort: (value: CrmSort) => void;
  onlyPriced: boolean; onOnlyPriced: (value: boolean) => void;
  origin?: { value: string; onChange: (value: string) => void; options: string[] };
  view?: { value: string; onChange: (value: string) => void };
  onClear: () => void; active: boolean;
};

/** Barra com as abas em pílula e, no funil, busca, etapa, ordem e "Mais filtros". */
export function CrmBar({ engine, tab, onTab, controls, allowed }: { engine: Engine; tab: CrmTabId; onTab: (tab: CrmTabId) => void; controls?: CrmControls; allowed?: CrmTabId[] }) {
  return (
    <div className="crm-cq">
    <div className={`crm-bar${(allowed?.length ?? 4) > 4 ? ' is-many' : ''}`}>
      <CrmTabs engine={engine} tab={tab} onChange={onTab} allowed={allowed} />
      {tab === 'funil' && controls && (
        <div className="crm-controls">
          <label className="crm-search"><Icon engine={engine} name="search" /><input value={controls.query} onChange={(event) => controls.onQuery(event.target.value)} placeholder={controls.placeholder} aria-label={controls.placeholder} /></label>
          <GSelect ariaLabel="Etapa" value={controls.stage} options={controls.stages} onChange={controls.onStage} />
          <GSelect ariaLabel="Ordenar por" value={controls.sort} options={SORTS} onChange={(value) => controls.onSort(value as CrmSort)} />
          <Popover.Root>
            <Popover.Trigger asChild>
              <button type="button" className="crm-filter-btn"><SlidersHorizontal size={17} aria-hidden="true" />Mais filtros{controls.active && <i className="crm-filter-dot" aria-label="Há filtros ativos" />}</button>
            </Popover.Trigger>
            <Popover.Portal>
              <Popover.Content className="crm-pop" align="end" sideOffset={8} collisionPadding={12}>
                <div><h3>Valor</h3><label><input type="checkbox" checked={controls.onlyPriced} onChange={(event) => controls.onOnlyPriced(event.target.checked)} /> Só com valor definido</label></div>
                {controls.origin && (
                  <div><h3>Origem</h3><div className="crm-pop-row">{controls.origin.options.map((option) => <label key={option}><input type="radio" name="crm-origin" checked={controls.origin?.value === option} onChange={() => controls.origin?.onChange(option)} />{option}</label>)}</div></div>
                )}
                {controls.view && (
                  <div><h3>Visualização</h3><div className="crm-pop-row">{[['kanban', 'Quadro'], ['list', 'Lista']].map(([value, label]) => <label key={value}><input type="radio" name="crm-view" checked={controls.view?.value === value} onChange={() => controls.view?.onChange(value)} />{label}</label>)}</div></div>
                )}
                <button type="button" className="crm-filter-btn" onClick={controls.onClear} disabled={!controls.active}>Limpar filtros</button>
              </Popover.Content>
            </Popover.Portal>
          </Popover.Root>
        </div>
      )}
    </div>
    </div>
  );
}
