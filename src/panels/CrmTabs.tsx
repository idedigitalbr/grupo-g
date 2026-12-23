import { useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import type { Engine } from './engine';
import { EmptyState, Icon, Panel, StatusChip, Table } from './ui';

/** Abas do CRM (jeito da referência): Funil, Contatos e Pós-venda. A aba escolhida fica no endereço (?aba=). */
export type CrmTabId = 'funil' | 'contatos' | 'posvenda';
const TABS: { id: CrmTabId; label: string; icon: string }[] = [
  { id: 'funil', label: 'Funil', icon: 'kanban' },
  { id: 'contatos', label: 'Contatos', icon: 'users' },
  { id: 'posvenda', label: 'Pós-venda', icon: 'smile' },
];

export function useCrmTab(): [CrmTabId, (tab: CrmTabId) => void] {
  const [params, setParams] = useSearchParams();
  const raw = params.get('aba');
  const tab = TABS.some((item) => item.id === raw) ? (raw as CrmTabId) : 'funil';
  return [tab, (next) => setParams(next === 'funil' ? {} : { aba: next }, { replace: true })];
}

export function CrmTabs({ engine, tab, onChange }: { engine: Engine; tab: CrmTabId; onChange: (tab: CrmTabId) => void }) {
  return (
    <div className="crm-tabs" role="tablist" aria-label="Áreas do CRM">
      {TABS.map((item) => (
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
