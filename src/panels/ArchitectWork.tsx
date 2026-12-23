import { Button } from '@/components/ui/button';
import { LoadMoreButton, useLoadMore } from '../pages/LoadMore';
import type { Engine } from './engine';
import { Icon, Kpi, StatusChip, Table } from './ui';
import { appHref } from '@/lib/routes';

/* Abas "Oportunidades" e "Propostas" da página CRM do arquiteto (antes eram telas soltas do menu). */

export function OpportunitiesTab({ engine }: { engine: Engine }) {
  const pager = useLoadMore(engine.state.opportunities);
  return (
    <>
      <p className="crm-tab-intro">Pedidos recebidos de clientes que buscam profissionais para seus projetos. Aceite para levar o pedido ao funil.</p>
      <div className="space-y-4">
        {pager.shown.map((item) => (
          <article className="panel opportunity-card card-glow" key={item.id}>
            <div className="opportunity-symbol"><Icon engine={engine} name="briefcase-business" /></div>
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap gap-2 items-center"><span className="eyebrow">{item.id}</span><StatusChip status={item.status} /></div>
              <h3>{item.title}</h3><p>{item.detail}</p>
              <div className="opportunity-meta"><span><Icon engine={engine} name="user-round" /> {item.client}</span><span><Icon engine={engine} name="map-pin" /> {item.location}</span><span><Icon engine={engine} name="wallet" /> {item.budget}</span></div>
            </div>
            <div className="opportunity-actions">
              {item.status === 'Nova' ? (
                <>
                  <Button type="button" data-action="accept-opportunity" data-id={item.id}>Aceitar</Button>
                  <Button type="button" variant="outline" data-action="decline-opportunity" data-id={item.id}>Recusar</Button>
                </>
              ) : <Button asChild variant="outline"><a href={appHref('/painel/profissional/crm?aba=propostas')}>Acompanhar <Icon engine={engine} name="arrow-up-right" /></a></Button>}
            </div>
          </article>
        ))}
      </div>
      {pager.hasMore && <LoadMoreButton onClick={pager.more} />}
    </>
  );
}

export function ProposalsTab({ engine }: { engine: Engine }) {
  const list = engine.state.proposals ?? [];
  const total = (statuses: string[]) => String(list.filter((item) => statuses.includes(item.status)).length).padStart(2, '0');
  return (
    <>
      <div className="crm-tab-head"><p className="crm-tab-intro">Organize estimativas e acompanhe o retorno dos clientes.</p><Button type="button" data-action="new-proposal">Nova proposta <Icon engine={engine} name="plus" /></Button></div>
      <div className="grid md:grid-cols-3 gap-4 mb-5">
        <Kpi engine={engine} label="Enviadas" value={String(list.length).padStart(2, '0')} delta="1 visualizada · período atual" icon="file-text" />
        <Kpi engine={engine} label="Em análise" value={total(['Pendente', 'Em conversa', 'Enviada', 'Em análise'])} delta="Aguardando retorno" icon="clock" tone="yellow" />
        <Kpi engine={engine} label="Aceitas" value={total(['Concluído', 'Aceita', 'Aprovada'])} delta="Neste mês" icon="check-circle-2" tone="green" />
      </div>
      <div className="panel">
        <Table paged headers={['Projeto', 'Cliente', 'Valor estimado', 'Atualizada em', 'Status']} rows={list.map((item) => [item.project, item.client, <strong>{item.value}</strong>, item.date || item.validity || 'Hoje', <StatusChip status={item.status} />])} />
      </div>
      <div className="detail-side-note mt-5">Valores são estimativas demonstrativas. A proposta é enviada diretamente entre profissional e cliente; o G+ não processa pagamento.</div>
    </>
  );
}

