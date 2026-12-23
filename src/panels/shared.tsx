import { Button } from '@/components/ui/button';
import GSelect from '../components/GSelect';
import { LoadMoreButton, useLoadMore } from '../pages/LoadMore';
import type { Engine, Opportunity } from './engine';
import { Kpi, PageHeading, Panel, StatusChip, Table } from './ui';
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

export function Crm({ engine, role }: { engine: Engine; role: 'admin' | 'profissional' }) {
  const admin = role === 'admin';
  const projects = engine.state.opportunities.map((item) => ({ id: item.id, name: item.client, title: item.title, status: item.status, kind: 'Projeto' }));
  const rows = admin
    ? [...projects, ...engine.state.leads.map((lead) => ({ id: lead.id, name: lead.name, title: lead.detail, status: LEAD_STATUS[lead.stage] || lead.stage, kind: 'Loja' }))]
    : projects;
  const mode = engine.state.pgCrmMode?.[role] || 'kanban';
  const count = (status: string) => String(rows.filter((row) => row.status === status).length);
  const list = useLoadMore(rows);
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
      <div className="grid md:grid-cols-3 gap-4 mb-5">
        <Kpi engine={engine} label="Oportunidades" value={String(rows.length)} delta="Registros demonstrativos" icon="inbox" />
        <Kpi engine={engine} label="Em conversa" value={count('Em conversa')} delta="Em acompanhamento" icon="message-circle" />
        <Kpi engine={engine} label="Com proposta" value={count('Proposta enviada')} delta="Propostas enviadas no funil" icon="file-text" />
      </div>
      <div className="pg-crm-toolbar">
        <div className="segmented">
          <Button variant="bare" type="button" className={mode === 'kanban' ? 'selected' : ''} onClick={() => setMode('kanban')}>Kanban</Button>
          <Button variant="bare" type="button" className={mode === 'list' ? 'selected' : ''} onClick={() => setMode('list')}>Lista</Button>
        </div>
      </div>
      {mode === 'kanban' ? (
        <div className="pg-kanban">
          {CRM_STAGES.map((stage) => (
            <section className="pg-kanban-col" key={stage}>
              <div className="pg-kanban-head"><strong>{stage}</strong><span>{count(stage)}</span></div>
              {rows.filter((row) => row.status === stage).map((row) => (
                <article className="panel pg-kanban-card" key={row.id}>
                  <span className="eyebrow">{row.kind} · {row.id}</span><h3>{row.title}</h3><p>{row.name}</p>
                  {admin ? <StatusChip status={row.status} /> : (
                    <>
                      <span className="field-label">Etapa</span>
                      <GSelect ariaLabel={`Etapa de ${row.title}`} value={row.status} options={CRM_STAGES.map((item) => ({ value: item, label: item }))} onChange={(next) => { moveOpportunity(engine, row.id, next); engine.commit(); }} />
                    </>
                  )}
                </article>
              ))}
              {!rows.some((row) => row.status === stage) && <div className="pg-empty-column">Sem registros</div>}
            </section>
          ))}
        </div>
      ) : (
        <Panel title="Oportunidades" sub="Lista consolidada">
          <Table headers={['Identificador', 'Contato', 'Descrição', 'Tipo', 'Status']} rows={list.shown.map((row) => [row.id, row.name, row.title, row.kind, <StatusChip status={row.status} />])} />
          {list.hasMore && <LoadMoreButton onClick={list.more} />}
        </Panel>
      )}
      <div className="detail-side-note mt-5">Contratos e vendas são negociados diretamente entre as partes. Estados e relatórios são demonstrativos.</div>
    </>
  );
}
