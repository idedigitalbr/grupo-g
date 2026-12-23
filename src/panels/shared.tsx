import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { LoadMoreButton, useLoadMore } from '../pages/LoadMore';
import type { Engine, Opportunity } from './engine';
import { parseMoney, sortRows, type CrmSort } from './CrmFilters';
import { CrmBar, CrmHead } from './CrmLayout';
import CrmCardDialog from './CrmCardDialog';
import { OpportunitiesTab, ProposalsTab } from './ArchitectWork';
import { ARCHITECT_TABS, BASE_TABS, ReportsPanel, useCrmTab } from './CrmTabs';
import { ContactsTab } from './CrmContacts';
import { AfterSalesTab } from './CrmAfterSales';
import { scopeFor } from './crmData';
import { saveAfterSale, saveCardNote } from './crmActions';
import KanbanBoard, { useKanbanBoard } from './Kanban';
import { CRM_STAGES, STAGE_TONES, opportunityBoardId } from './crmStages';
import { Icon, Panel, StatusChip, Table } from './ui';

/* Blocos usados por mais de um painel. */

export function ChartPanel({ title, sub = 'Atividade demonstrativa por período' }: { title: string; sub?: string }) {
  const months = ['JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ', 'JAN'];
  return (
    <Panel title={title} sub={sub}>
      <div className="chart-bars">
        {[42, 68, 53, 86, 62, 76, 94].map((value, index) => (
          <div className="chart-col" key={months[index]}><span className="chart-value">{value}</span><div className={`chart-bar${index === 6 ? ' accent' : ''}`} style={{ height: `${value}%` }} /><small>{months[index]}</small></div>
        ))}
      </div>
    </Panel>
  );
}

export function Progress({ value, max, color = 'plum' }: { value: number; max: number; color?: string }) {
  const percent = Math.max(0, Math.min(100, Math.round((value / (max || 1)) * 100)));
  return <div className="progress-track"><span className={`progress-fill progress-${color}`} style={{ width: `${percent}%` }} /></div>;
}

const LEAD_STATUS: Record<string, string> = { 'Novo contato': 'Nova', 'Em atendimento': 'Em conversa', 'Em negociação': 'Proposta enviada', 'Concluído': 'Concluída' };

/** Muda a etapa de uma oportunidade e reflete no projeto do cliente. */
export function moveOpportunity(engine: Engine, id: string, status: string) {
  const opportunity: Opportunity | undefined = engine.state.opportunities.find((item) => item.id === id);
  if (!opportunity) return;
  opportunity.status = status;
  const project = engine.state.projects.find((item) => item.id === opportunity.projectId);
  if (project) project.status = status === 'Concluída' ? 'Concluído' : status === 'Em conversa' ? 'Em andamento' : status === 'Proposta enviada' ? 'Proposta recebida' : project.status;
  engine.addAudit(`Atualizou oportunidade ${opportunity.id}`, 'CRM');
}

const NEXT_ACTION: Record<string, string> = { Nova: 'Responder o briefing', 'Em conversa': 'Enviar a proposta', 'Proposta enviada': 'Acompanhar o retorno', Concluída: 'Pedir avaliação', Recusada: 'Registrar o motivo' };
/** "Hoje, 10:42" vira "Hoje"; "15 dez, 2026" vira "15 dez". */
export const shortDate = (value: string) => (value ? value.split(',')[0].trim() : '');

type CrmRow = { id: string; name: string; title: string; status: string; kind: string; place: string; value: string; when: string; detail: string; notes?: string };

export function Crm({ engine, role }: { engine: Engine; role: 'admin' | 'profissional' }) {
  const admin = role === 'admin';
  const tabs = admin ? BASE_TABS : ARCHITECT_TABS;
  const [tab, setTab] = useCrmTab(tabs);
  const board = useKanbanBoard(opportunityBoardId(role), CRM_STAGES, { tones: STAGE_TONES });
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState('Todos');
  const [stageFilter, setStageFilter] = useState('Todas');
  const [sort, setSort] = useState<CrmSort>('recentes');
  const [onlyPriced, setOnlyPriced] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const projects: CrmRow[] = engine.state.opportunities.map((item) => ({ id: item.id, name: item.client, title: item.title, status: item.status, kind: 'Projeto', place: item.location, value: item.budget, when: item.date, detail: item.detail, notes: item.notes }));
  const all: CrmRow[] = admin
    ? [...projects, ...engine.state.leads.map((lead) => ({ id: lead.id, name: lead.name, title: lead.detail, status: LEAD_STATUS[lead.stage] || lead.stage, kind: 'Loja', place: engine.storeName(lead.store), value: lead.value, when: lead.date ?? '', detail: lead.detail, notes: lead.notes }))]
    : projects;
  const needle = query.trim().toLowerCase();
  const stageActive = stageFilter !== 'Todas';
  const filtersActive = stageActive || sort !== 'recentes' || onlyPriced || kind !== 'Todos' || needle !== '';
  const rows = sortRows(all.filter((row) => (kind === 'Todos' || row.kind === kind) && (!stageActive || row.status === stageFilter) && (!onlyPriced || parseMoney(row.value) > 0) && (!needle || `${row.id} ${row.name} ${row.title} ${row.place}`.toLowerCase().includes(needle))), sort);
  const clearFilters = () => { setQuery(''); setKind('Todos'); setStageFilter('Todas'); setSort('recentes'); setOnlyPriced(false); };
  const mode = engine.state.pgCrmMode?.[role] || 'kanban';
  const count = (status: string) => String(all.filter((row) => row.status === status).length);
  const won = all.filter((row) => row.status === 'Concluída').length;
  const lost = all.filter((row) => row.status === 'Recusada').length;
  const rate = won + lost ? `${Math.round((won / (won + lost)) * 100)}%` : '—';
  const list = useLoadMore(rows, `${needle}|${kind}|${stageFilter}|${sort}|${onlyPriced}`);
  /** Troca a etapa de um card (do arquiteto ou, no admin, também de lead de loja). Devolve o motivo se não puder. */
  const moveRow = (row: { id: string; kind: string }, stage: string): string | void => {
    if (row.kind === 'Loja') {
      const lead = engine.state.leads.find((item) => item.id === row.id);
      const leadStage = Object.entries(LEAD_STATUS).find(([, value]) => value === stage)?.[0] ?? (stage === 'Proposta enviada' ? stage : '');
      if (!lead || !leadStage) return 'Leads de loja não têm a etapa "' + stage + '".';
      lead.stage = leadStage;
      engine.addAudit(`Moveu lead ${lead.id} para ${leadStage}`, 'CRM');
    } else moveOpportunity(engine, row.id, stage);
    engine.commit();
    engine.toast('Etapa atualizada para ' + stage + '.');
  };
  const setMode = (next: string) => {
    engine.state.pgCrmMode = { ...engine.state.pgCrmMode, [role]: next };
    engine.commit();
  };
  const stageOptions = [{ value: 'Todas', label: 'Todas as etapas' }, ...board.stages.map((item) => ({ value: item, label: board.label(item) }))];
  const openRow = all.find((row) => row.id === openId) ?? null;
  const askReview = (row: { id: string; name: string; title: string }) => saveAfterSale(engine, scopeFor(role, ''), row, engine.state.afterSales?.find((item) => item.refId === row.id), { status: 'Avaliação pedida' }, `Pedido de avaliação enviado a ${row.name}.`);
  return (
    <>
      <CrmHead
        engine={engine}
        title={admin ? 'Funil global' : 'CRM'}
        kpis={[
          { label: 'Oportunidades', value: String(all.length), icon: 'inbox' },
          { label: 'Em conversa', value: count('Em conversa'), icon: 'message-circle' },
          { label: 'Com proposta', value: count('Proposta enviada'), icon: 'file-text' },
          { label: 'Taxa de conclusão', value: rate, icon: 'trending-up' },
        ]}
        action={admin ? <Button type="button" variant="outline" data-action="export-leads">Exportar leads</Button> : <Button type="button" data-action="new-proposal">Nova proposta <Icon engine={engine} name="plus" /></Button>}
      />
      <CrmBar
        engine={engine}
        tab={tab}
        onTab={setTab}
        allowed={tabs}
        controls={{
          placeholder: 'Número, cliente ou projeto', query, onQuery: setQuery, stages: stageOptions, stage: stageFilter, onStage: setStageFilter, sort, onSort: setSort, onlyPriced, onOnlyPriced: setOnlyPriced,
          origin: admin ? { value: kind, onChange: setKind, options: ['Todos', 'Projeto', 'Loja'] } : undefined, view: { value: mode, onChange: setMode }, onClear: clearFilters, active: filtersActive,
        }}
      />
      {tab === 'oportunidades' && <OpportunitiesTab engine={engine} />}
      {tab === 'propostas' && <ProposalsTab engine={engine} />}
      {tab === 'contatos' && <ContactsTab engine={engine} scope={scopeFor(role, '')} deals={all.map((row) => ({ id: row.id, name: row.name, title: row.title, status: board.label(row.status), value: row.value }))} />}
      {tab === 'posvenda' && <AfterSalesTab engine={engine} scope={scopeFor(role, '')} done={all.filter((row) => row.status === 'Concluída')} />}
      {tab === 'relatorios' && <ReportsPanel engine={engine} rows={all} stages={board.stages} tones={Object.fromEntries(board.stages.map((stage) => [stage, board.tone(stage)]))} label={board.label} won="Concluída" lost="Recusada" />}
      {tab === 'funil' && (mode === 'kanban' ? (
        <KanbanBoard
          label="Funil de oportunidades"
          board={board}
          onOpen={(row) => setOpenId(row.id)}
          items={rows}
          stageOf={(row) => row.status}
          describe={(row) => ({ name: row.name, subtitle: row.title, value: row.value || 'A definir', date: shortDate(row.when), label: row.title })}
          onMove={(row, stage) => moveRow(row, stage)}
          onRefuse={(reason) => engine.toast(reason, 'error')}
          addAction={admin ? undefined : 'new-opportunity'}
          insertBetween={sort === 'recentes'}
        />
      ) : (
        <Panel title="Oportunidades" sub="Lista consolidada">
          <Table headers={['Identificador', 'Contato', 'Descrição', 'Tipo', 'Status']} rows={list.shown.map((row) => [row.id, row.name, row.title, row.kind, <StatusChip status={row.status} />])} />
          {list.hasMore && <LoadMoreButton onClick={list.more} />}
        </Panel>
      ))}
      <CrmCardDialog engine={engine} card={openRow} stages={board.stages} stageLabel={board.label} nextAction={NEXT_ACTION[openRow?.status ?? ''] ?? 'Atualizar etapa'} onMove={moveRow} onAskReview={askReview} onSaveNote={(card, notes) => saveCardNote(engine, card.id, notes)} onClose={() => setOpenId(null)} />
    </>
  );
}
