import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { LoadMoreButton, useLoadMore } from '../pages/LoadMore';
import { assetUrl } from '../pages/useDemoData';
import DashboardShell from './DashboardShell';
import { useEngine, type Engine, type Project } from './engine';
import Messages from './Messages';
import ProfileForm from './ProfileForm';
import ProjectWizard from './ProjectWizard';
import { EmptyState, Icon, Kpi, PageHeading, Panel, Pill, QuickLink, StatusChip, Table } from './ui';
import { appHref } from '@/lib/routes';

const projectImage = (engine: Engine, index: number) => assetUrl(engine.images[['room', 'house', 'detail'][index % 3]] ?? '');

function Home({ engine }: { engine: Engine }) {
  return (
    <>
      <PageHeading title="Seu projeto começa aqui" subtitle="Acompanhe ideias, profissionais e conversas em um só lugar." action={<Button asChild><a href={appHref('/painel/cliente/projetos/novo')}>Criar projeto <Icon engine={engine} name="plus" /></a></Button>} />
      <div className="grid md:grid-cols-3 gap-4">
        <Kpi engine={engine} label="Projetos ativos" value="02" delta="Em acompanhamento" icon="folder-kanban" />
        <Kpi engine={engine} label="Propostas recebidas" value="03" delta="De profissionais G+" icon="file-check" tone="green" />
        <Kpi engine={engine} label="Profissionais salvos" value="04" delta="Na sua lista de favoritos" icon="heart" tone="yellow" />
      </div>
      <div className="grid xl:grid-cols-[1.35fr_.8fr] gap-5 mt-5">
        <div className="space-y-5">
          <Panel title="Seus projetos" sub="Continue de onde parou" action={<Button asChild variant="outline"><a href={appHref('/painel/cliente/projetos')}>Ver projetos</a></Button>}>
            <div className="project-list">
              {engine.state.projects.slice(0, 3).map((project, index) => (
                <div className="project-row" key={project.id}>
                  <img src={projectImage(engine, index)} alt="" />
                  <div className="flex-1 min-w-0"><strong>{project.name}</strong><small>{project.type} · {project.date}</small></div>
                  <StatusChip status={project.status} />
                  <a className="text-link" href={appHref(`/painel/cliente/projetos/${project.id}`)}>Abrir</a>
                </div>
              ))}
            </div>
          </Panel>
          <Panel title="Uma boa conexão para começar" sub="Profissionais em destaque" action={<Button asChild variant="outline"><a href={appHref('/profissionais')}>Explorar profissionais</a></Button>}>
            <div className="mini-prof-list">
              {engine.professionals.slice(0, 3).map((item) => (
                <div className="mini-prof" key={item.id}><img src={assetUrl(item.img)} alt="" /><div><strong>{item.name}</strong><small>{item.specialty}</small></div><a href={appHref(`/profissionais/${item.id}`)}>Ver</a></div>
              ))}
            </div>
          </Panel>
        </div>
        <div className="space-y-5">
          <div className="feature-mini"><h3>Conte sua ideia.<br />Encontre quem realiza.</h3><p>Organize seu briefing e envie uma solicitação para profissionais selecionados.</p><a href={appHref('/painel/cliente/projetos/novo')}>Começar agora <Icon engine={engine} name="arrow-up-right" /></a></div>
          <Panel title="Atalhos rápidos">
            <div className="quick-links">
              <QuickLink engine={engine} href="/painel/cliente/solicitacoes" icon="send" label="Minhas solicitações" />
              <QuickLink engine={engine} href="/painel/cliente/mensagens" icon="message-circle" label="Mensagens" />
              <QuickLink engine={engine} href="/painel/cliente/beneficios" icon="gift" label="Benefícios" />
              <QuickLink engine={engine} href="/painel/cliente/privacidade" icon="shield-check" label="Privacidade" />
            </div>
          </Panel>
        </div>
      </div>
    </>
  );
}

function Projects({ engine }: { engine: Engine }) {
  const pager = useLoadMore(engine.state.projects);
  return (
    <>
      <PageHeading title="Meus projetos" subtitle="Organize suas ideias e acompanhe as solicitações enviadas." action={<Button asChild><a href={appHref('/painel/cliente/projetos/novo')}>Novo projeto <Icon engine={engine} name="plus" /></a></Button>} />
      <div className="grid-cards-3">
        {pager.shown.map((project, index) => (
          <article className="project-card card-glow" key={project.id}>
            <div className="project-image"><img src={projectImage(engine, index)} alt="" /><span>{project.id}</span></div>
            <div className="project-card-body">
              <div className="eyebrow">{project.type} · {project.date}</div>
              <h3>{project.name}</h3>
              <p>{project.description || 'Projeto acompanhado pelo Meu Projeto G+'}</p>
              <div className="flex justify-between items-center mt-4"><StatusChip status={project.status} /><small>{project.recipients} destinatário(s)</small></div>
              <Button asChild variant="outline" className="w-full mt-5"><a href={appHref(`/painel/cliente/projetos/${project.id}`)}>Acompanhar projeto <Icon engine={engine} name="arrow-up-right" /></a></Button>
            </div>
          </article>
        ))}
      </div>
      {pager.hasMore && <LoadMoreButton onClick={pager.more} />}
    </>
  );
}

function ProjectDetail({ engine, project }: { engine: Engine; project: Project }) {
  const facts: [string, React.ReactNode][] = [['Tipo', project.type], ['Data de criação', project.date], ['Profissionais selecionados', project.recipients], ['Status atual', <StatusChip status={project.status} />]];
  return (
    <>
      <PageHeading title={project.name} subtitle="Acompanhe as etapas e as respostas vinculadas a este projeto." action={<Button asChild variant="outline"><a href={appHref('/painel/cliente/projetos')}>Voltar aos projetos</a></Button>} />
      <div className="grid xl:grid-cols-[1fr_.7fr] gap-5">
        <div className="space-y-5">
          <Panel title="Resumo do projeto" sub={project.id}>
            <div className="detail-grid">{facts.map(([label, value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>
            <p className="mt-5 text-sm text-gray-600">{project.description}</p>
          </Panel>
          <Panel title="Linha do tempo" sub="Histórico demonstrativo da solicitação">
            <div className="timeline">
              <div className="timeline-item done"><strong>Projeto criado</strong><small>Briefing registrado no Meu Projeto G+.</small></div>
              <div className="timeline-item done"><strong>Profissionais selecionados</strong><small>Compartilhamento autorizado pelo cliente.</small></div>
              <div className="timeline-item active"><strong>Aguardando retorno / proposta</strong><small>O profissional poderá conversar e enviar uma proposta.</small></div>
            </div>
          </Panel>
        </div>
        <div className="space-y-5">
          <Panel title="Próximos passos">
            <div className="quick-links">
              <QuickLink engine={engine} href="/painel/cliente/solicitacoes" icon="file-text" label="Ver solicitações" />
              <QuickLink engine={engine} href="/painel/cliente/mensagens" icon="message-circle" label="Conversar com profissionais" />
            </div>
          </Panel>
          <div className="detail-side-note">O G+ não intermedeia pagamentos nem formaliza a contratação. A negociação e a contratação acontecem diretamente entre as partes.</div>
        </div>
      </div>
    </>
  );
}

const REQUEST_TABS = [['all', 'Todas'], ['Nova', 'Aguardando resposta'], ['Em conversa', 'Em conversa'], ['Proposta enviada', 'Com proposta']];

function Requests({ engine }: { engine: Engine }) {
  const tab = engine.state.activeTab || 'all';
  const rows = engine.state.opportunities
    .filter((item) => tab === 'all' || item.status === tab)
    .map((item) => [
      <><strong>{item.title}</strong><small className="table-sub">{item.id} · {item.date}</small></>,
      item.client,
      item.budget,
      <StatusChip status={item.status} />,
      <a className="text-link" href={appHref('/painel/cliente/mensagens')}>Conversar <Icon engine={engine} name="arrow-up-right" /></a>,
    ]);
  return (
    <>
      <PageHeading title="Solicitações e propostas" subtitle="Acompanhe os profissionais que receberam seus pedidos e as respostas." action={<Button asChild><a href={appHref('/painel/cliente/projetos/novo')}>Novo projeto</a></Button>} />
      <div className="tab-row">
        {REQUEST_TABS.map(([id, label]) => <Button variant="bare" type="button" key={id} className={`tab-button${tab === id ? ' active' : ''}`} aria-pressed={tab === id} onClick={() => { engine.state.activeTab = id; engine.commit(); }}>{label}</Button>)}
      </div>
      <div className="panel"><Table headers={['Projeto / solicitação', 'Cliente', 'Faixa de investimento', 'Status', 'Ação']} rows={rows} /></div>
    </>
  );
}

function Quotes({ engine }: { engine: Engine }) {
  const rows = (engine.state.quoteRequests ?? []).map((quote) => [
    quote.id,
    engine.storeName(quote.store),
    quote.items.map((id) => engine.productName(id)).join(', '),
    <StatusChip status={quote.stage || engine.state.leads.find((lead) => lead.id === quote.id)?.stage || 'Novo contato'} />,
  ]);
  return (
    <>
      <PageHeading title="Orçamentos de produtos e serviços" subtitle="Acompanhe as solicitações enviadas às lojas. Não há pedidos pagos pelo G+." action={<Button asChild><a href={appHref('/catalogo')}>Explorar catálogo</a></Button>} />
      <Panel title="Minhas solicitações" sub="Registro demonstrativo"><Table headers={['Protocolo', 'Loja', 'Itens', 'Status']} rows={rows} empty="Ainda não há solicitações." /></Panel>
    </>
  );
}

function Favorites({ engine }: { engine: Engine }) {
  const professionals = engine.professionals.filter((item) => engine.state.favorites.includes(item.id));
  const stores = engine.stores.filter((item) => engine.state.favorites.includes(item.id));
  const list = (items: { id: string; name: string; img: string; detail: string }[], base: string) => (
    <div className="mini-prof-list">
      {items.map((item) => <div className="mini-prof" key={item.id}><img src={assetUrl(item.img)} alt="" /><div><strong>{item.name}</strong><small>{item.detail}</small></div><a href={appHref(`/${base}/${item.id}`)}>Ver</a></div>)}
    </div>
  );
  return (
    <>
      <PageHeading title="Seus favoritos" subtitle="Lojas e profissionais que você deseja acompanhar." />
      <div className="grid xl:grid-cols-2 gap-5">
        <Panel title="Profissionais salvos">{professionals.length ? list(professionals.map((item) => ({ ...item, detail: item.specialty })), 'profissionais') : <EmptyState engine={engine} title="Nenhum profissional salvo" copy="Explore a rede e adicione seus favoritos." />}</Panel>
        <Panel title="Lojas salvas">{stores.length ? list(stores.map((item) => ({ ...item, detail: item.segment })), 'lojas') : <EmptyState engine={engine} title="Nenhuma loja salva" copy="Explore as lojas listadas na base histórica." />}</Panel>
      </div>
    </>
  );
}

function Benefits({ engine }: { engine: Engine }) {
  const pager = useLoadMore(engine.state.benefits);
  return (
    <>
      <PageHeading title="Benefícios para você" subtitle="Vantagens e campanhas disponíveis no ecossistema G+." />
      <div className="grid-cards-3">
        {pager.shown.map((benefit) => (
          <article className="benefit-card card-glow" key={benefit.id}>
            <img src={assetUrl(benefit.img)} alt="" />
            <div className="benefit-card-body">
              <div className="flex justify-between"><Pill text={benefit.category} kind="info" /><Pill text={`${benefit.stars} estrela(s)`} /></div>
              <h3>{benefit.name}</h3><p>{benefit.partner}</p><div className="benefit-rule">{benefit.rule}</div>
              <small>Elegibilidade demonstrativa: benefícios de arquitetos podem exigir nível G+.</small>
            </div>
          </article>
        ))}
      </div>
      {pager.hasMore && <LoadMoreButton onClick={pager.more} />}
    </>
  );
}

function Profile({ engine }: { engine: Engine }) {
  return (
    <>
      <PageHeading title="Meu perfil" subtitle="Mantenha suas informações de contato atualizadas." />
      <div className="grid xl:grid-cols-2 gap-5">
        <ProfileForm engine={engine} type="profile-client" submitLabel="Salvar perfil" fields={[
          { name: 'name', label: 'Nome completo', value: 'Mariana Costa', required: true },
          { name: 'email', label: 'E-mail', type: 'email', value: 'mariana@exemplo.com', required: true },
          { name: 'phone', label: 'Telefone', type: 'tel', placeholder: '(91) 99999-9999' },
          { name: 'city', label: 'Cidade', options: ['Belém · PA', 'Ananindeua · PA', 'Marituba · PA'] },
        ]} />
        <Panel title="Sua conta">
          <div className="quick-links">
            <QuickLink engine={engine} href="/painel/cliente/privacidade" icon="shield-check" label="Privacidade e consentimentos" />
            <QuickLink engine={engine} href="/painel/cliente/mensagens" icon="message-circle" label="Central de mensagens" />
          </div>
        </Panel>
      </div>
    </>
  );
}

function Privacy({ engine }: { engine: Engine }) {
  const [transactional, setTransactional] = useState(engine.state.consents.transactional);
  const [marketing, setMarketing] = useState(engine.state.consents.marketing);

  const save = () => {
    engine.state.consents.transactional = transactional;
    engine.state.consents.marketing = marketing;
    engine.addAudit('Atualizou preferências de consentimento', 'Privacidade');
    engine.commit();
    engine.toast('Preferências de consentimento atualizadas.');
  };

  const request = (kind: string) => {
    engine.state.privacyRequests.unshift({ id: `PRIV-${Date.now().toString().slice(-5)}`, user: 'Mariana Costa', kind, date: new Date().toLocaleDateString('pt-BR'), status: 'Recebida' });
    engine.addAudit(`Solicitou ${kind} de privacidade`, 'Privacidade');
    engine.addNotification('Solicitação de privacidade recebida', `Pedido de ${kind.toLowerCase()} registrado.`);
    engine.commit();
    engine.toast('Solicitação registrada. A administração poderá acompanhar o protocolo.');
  };

  const setting = (id: string, title: string, text: string, checked: boolean, onChange?: (value: boolean) => void) => (
    <label className="consent-setting" htmlFor={id}>
      <div><strong>{title}</strong><small>{text}</small></div>
      <Checkbox id={id} checked={checked} disabled={!onChange} onCheckedChange={(value) => onChange?.(value === true)} />
    </label>
  );

  return (
    <>
      <PageHeading title="Privacidade e consentimentos" subtitle="Gerencie como seus dados são compartilhados no ecossistema." />
      <div className="grid xl:grid-cols-2 gap-5">
        <div className="panel">
          <h2 className="panel-title">Seus dados e projetos</h2>
          <p className="panel-subtitle mb-5">Os briefings e as conversas são privados e compartilhados somente com destinatários autorizados.</p>
          {setting('consent-share', 'Compartilhar briefing com profissionais selecionados', 'Necessário para responder às solicitações que você enviar.', engine.state.consents.shareBriefing)}
          {setting('consent-transactional', 'Receber atualizações transacionais', 'Status de solicitações, propostas e mensagens.', transactional, setTransactional)}
          {setting('consent-marketing', 'Receber novidades e campanhas', 'Comunicações promocionais, com opção de descadastro.', marketing, setMarketing)}
          <Button type="button" className="mt-5" onClick={save}>Salvar preferências</Button>
        </div>
        <Panel title="Seus direitos">
          <div className="quick-links">
            {([['access', 'file-search', 'Solicitar acesso aos meus dados'], ['correction', 'pencil', 'Solicitar correção'], ['deletion', 'trash-2', 'Solicitar exclusão ou anonimização']] as const).map(([kind, icon, label]) => (
              <Button variant="bare" type="button" key={kind} onClick={() => request(kind)}><Icon engine={engine} name={icon} /><span>{label}</span><Icon engine={engine} name="chevron-right" /></Button>
            ))}
          </div>
        </Panel>
      </div>
    </>
  );
}

function ClientContent({ engine, path }: { engine: Engine; path: string }) {
  switch (path) {
    case '/painel/cliente/projetos': return <Projects engine={engine} />;
    case '/painel/cliente/projetos/novo': return <ProjectWizard engine={engine} />;
    case '/painel/cliente/solicitacoes': return <Requests engine={engine} />;
    case '/painel/cliente/orcamentos': return <Quotes engine={engine} />;
    case '/painel/cliente/mensagens': return <Messages engine={engine} role="cliente" />;
    case '/painel/cliente/favoritos': return <Favorites engine={engine} />;
    case '/painel/cliente/beneficios': return <Benefits engine={engine} />;
    case '/painel/cliente/perfil': return <Profile engine={engine} />;
    case '/painel/cliente/privacidade': return <Privacy engine={engine} />;
    default: {
      if (path.startsWith('/painel/cliente/projetos/')) {
        const project = engine.state.projects.find((item) => item.id === path.split('/')[3]) ?? engine.state.projects[0];
        if (project) return <ProjectDetail engine={engine} project={project} />;
      }
      return <Home engine={engine} />;
    }
  }
}

export default function ClientPanel({ ready }: { ready: boolean }) {
  const engine = useEngine(ready);
  const { pathname } = useLocation();
  if (!engine) return <p role="status">Carregando…</p>;
  const path = pathname === '/orcamento' ? '/painel/cliente/projetos/novo' : pathname.replace(/\/+$/, '');
  return <DashboardShell engine={engine} role="cliente" path={path}><ClientContent key={path} engine={engine} path={path} /></DashboardShell>;
}
