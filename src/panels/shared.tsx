import { useState } from 'react';
import { Button } from '@/components/ui/button';
import GSelect from '../components/GSelect';
import { LoadMoreButton, useLoadMore } from '../pages/LoadMore';
import type { Engine, Opportunity } from './engine';
import CrmMoreFilters, { parseMoney, sortRows, type CrmSort } from './CrmFilters';
import CrmCardDialog from './CrmCardDialog';
import { AfterSalesPanel, ContactsPanel, CrmTabs, ReportsPanel, useCrmTab } from './CrmTabs';
import KanbanBoard, { type KanbanTone } from './Kanban';
import { Icon, Kpi, PageHeading, Panel, StatusChip, Table } from './ui';
import { appHref } from '@/lib/routes';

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

const CRM_STAGES = ['Nova', 'Em conversa', 'Proposta enviada', 'Concluída', 'Recusada'];
const LEAD_STATUS: Record<string, string> = { 'Novo contato': 'Nova', 'Em atendimento': 'Em conversa', 'Concluído': 'Concluída' };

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
const STAGE_TONES: Record<string, KanbanTone> = { Nova: 'blue', 'Em conversa': 'amber', 'Proposta enviada': 'gold', Concluída: 'green', Recusada: 'red' };

type CrmRow = { id: string; name: string; title: string; status: string; kind: string; place: string; value: string; when: string; detail: string };

export function Crm({ engine, role }: { engine: Engine; role: 'admin' | 'profissional' }) {
  const admin = role === 'admin';
  const [tab, setTab] = useCrmTab();
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState('Todos');
  const [stageFilter, setStageFilter] = useState('Todas');
  const [sort, setSort] = useState<CrmSort>('recentes');
  const [onlyPriced, setOnlyPriced] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const projects: CrmRow[] = engine.state.opportunities.map((item) => ({ id: item.id, name: item.client, title: item.title, status: item.status, kind: 'Projeto', place: item.location, value: item.budget, when: item.date, detail: item.detail }));
  const all: CrmRow[] = admin
    ? [...projects, ...engine.state.leads.map((lead) => ({ id: lead.id, name: lead.name, title: lead.detail, status: LEAD_STATUS[lead.stage] || lead.stage, kind: 'Loja', place: engine.storeName(lead.store), value: lead.value, when: '', detail: lead.detail }))]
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
  return (
    <>
      <PageHeading
        title={admin ? 'Funil global de oportunidades' : 'CRM de projetos'}
        subtitle={admin ? 'Indicadores operacionais e estados comerciais agregados; dados de exemplo.' : 'Acompanhe contatos, briefings e propostas em um funil de trabalho.'}
        action={admin ? <Button type="button" variant="outline" data-action="export-leads">Exportar leads</Button> : <Button asChild><a href={appHref('/painel/profissional/propostas')}>Nova proposta</a></Button>}
      />
      <div className="grid md:grid-cols-4 gap-4 mb-5">
        <Kpi engine={engine} label="Oportunidades" value={String(all.length)} delta="Registros demonstrativos" icon="inbox" />
        <Kpi engine={engine} label="Em conversa" value={count('Em conversa')} delta="Em acompanhamento" icon="message-circle" />
        <Kpi engine={engine} label="Com proposta" value={count('Proposta enviada')} delta="Propostas enviadas no funil" icon="file-text" />
        <Kpi engine={engine} label="Taxa de conclusão" value={rate} delta="Concluídas ÷ (concluídas + recusadas)" icon="trending-up" tone="green" />
      </div>
      <CrmTabs engine={engine} tab={tab} onChange={setTab} />
      {tab === 'contatos' && <ContactsPanel engine={engine} rows={all} />}
      {tab === 'posvenda' && <AfterSalesPanel engine={engine} rows={all.filter((row) => row.status === 'Concluída')} onAsk={(row) => { engine.addAudit(`Pediu avaliação de ${row.id}`, 'CRM'); engine.toast(`Pedido de avaliação enviado a ${row.name}.`); }} />}
      {tab === 'relatorios' && <ReportsPanel engine={engine} rows={all} stages={CRM_STAGES} tones={STAGE_TONES} lost="Recusada" />}
      {tab === 'funil' && <>
      <div className="crm-filters">
        <label><span>Buscar oportunidade</span><span className="crm-search"><Icon engine={engine} name="search" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Número, cliente ou projeto" aria-label="Buscar oportunidade" /></span></label>
        {admin && <label><span>Origem</span><GSelect ariaLabel="Origem" value={kind} options={['Todos', 'Projeto', 'Loja'].map((item) => ({ value: item, label: item === 'Todos' ? 'Todas' : item }))} onChange={setKind} /></label>}
      </div>
      <CrmMoreFilters stages={CRM_STAGES} stage={stageFilter} onStage={setStageFilter} sort={sort} onSort={setSort} onlyPriced={onlyPriced} onOnlyPriced={setOnlyPriced} onClear={clearFilters} active={filtersActive} />
      <div className="crm-frame">
        <div className="crm-frame-head">
          <h2>Oportunidades por etapa<small>{rows.length} {rows.length === 1 ? 'registro' : 'registros'} · arraste os cards entre as etapas</small></h2>
          <div className="segmented">
            <Button variant="bare" type="button" className={mode === 'kanban' ? 'selected' : ''} onClick={() => setMode('kanban')}>Quadro</Button>
            <Button variant="bare" type="button" className={mode === 'list' ? 'selected' : ''} onClick={() => setMode('list')}>Lista</Button>
          </div>
        </div>
      {mode === 'kanban' ? (
        <KanbanBoard
          label="Funil de oportunidades"
          stages={CRM_STAGES}
          tones={STAGE_TONES}
          onOpen={(row) => setOpenId(row.id)}
          items={rows}
          stageOf={(row) => row.status}
          onMove={(row, stage) => moveRow(row, stage)}
          onRefuse={(reason) => engine.toast(reason, 'error')}
          renderCard={(row) => (
            <>
              <span className="eyebrow">{row.kind} · {row.id}</span><h3>{row.title}</h3><p>{row.name}</p>
              <div className="kb-meta">
                {row.place && <span><Icon engine={engine} name="map-pin" /><span>{row.place}</span></span>}
                {row.value && <span className="kb-price">{row.value}</span>}
                {row.when && <span><Icon engine={engine} name="clock" /><span>{row.when}</span></span>}
              </div>
              <span className="kb-next">Próxima ação: <b>{NEXT_ACTION[row.status] ?? 'Atualizar etapa'}</b></span>
              <div className="kb-card-foot" onPointerDown={(event) => event.stopPropagation()} onKeyDown={(event) => event.stopPropagation()}>
                <GSelect ariaLabel={`Etapa de ${row.title}`} value={row.status} options={CRM_STAGES.map((item) => ({ value: item, label: item }))} onChange={(next) => { const refusal = moveRow(row, next); if (refusal) engine.toast(refusal, 'error'); }} />
              </div>
            </>
          )}
        />
      ) : (
        <Panel title="Oportunidades" sub="Lista consolidada">
          <Table headers={['Identificador', 'Contato', 'Descrição', 'Tipo', 'Status']} rows={list.shown.map((row) => [row.id, row.name, row.title, row.kind, <StatusChip status={row.status} />])} />
          {list.hasMore && <LoadMoreButton onClick={list.more} />}
        </Panel>
      )}
      </div>
      </>}
      <CrmCardDialog engine={engine} card={all.find((row) => row.id === openId) ?? null} stages={CRM_STAGES} nextAction={NEXT_ACTION[all.find((row) => row.id === openId)?.status ?? ''] ?? 'Atualizar etapa'} onMove={moveRow} onAskReview={(row) => { engine.addAudit(`Pediu avaliação de ${row.id}`, 'CRM'); engine.toast(`Pedido de avaliação enviado a ${row.name}.`); }} onClose={() => setOpenId(null)} />
      <div className="detail-side-note mt-5">Contratos e vendas são negociados diretamente entre as partes. Estados e relatórios são demonstrativos.</div>
    </>
  );
}
