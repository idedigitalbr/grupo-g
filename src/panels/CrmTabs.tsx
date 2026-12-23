import { useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import type { Engine } from './engine';
import { parseMoney } from './CrmFilters';
import type { KanbanTone } from './Kanban';
import { EmptyState, Icon, Panel, StatusChip, Table } from './ui';

/** Abas do CRM (jeito da referência): Funil, Contatos e Pós-venda. A aba escolhida fica no endereço (?aba=). */
export type CrmTabId = 'funil' | 'oportunidades' | 'propostas' | 'contatos' | 'posvenda' | 'relatorios';
const TABS: { id: CrmTabId; label: string; icon: string }[] = [
  { id: 'funil', label: 'Funil', icon: 'kanban' },
  { id: 'oportunidades', label: 'Oportunidades', icon: 'inbox' },
  { id: 'propostas', label: 'Propostas', icon: 'file-text' },
  { id: 'contatos', label: 'Contatos', icon: 'users' },
  { id: 'posvenda', label: 'Pós-venda', icon: 'smile' },
  { id: 'relatorios', label: 'Relatórios', icon: 'chart-no-axes-combined' },
];

/** Abas de cada página de CRM. Só o arquiteto tem Oportunidades e Propostas. */
export const BASE_TABS: CrmTabId[] = ['funil', 'contatos', 'posvenda', 'relatorios'];
export const ARCHITECT_TABS: CrmTabId[] = ['funil', 'oportunidades', 'propostas', 'contatos', 'posvenda', 'relatorios'];

export function useCrmTab(allowed: CrmTabId[] = BASE_TABS): [CrmTabId, (tab: CrmTabId) => void] {
  const [params, setParams] = useSearchParams();
  const raw = params.get('aba');
  const tab = allowed.some((id) => id === raw) ? (raw as CrmTabId) : 'funil';
  return [tab, (next) => setParams(next === 'funil' ? {} : { aba: next }, { replace: true })];
}

export function CrmTabs({ engine, tab, onChange, allowed = BASE_TABS }: { engine: Engine; tab: CrmTabId; onChange: (tab: CrmTabId) => void; allowed?: CrmTabId[] }) {
  return (
    <div className="crm-tabs" role="tablist" aria-label="Áreas do CRM">
      {TABS.filter((item) => allowed.includes(item.id)).map((item) => (
        <button key={item.id} type="button" role="tab" aria-selected={tab === item.id} className={tab === item.id ? 'is-active' : ''} onClick={() => onChange(item.id)}>
          <Icon engine={engine} name={item.icon} />{item.label}
        </button>
      ))}
    </div>
  );
}

export type CrmContactRow = { id: string; name: string; title: string; status: string; value: string };

/** Uma linha por pessoa, com quantas oportunidades ela tem e em que etapa está a mais recente. */
export function ContactsPanel({ engine, rows }: { engine: Engine; rows: CrmContactRow[] }) {
  const byName = new Map<string, CrmContactRow[]>();
  rows.forEach((row) => byName.set(row.name, [...(byName.get(row.name) ?? []), row]));
  if (!byName.size) return <EmptyState engine={engine} title="Nenhum contato por aqui" copy="Quando chegar uma oportunidade, o contato aparece nesta lista." />;
  return (
    <Panel title="Contatos" sub="Quem já falou com você, com o resumo de cada pessoa">
      <Table paged headers={['Contato', 'Oportunidades', 'Mais recente', 'Etapa']} rows={[...byName.entries()].map(([name, items]) => [<strong>{name}</strong>, String(items.length), <>{items[0].title}<small className="table-sub">{items[0].id}</small></>, <StatusChip status={items[0].status} />])} />
    </Panel>
  );
}

/** Concluídas que ainda pedem um cuidado: agradecer e pedir avaliação. */
export function AfterSalesPanel({ engine, rows, onAsk }: { engine: Engine; rows: CrmContactRow[]; onAsk: (row: CrmContactRow) => void }) {
  if (!rows.length) return <EmptyState engine={engine} title="Nenhum atendimento concluído ainda" copy="Quando um projeto for concluído, ele aparece aqui para você agradecer e pedir uma avaliação." />;
  return (
    <Panel title="Pós-venda" sub="Atendimentos concluídos: agradeça e peça uma avaliação">
      <Table paged headers={['Identificador', 'Contato', 'Descrição', 'Ação']} rows={rows.map((row) => [row.id, <strong>{row.name}</strong>, row.title, <Button type="button" variant="outline" onClick={() => onAsk(row)}>Pedir avaliação</Button>])} />
    </Panel>
  );
}

const brl = (value: number) => value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });

/**
 * Relatórios do funil: quantos estão em cada etapa e quantos chegaram até ela ou além.
 * `lost` é a etapa de perda (fora da conta de avanço); `showValue` soma os valores quando eles são exatos (leads da loja).
 */
export function ReportsPanel({ engine, rows, stages, tones, lost, showValue, label = (stage) => stage, won: wonStage }: { engine: Engine; rows: CrmContactRow[]; stages: readonly string[]; tones: Record<string, KanbanTone>; lost?: string; showValue?: boolean; label?: (stage: string) => string; won?: string }) {
  if (!rows.length) return <EmptyState engine={engine} title="Ainda não há dados para o relatório" copy="Assim que as oportunidades entrarem no funil, os números aparecem aqui." />;
  const flow = stages.filter((stage) => stage !== lost);
  const total = rows.length;
  const max = Math.max(1, ...stages.map((stage) => rows.filter((row) => row.status === stage).length));
  const reached = (index: number) => rows.filter((row) => flow.indexOf(row.status) >= index).length;
  const last = wonStage ?? flow[flow.length - 1];
  const won = rows.filter((row) => row.status === last).length;
  const lostCount = lost ? rows.filter((row) => row.status === lost).length : 0;
  return (
    <div className="crm-reports">
      <Panel title="Oportunidades por etapa" sub="Quantidade em cada etapa agora">
        <div className="crm-bars">
          {stages.map((stage) => {
            const items = rows.filter((row) => row.status === stage);
            return (
              <div className={`crm-bar-row tone-${tones[stage] ?? 'blue'}`} key={stage}>
                <span className="crm-bar-label">{label(stage)}</span>
                <span className="crm-bar-track"><span className="crm-bar-fill" style={{ width: `${(items.length / max) * 100}%` }} /></span>
                <strong>{items.length}</strong>
                {showValue && <small>{brl(items.reduce((sum, row) => sum + parseMoney(row.value), 0))}</small>}
              </div>
            );
          })}
        </div>
      </Panel>
      <Panel title="Avanço no funil" sub="Quantos chegaram a cada etapa ou além">
        <div className="crm-steps">
          {flow.map((stage, index) => (
            <div key={stage}><span>{label(stage)}</span><strong>{Math.round((reached(index) / total) * 100)}%</strong><small>{reached(index)} de {total}</small></div>
          ))}
        </div>
        <p className="crm-note">{lost ? `${won} concluída(s) e ${lostCount} recusada(s). ` : `${won} concluído(s). `}Taxa de conclusão sobre tudo que entrou: {Math.round((won / total) * 100)}%.</p>
      </Panel>
    </div>
  );
}
