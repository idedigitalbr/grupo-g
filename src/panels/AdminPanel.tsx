import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import GSelect from '../components/GSelect';
import { LoadMoreButton, useLoadMore } from '../pages/LoadMore';
import { assetUrl } from '../pages/useDemoData';
import { setMigrationStep } from './actions';
import DashboardShell from './DashboardShell';
import { useEngine, type Engine } from './engine';
import ProfileForm from './ProfileForm';
import RolePanel, { type ScreenProps } from './RolePanel';
import Approvals from './AdminApprovals';
import { ChartPanel, Crm } from './shared';
import { EmptyState, Icon, Kpi, PageHeading, Panel, Pill, StatusChip, Table, Validity } from './ui';
import { appHref } from '@/lib/routes';

/* Botão cuja ação (e janela) é tratada pelo DashboardShell via `data-action`. */
function Action({ name, id, className = 'text-link', children }: { name: string; id?: string; className?: string; children: ReactNode }) {
  return <Button variant="bare" type="button" className={className} data-action={name} data-id={id}>{children}</Button>;
}

const primary = (engine: Engine, name: string, label: string, icon = 'plus') => (
  <Action name={name} className="pill-btn pill-primary">{label} <Icon engine={engine} name={icon} /></Action>
);

/** Lista de rótulo com etiqueta de situação. */
function Checks({ items }: { items: [string, string, string][] }) {
  return <div className="checklist-rows">{items.map(([label, text, kind]) => <div key={label}>{label} <Pill text={text} kind={kind} /></div>)}</div>;
}

function Pairs({ items, className = 'bonus-list' }: { items: [string, string][]; className?: string }) {
  return <div className={className}>{items.map(([title, text]) => <div key={title}><strong>{title}</strong><small>{text}</small></div>)}</div>;
}

function Alert({ engine, icon, title, text }: { engine: Engine; icon: string; title: string; text: string }) {
  return <div className="governance-alert"><Icon engine={engine} name={icon} /><div><strong>{title}</strong><p>{text}</p></div></div>;
}

function Head({ title, sub, pill }: { title: string; sub: string; pill?: ReactNode }) {
  return <div className="panel-head"><div><h2 className="panel-title">{title}</h2><p className="panel-subtitle">{sub}</p></div>{pill}</div>;
}

function Home({ engine }: ScreenProps) {
  const { state } = engine;
  const activity = [['message-circle', 'Nova mensagem recebida', 'Mariana Costa enviou uma mensagem', 'há 12 min'], ['award', 'Pontuação confirmada', 'Lançamento de pontos por uma loja associada', 'há 1 h'], ['user-check', 'Novo cadastro aprovado', 'Lucas Ferreira · Profissional', 'ontem'], ['megaphone', 'Campanha atualizada', 'Semana dos ambientes', 'ontem']];
  return (
    <>
      <PageHeading title="Visão geral do ecossistema" subtitle="Acompanhe cadastros, oportunidades, campanhas, participação e governança." action={<Button asChild><a href={appHref('/painel/admin/relatorios')}>Ver relatórios <Icon engine={engine} name="arrow-up-right" /></a></Button>} />
      <div className="grid md:grid-cols-4 gap-4">
        <Kpi engine={engine} label="Lojas na base histórica" value={String(engine.stores.length)} delta="Nomes informados pelo cliente" icon="store" />
        <Kpi engine={engine} label="Profissionais" value="186" delta="Cadastros demonstrativos" icon="users" tone="green" />
        <Kpi engine={engine} label="Solicitações" value="48" delta="No funil comercial" icon="file-text" tone="yellow" />
        <Kpi engine={engine} label="Campanhas ativas" value={String(state.campaigns.filter((item) => item.status === 'Ativa').length)} delta="Portal e canais" icon="megaphone" tone="plum" />
      </div>
      <div className="grid xl:grid-cols-[1.2fr_.8fr] gap-5 mt-5">
        <div className="space-y-5">
          <ChartPanel title="Movimentação do ecossistema" sub="Dados fictícios para demonstrar os indicadores" />
          <Panel title="Pendências operacionais" sub="Itens que exigem acompanhamento">
            <div className="quick-links">
              <a href={appHref('/painel/admin/usuarios')}><Icon engine={engine} name="user-check" /><span>Cadastros aguardando aprovação</span><Pill text="02" kind="warning" /></a>
              <a href={appHref('/painel/admin/pontuacao')}><Icon engine={engine} name="award" /><span>Solicitações de pontuação em análise</span><Pill text={String(state.pointRequests.filter((item) => item.status === 'Em análise').length)} kind="warning" /></a>
              <a href={appHref('/painel/admin/governanca')}><Icon engine={engine} name="scale" /><span>Regras de rateio e premiação</span><Pill text="Validar" kind="warning" /></a>
              <a href={appHref('/painel/admin/migracao')}><Icon engine={engine} name="database" /><span>Integração e migração do CRM legado</span><Pill text="Pendente" kind="warning" /></a>
            </div>
          </Panel>
        </div>
        <div className="space-y-5">
          <Panel title="Atividade recente" sub="Movimentações registradas no ambiente demonstrativo">
            <div className="activity-list">
              {activity.map(([icon, title, text, when], index) => <div className="activity-row" key={title}><span className={`activity-icon activity-${index}`}><Icon engine={engine} name={icon} /></span><div><strong>{title}</strong><small>{text}</small></div><time>{when}</time></div>)}
            </div>
          </Panel>
          <div className="admin-shortcuts">
            
            <div className="grid grid-cols-2 gap-2">
              {[['banners', 'images', 'Banners'], ['jogo', 'trophy', 'Jogo G+'], ['crm', 'send', 'Comunicação'], ['governanca', 'scale', 'Rateio']].map(([path, icon, label]) => <a key={path} href={appHref(`/painel/admin/${path}`)}><Icon engine={engine} name={icon} />{label}</a>)}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

function Users({ engine }: ScreenProps) {
  const users = engine.state.users;
  return (
    <>
      <PageHeading title="Usuários e acessos" subtitle="Gerencie solicitações de cadastro, perfis e permissões." action={primary(engine, 'invite-member', 'Convidar usuário')} />
      <div className="grid md:grid-cols-3 gap-4">
        <Kpi engine={engine} label="Usuários demonstrativos" value={String(users.length)} delta="Todos os perfis" icon="users" />
        <Kpi engine={engine} label="Aguardando aprovação" value={String(users.filter((item) => item.status === 'Pendente').length)} delta="Revisar cadastros" icon="user-check" tone="yellow" />
        <Kpi engine={engine} label="Perfis ativos" value={String(users.filter((item) => item.status === 'Aprovado').length)} delta="Acessos aprovados" icon="shield-check" tone="green" />
      </div>
      <div className="panel mt-5">
        <Table paged headers={['Usuário', 'E-mail', 'Perfil', 'Status', 'Ação']} rows={users.map((item) => [item.name, item.email, item.role, <StatusChip status={item.status} />, item.status === 'Pendente'
          ? <><Action name="approve-user" id={item.id}>Aprovar</Action> <Action name="reject-user" id={item.id} className="text-link danger-link">Recusar</Action></>
          : <Action name="user-permissions" id={item.id}>Permissões</Action>])} />
      </div>
      <div className="detail-side-note mt-5">Em produção, a matriz de permissões precisa impedir acesso cruzado a projetos, mensagens, leads e dados de lojas não vinculadas.</div>
    </>
  );
}

function Companies({ engine }: ScreenProps) {
  const stores = engine.stores;
  const linked = stores.filter((store) => store.status.startsWith('Vínculo')).length;
  return (
    <>
      <PageHeading title="Empresas e lojas" subtitle="Base histórica de 24 lojas, com vínculos e dados cadastrais sujeitos à confirmação." action={primary(engine, 'add-company', 'Adicionar empresa')} />
      <div className="store-summary-strip"><div><strong>{stores.length}</strong><span>lojas na base histórica</span></div><div><strong>{linked}</strong><span>com evidência pública de vínculo</span></div><div><strong>{stores.length - linked}</strong><span>cadastros a confirmar</span></div></div>
      <div className="panel">
        <Table paged headers={['Loja', 'Segmento', 'Representante', 'Instagram', 'Categoria / status', 'Ação']} rows={stores.map((store) => [
          <><strong>{store.name}</strong><small className="table-sub">{store.company}</small></>, store.segment, store.rep, store.instagram,
          <Pill text={store.status} kind={store.status.startsWith('Vínculo') ? 'success' : 'warning'} />, <a className="text-link" href={appHref(`/lojas/${store.id}`)}>Ver vitrine</a>])} />
      </div>
      <div className="detail-side-note mt-5">Casa Bela e Simmons são indicadas como pertencentes ao mesmo grupo empresarial. Paulo Lopes e Jogi Mutó possuem vínculos com mais de uma loja. Oca Paisagismo e Lasso Construções precisam de decisão de categoria.</div>
    </>
  );
}

function Professionals({ engine }: ScreenProps) {
  return (
    <>
      <PageHeading title="Profissionais" subtitle="Aprove perfis, confira registros e acompanhe a qualidade dos cadastros." action={primary(engine, 'invite-member', 'Adicionar profissional')} />
      <div className="panel">
        <Table paged headers={['Profissional', 'Especialidade', 'Registro', 'Estrelas', 'Status', 'Ação']} rows={engine.professionals.map((item, index) => [
          item.name, item.specialty, item.cau, `${item.stars} ★`, <StatusChip status={item.status || (index === 1 ? 'Pendente' : 'Aprovado')} />, <Action name="review-professional" id={item.id}>Revisar perfil</Action>])} />
      </div>
    </>
  );
}

function Content({ engine }: ScreenProps) {
  return (
    <>
      <PageHeading title="Conteúdo e moderação" subtitle="Organize publicações, destaques, materiais institucionais e aprovações editoriais." action={primary(engine, 'new-content', 'Novo conteúdo')} />
      <div className="grid md:grid-cols-3 gap-4">
        <Kpi engine={engine} label="Conteúdos publicados" value="12" delta="Exemplo" icon="files" />
        <Kpi engine={engine} label="Em revisão" value="03" delta="Aguardando moderação" icon="clock" tone="yellow" />
        <Kpi engine={engine} label="Destaques ativos" value="04" delta="Home e Connect" icon="star" tone="green" />
      </div>
      <div className="panel mt-5">
        <Table paged headers={['Conteúdo', 'Tipo', 'Responsável', 'Data', 'Status', 'Ação']} rows={engine.state.contents.map((item) => [item.title, item.kind, 'Equipe G+', item.date, <StatusChip status={item.status} />, <Action name="content-review" id={item.id}>Revisar</Action>])} />
      </div>
      <div className="detail-side-note mt-5">A revista G+ completa e o calendário avançado de eventos pertencem à evolução pós-lançamento. No MVP, o conteúdo e os destaques são simples e moderados.</div>
    </>
  );
}

function Banners({ engine }: ScreenProps) {
  const pager = useLoadMore(engine.state.banners);
  return (
    <>
      <PageHeading title="Banners e home dinâmica" subtitle="Gerencie os destaques institucionais, eventos, promoções e campanhas patrocinadas." action={primary(engine, 'new-banner', 'Novo banner')} />
      <div className="grid md:grid-cols-3 gap-4">
        {pager.shown.map((banner) => (
          <article className="banner-admin-card card-glow" key={banner.id}>
            <img src={assetUrl(banner.image)} alt="" />
            <div><div className="flex justify-between"><Pill text={banner.placement} kind="info" /><StatusChip status={banner.status} /></div><h3>{banner.title}</h3><p>{banner.subtitle}</p><small>{banner.id}</small></div>
          </article>
        ))}
      </div>
      {pager.hasMore && <LoadMoreButton onClick={pager.more} />}
      <div className="detail-side-note mt-6">O carrossel público pode reunir conteúdo institucional, eventos, promoções, aniversariantes e destaques do mês. A publicação real depende de conteúdo e direitos de imagem autorizados.</div>
    </>
  );
}

function Campaigns({ engine }: ScreenProps) {
  return (
    <>
      <PageHeading title="Campanhas e promoções" subtitle="Centralize as campanhas do ecossistema e sua distribuição nos canais." action={primary(engine, 'new-campaign', 'Criar campanha')} />
      <div className="panel">
        <Table paged headers={['Campanha', 'Loja responsável', 'Público', 'Período', 'Canais', 'Status']} rows={engine.state.campaigns.map((item) => [item.name, engine.storeName(item.store), item.audience, item.period, (item.channels ?? []).join(' · '), <StatusChip status={item.status} />])} />
      </div>
    </>
  );
}

function Coupons({ engine }: ScreenProps) {
  const { state } = engine;
  const used = (id: string) => String(state.redemptions.filter((item) => item.benefit === id).length);
  const validity = (value: string) => <Validity engine={engine} value={value} />;
  const rows = [
    ...state.coupons.map((item) => [item.code, item.name, engine.storeName(item.store), validity(item.validity), String(item.uses), <StatusChip status={item.status} />]),
    ...state.benefits.map((item) => [`BEN-${item.id}`, item.name, item.partner, validity(item.validity), used(item.id), <Pill text="Ativo" kind="success" />]),
    ...state.employeeBenefits.map((item) => [`EMP-${item.id}`, item.name, item.partner, validity(item.validity), used(item.id), <Pill text="Colaborador" kind="info" />]),
  ];
  return (
    <>
      <PageHeading title="Cupons e benefícios" subtitle="Acompanhe promoções das lojas e vantagens do Clube de Parceiros." />
      <div className="tab-row"><a className="tab-button active" href={appHref('/painel/admin/cupons')}>Visão geral</a><a className="tab-button" href={appHref('/painel/admin/parceiros')}>Parceiros</a></div>
      <div className="grid md:grid-cols-3 gap-4">
        <Kpi engine={engine} label="Cupons de lojas" value={String(state.coupons.length)} delta="Códigos promocionais" icon="ticket" />
        <Kpi engine={engine} label="Benefícios G+" value={String(state.benefits.length)} delta="Clube de parceiros" icon="gift" tone="green" />
        <Kpi engine={engine} label="Resgates demonstrativos" value={String(state.redemptions.length)} delta="Validações realizadas" icon="qr-code" tone="yellow" />
      </div>
      <div className="panel mt-5"><Table paged headers={['Código', 'Benefício / promoção', 'Origem', 'Validade', 'Utilizações', 'Status']} rows={rows} /></div>
      <div className="detail-side-note mt-5">O G+ precisa distinguir cupom promocional de loja, voucher de parceiro, pontos e cashback. Não somar esses saldos nem apresentar cashback financeiro como recurso do MVP.</div>
    </>
  );
}

function Points({ engine }: ScreenProps) {
  const { state } = engine;
  return (
    <>
      <PageHeading title="Pontuação e comprovantes" subtitle="Monitore lançamentos, solicitações de nota, correções e notificações automáticas." />
      <div className="grid md:grid-cols-3 gap-4">
        <Kpi engine={engine} label="Lançamentos" value={String(state.points.length)} delta="Registros demonstrativos" icon="award" />
        <Kpi engine={engine} label="Solicitações em análise" value={String(state.pointRequests.filter((item) => item.status === 'Em análise').length)} delta="Comprovantes de profissionais" icon="file-clock" tone="yellow" />
        <Kpi engine={engine} label="Lojas sem lançamento no período" value="03" delta="Alerta ilustrativo" icon="alert-triangle" tone="plum" />
      </div>
      <div className="grid xl:grid-cols-2 gap-5 mt-5">
        <Panel title="Solicitações de pontuação" sub="Arquitetos podem enviar comprovantes para conferência">
          <Table headers={['Solicitação', 'Profissional', 'Loja', 'Valor', 'Arquivo', 'Status', 'Ação']} rows={state.pointRequests.map((item) => [item.id, item.professional, engine.storeName(item.store), item.amount, item.file, <StatusChip status={item.status} />, item.status === 'Em análise' ? <Action name="approve-point-request" id={item.id}>Aprovar</Action> : '—'])} />
        </Panel>
        <Panel title="Histórico de lançamentos" sub="Toda movimentação deve ser rastreável">
          <Table headers={['ID', 'Profissional', 'Loja', 'Pontos', 'Status', 'Ação']} rows={state.points.map((item) => [item.id, item.professional, engine.storeName(item.store), String(item.points), <StatusChip status={item.status} />, <Action name="reverse-points" id={item.id} className="text-link danger-link">Estornar</Action>])} />
        </Panel>
      </div>
      <Panel title="Correções e estornos solicitados" sub="Fila de análise administrativa" className="mt-5">
        <Table headers={['Solicitação', 'Lançamento', 'Tipo', 'Justificativa', 'Status', 'Ação']} rows={(state.corrections ?? []).map((item) => [item.id, item.pointId, item.kind, item.reason, <StatusChip status={item.status} />, item.status === 'Em análise' ? <Action name="resolve-correction" id={item.id}>Concluir análise</Action> : '—'])} />
      </Panel>
      <div className="detail-side-note mt-5">Cada lançamento confirmado, correção ou estorno deve notificar loja, profissional e administração, com número de registro e trilha de auditoria.</div>
    </>
  );
}

function Game({ engine }: ScreenProps) {
  const missions = engine.state.missions;
  return (
    <>
      <PageHeading title="Jogo G+ · missões e reconhecimento" subtitle="Configure missões, níveis, ranking e regras do programa sem nova versão do app." action={primary(engine, 'new-mission', 'Nova missão')} />
      <Alert engine={engine} icon="alert-triangle" title="Regras propostas, não homologadas." text="As missões por estrelas foram descritas no documento do cliente de outubro/2026. Premiações, sorteios, elegibilidade e rateio precisam de aprovação da direção e validação jurídica antes de ativar." />
      <div className="grid md:grid-cols-3 gap-4 mt-5">
        <Kpi engine={engine} label="Níveis" value="05" delta="Estrelas cumulativas" icon="star" />
        <Kpi engine={engine} label="Missões cadastradas" value={String(missions.length)} delta="Editáveis pela administração" icon="list-check" tone="green" />
        <Kpi engine={engine} label="Ranking" value="Top 10" delta="Ciclo bimestral proposto" icon="medal" tone="yellow" />
      </div>
      <div className="panel mt-5">
        <Table headers={['Nível', 'Missão', 'Progresso exemplo', 'Tipo', 'Status', 'Ação']} rows={missions.map((item) => [`${item.star} ★`, item.title, `${item.progress}/${item.target}`, item.kind, <StatusChip status={item.status} />, <Action name="toggle-mission" id={item.id}>{item.status === 'Ativa' ? 'Pausar' : 'Ativar'}</Action>])} />
      </div>
      <div className="grid xl:grid-cols-2 gap-5 mt-5">
        <Panel title="Trilhas do programa"><Pairs items={[['Prêmio máximo anual', '01/01 a 31/12/2027 · meta e prêmio a definir.'], ['Ranking bimestral', 'Top 10 para evento; top 3 com benefício adicional proposto.'], ['Estrelas (1 a 5)', 'Missões cumulativas e vantagens vinculadas a nível.']]} /></Panel>
        <Panel title="Missões bônus" sub="Não alteram o nível; regra de aceleração precisa de aprovação"><Pairs items={[['Loja nova para você', 'Primeira pontuação em uma loja nova.'], ['Loja anfitriã', 'Pontuação na loja que recebe o evento.'], ['Aniversário G+', 'Pontuação no mês do aniversário.']]} /></Panel>
      </div>
    </>
  );
}

function Events({ engine }: ScreenProps) {
  return (
    <>
      <PageHeading title="Eventos e agenda" subtitle="Crie encontros, gerencie inscrições e acompanhe check-ins." action={primary(engine, 'new-event', 'Novo evento')} />
      <div className="panel">
        <Table paged headers={['Evento', 'Data', 'Horário', 'Local', 'Inscritos', 'Status', 'Ação']} rows={engine.state.events.map((item) => [item.name, item.date, item.time, item.place, `${item.attendees}/${item.capacity}`, <StatusChip status={item.status} />, <Action name="event-checkin" id={item.id}>Gerenciar check-in</Action>])} />
      </div>
      <div className="detail-side-note mt-5">O check-in pode ser realizado por QR/código e alimentar missões ou pontuação quando a regra estiver aprovada.</div>
    </>
  );
}

function Surveys({ engine }: ScreenProps) {
  const surveys = engine.state.surveys;
  return (
    <>
      <PageHeading title="Pesquisas e NPS" subtitle="Configure perguntas, períodos e disparos após eventos ou em ciclos regulares." action={primary(engine, 'new-survey', 'Criar pesquisa')} />
      <div className="grid md:grid-cols-3 gap-4">
        <Kpi engine={engine} label="Pesquisas cadastradas" value={String(surveys.length)} delta="Exemplo" icon="clipboard-list" />
        <Kpi engine={engine} label="Respostas recebidas" value="42" delta="Dados ilustrativos" icon="message-square" tone="green" />
        <Kpi engine={engine} label="NPS médio" value="8,7" delta="Escala 0 a 10" icon="smile" tone="yellow" />
      </div>
      <div className="panel mt-5">
        <Table paged headers={['Pesquisa', 'Público', 'Perguntas', 'Respostas', 'Nota média', 'Status']} rows={surveys.map((item) => [item.name, item.audience, String(item.questions), String(item.responses), String(item.score), <StatusChip status={item.status} />])} />
      </div>
      <div className="detail-side-note mt-5">Pergunta fixa proposta: “Se a premiação anual não fosse uma viagem, o que você gostaria de ganhar?”. Respostas e relatórios devem respeitar privacidade e finalidade.</div>
    </>
  );
}

function Employees({ engine }: ScreenProps) {
  const { state } = engine;
  return (
    <>
      <PageHeading title="Benefícios para colaboradores" subtitle="Gerencie vantagens empresariais em educação, saúde, gastronomia e serviços." action={primary(engine, 'new-employee-benefit', 'Nova vantagem')} />
      <div className="grid md:grid-cols-3 gap-4">
        <Kpi engine={engine} label="Categorias" value="04" delta="Educação, saúde, gastronomia e serviços" icon="layers" />
        <Kpi engine={engine} label="Benefícios ativos" value={String(state.employeeBenefits.length)} delta="Demonstração" icon="gift" tone="green" />
        <Kpi engine={engine} label="Resgates registrados" value={String(state.redemptions.filter((item) => item.audience === 'Colaborador').length)} delta="Vouchers de colaborador" icon="ticket" tone="yellow" />
      </div>
      <div className="panel mt-5">
        <Table paged headers={['Benefício', 'Parceiro', 'Categoria', 'Validade', 'Limite mensal', 'Resgates', 'Ação']} rows={state.employeeBenefits.map((item) => [item.name, item.partner, item.category, <Validity engine={engine} value={item.validity} />, String(item.limit), String(state.redemptions.filter((entry) => entry.benefit === item.id).length), <Action name="employee-benefit-detail" id={item.id}>Gerenciar</Action>])} />
      </div>
      <div className="grid xl:grid-cols-2 gap-5 mt-5">
        <Panel title="Motor de regras" sub="Controles previstos na apresentação executiva"><Checks items={[['Elegibilidade por empresa e vínculo', 'A especificar', 'warning'], ['Limite de uso por mês', 'Configurável', 'info'], ['Voucher temporário / QR', 'Simulado', 'info'], ['Validação no parceiro', 'Simulada', 'info'], ['Auditoria e relatório de resgates', 'Demonstrativo', 'info']]} /></Panel>
        <Panel title="Públicos e categorias"><Pairs items={[['Educação', 'Cursos, capacitação e ferramentas.'], ['Saúde', 'Bem-estar e serviços de saúde.'], ['Gastronomia', 'Restaurantes, cafeterias e experiências.'], ['Serviços', 'Serviços parceiros e conveniências.']]} /></Panel>
      </div>
    </>
  );
}

function Partners({ engine }: ScreenProps) {
  return (
    <>
      <PageHeading title="Parceiros de benefícios" subtitle="Cadastre empresas externas ao segmento de arquitetura e gerencie vantagens." action={primary(engine, 'new-partner', 'Cadastrar parceiro')} />
      <div className="panel">
        <Table paged headers={['Parceiro', 'Categoria', 'Vantagens', 'Resgates', 'Status', 'Ação']} rows={engine.state.partners.map((item) => [item.name, item.category, String(item.benefits), String(item.redemptions), <StatusChip status={item.status} />, <Action name="partner-detail" id={item.id}>Gerenciar</Action>])} />
      </div>
      <div className="detail-side-note mt-5">O Clube de Parceiros G+ prevê vantagens por nível, limite de uso e validação no balcão por código temporário/QR. Exemplos de categorias: cafeterias, restaurantes, bem-estar, floriculturas, estacionamentos, gráficas, fotografia, cursos e coworking.</div>
    </>
  );
}

const SEGMENTS = ['Todos os arquitetos', 'Sem pontuar há 60 dias', 'Profissionais 1–2 estrelas', 'Profissionais 3 estrelas', 'Profissionais 4–5 estrelas', 'Por loja', 'Por bimestre'];

/** Campo de escolha para formulários lidos pelas ações do painel pelo atributo `name`. */
function Choice({ label, name, options, value }: { label: string; name: string; options: string[]; value?: string }) {
  return (
    <div>
      <Label htmlFor={`choice-${name}`}>{label}</Label>
      <GSelect id={`choice-${name}`} name={name} defaultValue={value ?? options[0]} options={options.map((item) => ({ value: item, label: item }))} />
    </div>
  );
}

function Communication({ engine }: ScreenProps) {
  const { state } = engine;
  const segment = state.crmSegment || SEGMENTS[0];
  const professionals = engine.professionals.filter((item, index) => {
    const stars = item.stars ?? 0;
    if (segment === SEGMENTS[1]) return index % 2 === 0;
    if (segment === SEGMENTS[2]) return stars <= 2;
    if (segment === SEGMENTS[3]) return stars === 3;
    if (segment === SEGMENTS[4]) return stars >= 4;
    return true;
  });
  const campaigns = state.crmCampaigns;
  return (
    <>
      <PageHeading title="Comunicação omnichannel" subtitle="Segmente a base e prepare comunicações com identidade consistente em todos os canais." action={primary(engine, 'crm-send', 'Preparar comunicação', 'send')} />
      <div className="omni-banner">
        <div><h2>Uma só voz em todos os canais.</h2><p>Portal, app, Instagram, WhatsApp e e-mail usam o mesmo conteúdo-base, regras e informações da campanha.</p></div>
        <div className="omni-channels">{[['monitor', 'Portal'], ['instagram', 'Instagram'], ['message-circle', 'WhatsApp'], ['mail', 'E-mail']].map(([icon, label]) => <span key={label}><Icon engine={engine} name={icon} /> {label}</span>)}</div>
      </div>
      <div className="grid md:grid-cols-3 gap-4 mt-5">
        <Kpi engine={engine} label="Contatos na base" value="186" delta="Demonstração" icon="users" />
        <Kpi engine={engine} label="Campanhas preparadas" value={String(campaigns.length)} delta="Neste navegador" icon="send" tone="green" />
        <Kpi engine={engine} label="Descadastros" value="04" delta="Exemplo de controle LGPD" icon="shield-check" tone="yellow" />
      </div>
      <div className="grid xl:grid-cols-[.8fr_1.2fr] gap-5 mt-5">
        <div className="panel">
          <h2 className="panel-title">Segmentar público</h2><p className="panel-subtitle mb-5">Filtros propostos no documento do cliente.</p>
          <form data-form="crm-segment" className="space-y-4">
            <Choice label="Segmento" name="segment" options={SEGMENTS} value={segment} />
            <Choice label="Loja" name="store" options={engine.stores.map((store) => store.name)} value={engine.currentStoreName()} />
            <Choice label="Período" name="period" options={['Bimestre atual', 'Últimos 30 dias', 'Últimos 60 dias', 'Ano 2027']} />
            <Button className="w-full" type="submit">Aplicar segmentação <Icon engine={engine} name="filter" /></Button>
          </form>
          <div className="detail-side-note mt-5">A comunicação deve usar domínio oficial, modelos aprovados, link de descadastro e registro de abertura/retorno. Não há disparo real nesta demonstração.</div>
        </div>
        <div className="panel">
          <Head title="Público selecionado" sub="Exemplos de arquitetos e designers" pill={<Pill text={`${professionals.length} contatos`} kind="info" />} />
          <Table paged headers={['Profissional', 'Nível', 'Pontos', 'Atividade']} rows={professionals.map((item) => [item.name, `${item.stars} ★`, String(item.points), <Pill text={(item.stars ?? 0) >= 3 ? 'Ativo' : 'Revisar'} kind="success" />])} />
        </div>
      </div>
      <div className="grid xl:grid-cols-2 gap-5 mt-5">
        <Panel title="Modelos de comunicação">
          <div className="template-card"><span className="eyebrow">MODELO 01 · CAMPANHA</span><strong>Novidades do ecossistema G+</strong><p>Olá, {'{{nome}}'}. Confira as novidades, campanhas e oportunidades disponíveis para você no G+.</p><small>CTA: Acessar plataforma · Link de descadastro incluído.</small></div>
          <div className="template-card"><span className="eyebrow">MODELO 02 · RELACIONAMENTO</span><strong>Sentimos sua falta na rede</strong><p>Olá, {'{{nome}}'}. Faz um tempo desde sua última pontuação. Veja as lojas e oportunidades que fazem parte do G+.</p><small>Segmento: sem pontuar há 60 dias.</small></div>
        </Panel>
        <Panel title="Campanhas preparadas" sub="Histórico de comunicações criadas">
          {campaigns.length
            ? <Table headers={['Campanha', 'Público', 'Canais', 'Status']} rows={campaigns.map((item) => [item.name, item.audience, (item.channels ?? []).join(' · '), <StatusChip status={item.status} />])} />
            : <EmptyState engine={engine} title="Nenhuma comunicação preparada" copy="Use os filtros e crie uma comunicação de demonstração." />}
        </Panel>
      </div>
      <div className="panel mt-5">
        <Head title="Relatório de abertura e retorno" sub="Indicadores fictícios para demonstrar acompanhamento de comunicação." />
        <Table headers={['Campanha', 'Entregues', 'Aberturas', 'Cliques / retorno', 'Descadastros']} rows={[['Novidades do G+', '148', '62%', '18%', '02'], ['Sentimos sua falta', '36', '41%', '09%', '01']]} />
        <div className="detail-side-note mt-4">Em produção, incluir link de descadastro, lista de supressão, registro de consentimento e métricas fornecidas pelo serviço de e-mail.</div>
      </div>
    </>
  );
}

function Reports({ engine }: ScreenProps) {
  const modules = [['Perfis e cadastros ativos', '186'], ['Lojas com vitrine publicada', '24'], ['Cupons validados', '56'], ['Participação em eventos', '72'], ['Respostas NPS', '42']];
  return (
    <>
      <PageHeading title="Relatórios e indicadores" subtitle="Visão consolidada de descoberta, relacionamento, campanhas e reconhecimento." />
      <div className="grid md:grid-cols-4 gap-4">
        <Kpi engine={engine} label="Visualizações" value="12.480" delta="Exemplo de tráfego" icon="eye" />
        <Kpi engine={engine} label="Contatos" value="386" delta="Leads gerados" icon="users" tone="green" />
        <Kpi engine={engine} label="Solicitações" value="148" delta="Pedidos registrados" icon="send" tone="yellow" />
        <Kpi engine={engine} label="Conversões declaradas" value="42" delta="Não equivale a receita auditada" icon="trending-up" tone="plum" />
      </div>
      <div className="grid xl:grid-cols-2 gap-5 mt-5">
        <ChartPanel title="Evolução de oportunidades" />
        <Panel title="Indicadores por módulo"><div className="funnel-list">{modules.map(([label, value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div></Panel>
      </div>
      <div className="panel mt-5">
        <Head title="Exportação de relatórios" sub="Dados demonstrativos, sem conexão com o CRM real." />
        <div className="flex flex-wrap gap-2">
          {[['export-stores', 'Lojas CSV'], ['export-points', 'Pontuação CSV'], ['export-redemptions', 'Resgates CSV'], ['export-leads', 'Leads CSV']].map(([name, label]) => <Action key={name} name={name} className="pill-btn pill-outline">{label} <Icon engine={engine} name="download" /></Action>)}
        </div>
      </div>
    </>
  );
}

const MIGRATION_STEPS = [['Inventário do CRM legado', 'Listar tabelas, campos, período coberto e volume de registros.'], ['Dicionário de dados', 'Documentar campos e regras históricas de pontuação.'], ['Exportação de segurança', 'Guardar cópia completa em formato aberto sob controle do G+.'], ['Integração ou migração', 'Definir leitura da base atual ou migração controlada.'], ['Conferência e reconciliação', 'Comparar saldos e históricos antes da publicação.']];

function Migration({ engine }: ScreenProps) {
  const steps = engine.state.migrationSteps ?? [false, false, false, false, false];
  return (
    <>
      <PageHeading title="CRM legado e migração" subtitle="Preserve o histórico de arquitetos, lojas, compras, pontuação, prêmios e eventos." />
      <Alert engine={engine} icon="database" title="Dependência crítica de dados." text="O documento do cliente descreve um CRM operado há mais de 20 anos. Acesso, titularidade, exportação, direitos e autorização precisam ser confirmados antes de qualquer integração ou migração." />
      <div className="grid xl:grid-cols-[1fr_.75fr] gap-5 mt-5">
        <div className="panel">
          <Head title="Plano de integração em cinco passos" sub="Marque o progresso da preparação (estado local do protótipo)." pill={<Pill text={`${steps.filter(Boolean).length}/5`} kind="info" />} />
          <div className="migration-steps">
            {MIGRATION_STEPS.map(([title, text], index) => (
              <label className={`migration-step${steps[index] ? ' done' : ''}`} key={title}>
                <Checkbox checked={Boolean(steps[index])} onCheckedChange={(value) => setMigrationStep(engine, index, value === true)} />
                <span className="migration-num">0{index + 1}</span><div><strong>{title}</strong><small>{text}</small></div>
                <Icon engine={engine} name={steps[index] ? 'check-circle' : 'circle'} className={steps[index] ? 'text-emerald-600' : 'text-gray-300'} />
              </label>
            ))}
          </div>
          <Action name="download-crm-template" className="pill-btn pill-outline mt-5">Baixar modelo de inventário CSV <Icon engine={engine} name="download" /></Action>
        </div>
        <div className="space-y-5">
          <Panel title="Ativos e controles"><Checks items={[['Backup automático mensal', 'A definir', 'warning'], ['Banco sob conta do G+', 'A confirmar', 'warning'], ['Acesso administrativo da direção', 'A confirmar', 'warning'], ['Base legal para dados legados', 'Revisar', 'warning'], ['Novos termos e consentimentos', 'Estruturar', 'info']]} /></Panel>
          <Panel title="Importação demonstrativa" sub="Selecione um arquivo CSV para registrar a etapa (o conteúdo não é enviado a servidor).">
            <form data-form="import-crm" className="space-y-3"><Input type="file" name="file" accept=".csv,.xlsx,.xls" aria-label="Arquivo do CRM" /><Button type="submit">Registrar arquivo selecionado</Button></form>
          </Panel>
        </div>
      </div>
      <div className="panel mt-5">
        <h2 className="panel-title">Aplicativo legado Grupo G+</h2><p className="panel-subtitle">A investigação complementar identificou aplicativo existente para iOS e Android. A integração ou coexistência com a nova plataforma precisa ser decidida.</p>
        <div className="flex flex-wrap gap-3 mt-4">
          <Button asChild variant="outline"><a target="_blank" rel="noopener" href="https://apps.apple.com/br/app/grupo-g/id1535064320">App Store <Icon engine={engine} name="external-link" /></a></Button>
          <Button asChild variant="outline"><a target="_blank" rel="noopener" href="https://play.google.com/store/apps/details?id=br.com.grupogmais">Google Play <Icon engine={engine} name="external-link" /></a></Button>
        </div>
      </div>
      <div className="detail-side-note mt-5">A importação real precisa ser idempotente, autorizada, com trilha de auditoria e conferência amostral de saldos. Não importar dados pessoais reais neste protótipo.</div>
    </>
  );
}

const money = (value: number) => value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const yesNo = (value: boolean | null | undefined) => (value === true ? 'Sim' : value === false ? 'Não' : 'A definir');

function Governance({ engine }: ScreenProps) {
  const rules = engine.state.governance ?? engine.defaultGovernance;
  const total = Number(rules.budget) || 0;
  const totalPoints = engine.baseStores.reduce((sum, store) => sum + store.points, 0);
  const shares = engine.baseStores.slice(0, 8).map((store) => ({ name: store.name, value: rules.rateioMethod === 'equal' ? total / 24 : (total * store.points) / totalPoints }));
  const method = rules.rateioMethod === 'equal' ? 'Rateio igual por loja' : rules.rateioMethod === 'proportional' ? 'Proporcional aos pontos gerados' : 'Aguardando definição da direção';
  const options = [['pending', 'Ainda não definido', 'Manter a decisão pendente até aprovação da direção.'], ['equal', 'Valor igual por loja', 'Divide o orçamento total entre as 24 lojas.'], ['proportional', 'Proporcional à pontuação', 'Quem gerou mais pontos assume uma parcela maior.']];
  return (
    <>
      <PageHeading title="Rateio, premiações e decisões" subtitle="Centralize as regras financeiras e operacionais que precisam de aprovação antes de ativar o Jogo G+." />
      <Alert engine={engine} icon="scale" title="Decisão não definida nas fontes." text="O documento do cliente apresenta duas alternativas de rateio: valor igual por loja ou proporcional à pontuação gerada no ano. O critério final precisa ser aprovado pela direção antes de qualquer cobrança." />
      <div className="grid xl:grid-cols-[.95fr_1.05fr] gap-5 mt-5">
        <form className="panel space-y-4" data-form="governance">
          <div><h2 className="display text-2xl text-gplus-plum mt-2">Simular rateio</h2><p className="panel-subtitle">Valores e pontos abaixo são apenas exemplos para testar a interface.</p></div>
          <RadioGroup name="rateioMethod" defaultValue={options.some(([value]) => value === rules.rateioMethod) ? rules.rateioMethod : undefined} aria-label="Modelo de custeio" className="space-y-4">{options.map(([value, title, text]) => <label className="radio-card" key={value}><RadioGroupItem value={value} /><span><strong>{title}</strong><small>{text}</small></span></label>)}</RadioGroup>
          <div><Label htmlFor="budget">Orçamento total a ratear (R$)</Label><Input id="budget" name="budget" type="number" placeholder="Ex.: 24000" defaultValue={rules.budget ?? ''} /></div>
          <div><Label htmlFor="awardCap">Teto da peça autoral / prêmio de 5 estrelas</Label><Input id="awardCap" name="awardCap" placeholder="A definir pela direção" defaultValue={rules.awardCap ?? ''} /></div>
          <Choice label="Alternativa se o profissional não puder viajar" name="annualTripAlternative" options={['A definir', 'Não haverá alternativa em dinheiro', 'Prêmio substituto a definir', 'Converter em valor, sujeito à aprovação']} value={rules.annualTripAlternative || 'A definir'} />
          <Choice label="Validação jurídica" name="legalReview" options={['Pendente', 'Em análise', 'Aprovada', 'Não aprovada']} value={rules.legalReview || 'Pendente'} />
          <div className="form-grid">
            <Choice label="Oca Paisagismo conta como loja?" name="includeOca" options={['A definir', 'Sim', 'Não']} value={yesNo(rules.includeOca)} />
            <Choice label="Lasso Construções conta como loja?" name="includeLasso" options={['A definir', 'Sim', 'Não']} value={yesNo(rules.includeLasso)} />
          </div>
          <Button type="submit">Salvar premissas e simular <Icon engine={engine} name="calculator" /></Button>
        </form>
        <div className="space-y-5">
          <Panel title="Prévia do rateio" sub="Com base em pontos fictícios por loja">
            <div className="rateio-summary"><span>Modelo selecionado</span><strong>{method}</strong><span>Orçamento informado</span><strong>{total ? money(total) : 'Aguardando valor'}</strong><span>Base de cálculo</span><strong>{rules.rateioMethod === 'equal' ? '24 lojas (base histórica)' : 'Pontos demonstrativos por loja'}</strong></div>
            {total && rules.rateioMethod !== 'pending'
              ? <div className="rateio-table">{shares.map((share) => <div key={share.name}><span>{share.name}</span><strong>{money(share.value)}</strong></div>)}<small>Exibindo 8 de 24 lojas. A prévia não gera cobrança.</small></div>
              : <div className="empty-panel">{rules.rateioMethod === 'pending' ? 'Escolha uma alternativa de rateio para simular a distribuição.' : 'Informe um orçamento para visualizar a distribuição demonstrativa.'}</div>}
          </Panel>
          <Panel title="Pontos de decisão em aberto"><Checks items={[['Critério de rateio', 'Aprovação pendente', 'warning'], ['Oca e Lasso contam como lojas?', 'Definir', 'warning'], ['Teto do prêmio de 5 estrelas', 'Definir', 'warning'], ['Viagem ou alternativa em dinheiro', 'Definir', 'warning'], ['Regras e legalidade de sorteios', 'Revisão jurídica', 'warning'], ['Estimativa de elegíveis para 4 e 5 estrelas', 'Calcular', 'warning']]} /></Panel>
        </div>
      </div>
      <div className="panel mt-5">
        <h2 className="panel-title">Premiações descritas no documento do cliente</h2>
        <div className="award-grid">
          {[['1–2 ★', 'Benefícios no Clube de Parceiros', 'Exemplos: café, vantagens adicionais e selo.'], ['3 ★', 'Reels / destaque de profissional', 'Exige autorização de uso de imagem.'], ['4 ★', 'Sorteio proposto', 'iPhone 18 / Oura Ring aparecem como opções históricas, não decisão final.'], ['5 ★', 'Peça autoral / obra de arte', 'Valor máximo ainda não definido.']].map(([level, title, text]) => <div key={level}><span>{level}</span><strong>{title}</strong><small>{text}</small></div>)}
        </div>
      </div>
      <div className="panel mt-5">
        <h2 className="panel-title">Governança dos ativos digitais</h2><p className="panel-subtitle">Checklist organizacional descrito no escopo legado do cliente.</p>
        <div className="grid md:grid-cols-2 gap-3 mt-4">
          <Checks items={[['Domínio no CNPJ do G+', 'A confirmar', 'warning'], ['E-mails profissionais no domínio', 'A confirmar', 'warning'], ['Contas Apple Developer e Google Play em nome do G+', 'A confirmar', 'warning']]} />
          <Checks items={[['Código-fonte e repositório sob titularidade do G+', 'Contratual', 'warning'], ['Hospedagem, banco e backups sob controle do G+', 'A confirmar', 'warning'], ['Busca e registro da marca G+ no INPI', 'A avaliar', 'warning']]} />
        </div>
      </div>
    </>
  );
}

const EVOLUTIONS: [slug: string, title: string, icon: string, short: string, name: string, copy: string, detail: string][] = [
  ['ia-visual', 'IA Visual', 'image', 'Inspiração e estudo visual', 'IA Visual', 'Ferramentas inteligentes de inspiração, referência e estudo visual.', 'A evolução pode permitir que profissionais e clientes explorem referências, materiais e combinações visuais, com limites de uso, privacidade e custos definidos.'],
  ['impacto', 'G+ Impact', 'leaf', 'Iniciativas e métricas de impacto', 'G+ Impact', 'Iniciativas sociais e ambientais com comprovação e métricas.', 'Área para acompanhar ações de impacto, parceiros, indicadores, evidências e resultados públicos validados.'],
  ['revista', 'Revista G+', 'book-open', 'Conteúdo editorial e edições', 'Revista G+', 'Conteúdo editorial, tendências, entrevistas e projetos.', 'Estrutura editorial completa, com edições, matérias, autores, categorias e distribuição de conteúdo.'],
  ['partner', 'G+ Partner ampliado', 'wallet', 'Carteira e vantagens avançadas', 'G+ Partner ampliado', 'Carteira de vantagens e relacionamento com parceiros.', 'Evolução da carteira, níveis, vouchers avançados, limites mensais, histórico de utilização e expansão da rede de parceiros.'],
  ['automacoes', 'Automações', 'workflow', 'Jornadas e gatilhos de CRM', 'Automações de CRM', 'Gatilhos, segmentações e jornadas de relacionamento.', 'Automação de comunicações por comportamento, inatividade, aniversário, eventos, pontuação e oportunidades.'],
  ['bi', 'BI avançado', 'chart-no-axes-combined', 'Análise e indicadores', 'BI avançado', 'Indicadores, análises e painéis estratégicos.', 'Camada analítica avançada com segmentações, séries históricas, comparação de períodos e indicadores de valor do ecossistema.'],
  ['cashback-chat', 'Cashback e chat', 'messages-square', 'Experiências avançadas', 'Cashback e chat em tempo real', 'Experiências avançadas de relacionamento e benefícios.', 'Cashback financeiro, saldo, regras, conciliação e conversas em tempo real foram citados como fase posterior e exigem decisões específicas.'],
  ['app', 'Aplicativo nativo', 'smartphone', 'Experiência mobile', 'Aplicativo nativo', 'Experiência mobile para iOS e Android.', 'Aplicativo nativo ou novos canais dependem de priorização, estratégia de distribuição, contas de desenvolvedor e integrações.'],
];

const ROADMAP: [string, string][] = [['Portal público, diretório e páginas das 24 lojas', 'MVP'], ['Perfis e portfólios profissionais', 'MVP'], ['Conta do cliente e Meu Projeto G+', 'MVP'], ['Solicitações, aceite, mensagens e propostas básicas', 'MVP'], ['Painel comercial, leads e campanhas simples', 'MVP'], ['Administração, permissões e indicadores iniciais', 'MVP'], ['Gamificação inicial para arquitetos e lojistas', 'MVP · regras a validar'], ['Cupons e benefícios com validação básica', 'MVP · recorte aprovado'], ['Gamificação avançada, sorteios e premiações ampliadas', 'Pós-lançamento'], ['Clube G+ Partner ampliado e carteiras de vantagens', 'Pós-lançamento'], ['Revista G+ completa e eventos avançados', 'Pós-lançamento'], ['G+ Impact e iniciativas socioambientais', 'Pós-lançamento'], ['IA Visual e simulador avançado', 'Pós-lançamento'], ['Automações de CRM e BI avançado', 'Pós-lançamento'], ['Cashback financeiro e chat em tempo real', 'Pós-lançamento'], ['Aplicativo nativo e novas integrações', 'A decidir']];

const SPRINTS = [['S1', '09–15/11', 'Kickoff, diagnóstico, CRM e requisitos', 'Ata, backlog e mapa de dados'], ['S2', '16–22/11', 'UX, design system e protótipos', 'Fluxos e telas aprovadas · Marco 1'], ['S3', '23–29/11', 'Autenticação, perfis, portal e diretório', 'Navegação funcional com mocks'], ['S4', '30/11–06/12', 'Lojas, profissionais e painel base', 'Demonstração 01'], ['S5', '07–13/12', 'Projetos, briefing e solicitações', 'Pedido criado e recebido'], ['S6', '14–20/12', 'CRM, chat e campanhas', 'Protótipo aprovado'], ['S7', '21–27/12', 'APIs, integrações e dados', 'Integração incremental'], ['S8', '28/12–03/01', 'Fluxos integrados e testes internos', 'Jornada comercial ponta a ponta · Marco 2'], ['S9', '04–10/01', 'Fechamento do MVP, QA e permissões', 'Correções e segurança'], ['S10', '11–17/01', 'Piloto com usuários reais', 'Lojas, profissionais e clientes selecionados'], ['S11', '18–24/01', 'Homologação e treinamento', 'Dados reconciliados e aceite'], ['S12', '25–31/01', 'Go-live controlado', 'Publicação, monitoramento e operação assistida']];

function Roadmap({ engine }: ScreenProps) {
  const roles = [['Direção / PM', 'Kickoff, prioridades, ritos e aprovações'], ['UX/UI + Produto', 'Jornadas, protótipos e design system'], ['Frontend', 'Telas responsivas e integração de interfaces'], ['Backend', 'APIs, banco, autenticação e regras'], ['QA + homologação', 'Testes, permissões e correções'], ['DevOps + dados', 'Deploy, backups, observabilidade e migração']];
  return (
    <>
      <PageHeading title="Roadmap do produto" subtitle="Visualize o que compõe a primeira versão comercial e o que permanece como evolução." />
      <Alert engine={engine} icon="route" title="O lançamento inicial não significa liberar todo o ecossistema avançado." text="O recorte de MVP do PPT do Edmundo prioriza a jornada comercial ponta a ponta. Evoluções exigem priorização e decisão de prazo, custo e risco." />
      <div className="panel mt-5"><Table headers={['Capacidade', 'Fase']} rows={ROADMAP.map(([name, phase]) => [name, <Pill text={phase} kind={phase.startsWith('MVP') ? 'success' : phase === 'A decidir' ? 'warning' : 'info'} />])} /></div>
      <div className="panel mt-5">
        <Head title="Pré-visualizações da evolução" sub="Estruturas desenhadas para orientar as próximas fases, sem ativar recursos fora do MVP." />
        <div className="grid md:grid-cols-3 gap-3">
          {EVOLUTIONS.map(([slug, title, icon, short]) => <a className="roadmap-preview-card" key={slug} href={appHref(`/evolucao/${slug}`)}><span><Icon engine={engine} name={icon} /></span><strong>{title}</strong><small>{short}</small><em>Ver prévia <Icon engine={engine} name="arrow-up-right" /></em></a>)}
        </div>
      </div>
      <div className="panel mt-5">
        <Head title="Calendário de referência · 12 sprints" sub="Datas transcritas do PPT executivo; confirmar linha de base e divergências com a ata do projeto." pill={<Pill text="Go-live previsto · 31/01/2027" kind="info" />} />
        <Table headers={['Sprint', 'Período', 'Foco', 'Marco / resultado']} rows={SPRINTS} />
      </div>
      <div className="panel mt-5">
        <Head title="Equipe e rito de execução" sub="Responsabilidades indicadas na proposta executiva." />
        <div className="grid md:grid-cols-3 gap-3">{roles.map(([name, text]) => <div className="team-role-card" key={name}><strong>{name}</strong><small>{text}</small></div>)}</div>
        <div className="detail-side-note mt-4">Rito indicado: reunião semanal, demonstração quinzenal, backlog priorizado e aceite por marco.</div>
      </div>
      <div className="detail-side-note mt-5">A proposta comercial descreve MVP utilizável até 31/01/2027, com portal, perfis, jornada do cliente, relacionamento, painéis por agente, campanhas/benefícios, indicadores, implantação e suporte assistido. O cronograma é referência documental, não comprovação de execução de cada sprint.</div>
    </>
  );
}

function Monetization({ engine }: ScreenProps) {
  const models = [['Associação', 'Acesso de lojas e serviços básicos.', 'Base de relacionamento e presença no ecossistema.', 'store'], ['Planos G+ Business', 'CRM e relatórios avançados.', 'Ferramentas de gestão e inteligência para empresas.', 'chart-no-axes-combined'], ['Publicidade', 'Campanhas e patrocínios identificados.', 'Visibilidade comercial com transparência de patrocinador.', 'megaphone'], ['Benefícios', 'Parceiros e mídia do clube.', 'Vantagens e experiências para os participantes.', 'gift'], ['Conteúdo e eventos', 'Capacitação e experiências.', 'Conteúdo editorial, agenda e encontros da comunidade.', 'calendar-days'], ['Expansão futura', 'Licenciamento e serviços opcionais.', 'Possibilidade de ampliar o modelo após validar a operação.', 'network']];
  const agents = [['Lojista', 'Vitrine, leads, CRM, campanhas e relatórios.'], ['Profissional', 'Portfólio, oportunidades, benefícios e reconhecimento.'], ['Cliente final', 'Descoberta, projeto, propostas e acompanhamento.'], ['Parceiro', 'Divulgação de vantagens e controle de resgates.'], ['G+', 'Governança, dados agregados, mídia e sustentabilidade do ecossistema.']];
  return (
    <>
      <PageHeading title="Modelo econômico G+" subtitle="Estruture fontes de receita e valor por agente sem inventar preços, taxas ou comissões." />
      <Alert engine={engine} icon="coins" title="Modelo em planejamento, não precificado." text="O PPT apresenta fontes de receita diversificadas para reduzir a dependência exclusiva do rateio dos lojistas e demonstrar valor por agente. Valores, planos, regras fiscais e cobrança ainda precisam de decisão." />
      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4 mt-5">
        {models.map(([name, short, detail, icon]) => <article className="monetization-card card-glow" key={name}><span><Icon engine={engine} name={icon} /></span><h3>{name}</h3><strong>{short}</strong><p>{detail}</p><small>{name === 'Expansão futura' ? 'Fase posterior' : 'Possibilidade prevista no PPT'}</small></article>)}
      </div>
      <div className="grid xl:grid-cols-2 gap-5 mt-5">
        <Panel title="Valor por agente">{agents.map(([name, text]) => <div className="value-agent-row" key={name}><strong>{name}</strong><span>{text}</span></div>)}</Panel>
        <Panel title="Decisões comerciais pendentes"><Checks items={[['Mensalidade / associação', 'A definir', 'warning'], ['Planos G+ Business e limites', 'A definir', 'warning'], ['Publicidade e patrocínios', 'Política a definir', 'warning'], ['Taxas, comissão ou cobrança por lead', 'Não presumir', 'danger'], ['Tributação, contrato e faturamento', 'Validar', 'warning'], ['Modelo de rateio e premiação', 'Aprovação pendente', 'warning']]} /></Panel>
      </div>
      <div className="detail-side-note mt-5">O G+ não deve apresentar comissão automática sobre vendas ou contratação intermediada no MVP. A negociação entre cliente, profissional e loja acontece diretamente entre as partes.</div>
    </>
  );
}

function Audit({ engine }: ScreenProps) {
  return (
    <>
      <PageHeading title="Auditoria e governança" subtitle="Histórico demonstrativo de ações administrativas, aprovações e alterações." />
      <div className="panel"><Table paged headers={['Data e hora', 'Responsável', 'Ação', 'Área', 'Registro']} rows={engine.state.audit.map((item) => [item.date, item.actor, item.action, item.area, item.id])} /></div>
    </>
  );
}

function Settings({ engine }: ScreenProps) {
  return (
    <>
      <PageHeading title="Configurações da plataforma" subtitle="Parâmetros gerais, privacidade, acessos e notificações." />
      <div className="grid xl:grid-cols-2 gap-5">
        <ProfileForm engine={engine} type="admin-settings" submitLabel="Salvar configurações"
          header={<h2 className="panel-title">Dados institucionais</h2>}
          fields={[{ name: 'platform', label: 'Nome da plataforma', value: 'G+ Ecossistema', required: true }, { name: 'city', label: 'Cidade principal', value: 'Belém · PA' }, { name: 'email', label: 'E-mail de contato', placeholder: 'contato@...', value: 'A confirmar' }]} />
        <Panel title="Governança e privacidade">
          <div className="checklist-rows">{['Revisão de campanhas antes da publicação', 'Registro de ações administrativas', 'Consentimento para dados e comunicações', 'Notificações transacionais', 'Descadastro de comunicação promocional'].map((label) => <label key={label}>{label} <Checkbox defaultChecked /></label>)}</div>
          <div className="detail-side-note mt-5">Políticas finais, prazos de retenção e bases legais devem ser aprovados pelo controlador dos dados.</div>
          <Action name="reset-demo" className="pill-btn pill-danger w-full mt-5">Restaurar dados iniciais do protótipo</Action>
        </Panel>
      </div>
    </>
  );
}

function Privacy({ engine }: ScreenProps) {
  const requests = engine.state.privacyRequests;
  return (
    <>
      <PageHeading title="Privacidade e solicitações" subtitle="Acompanhe consentimentos, pedidos de titulares e prazos de atendimento." />
      <div className="grid md:grid-cols-3 gap-4">
        <Kpi engine={engine} label="Solicitações recebidas" value={String(requests.length)} delta="Pedidos registrados" icon="file-lock" />
        <Kpi engine={engine} label="Em atendimento" value={String(requests.filter((item) => item.status === 'Em atendimento').length)} delta="Aguardando análise" icon="clock" tone="yellow" />
        <Kpi engine={engine} label="Concluídas" value={String(requests.filter((item) => item.status === 'Concluída').length)} delta="Registro demonstrativo" icon="check-circle" tone="green" />
      </div>
      <div className="panel mt-5">
        {requests.length
          ? <Table headers={['Protocolo', 'Solicitante', 'Tipo', 'Data', 'Status', 'Ação']} rows={requests.map((item) => [item.id, item.user, item.kind, item.date, <StatusChip status={item.status} />, item.status !== 'Concluída' ? <Action name="resolve-privacy-request" id={item.id}>Atualizar status</Action> : '—'])} />
          : <EmptyState engine={engine} title="Nenhuma solicitação" copy="Os pedidos de titulares aparecerão aqui." />}
      </div>
      <div className="detail-side-note mt-5">Em produção, registrar identidade do solicitante, confirmação, base legal, prazo de atendimento, evidências e trilha de auditoria. A tela não executa exclusão real de dados.</div>
    </>
  );
}

function Support({ engine }: ScreenProps) {
  return (
    <>
      <PageHeading title="Solicitações de suporte" subtitle="Mensagens recebidas no formulário local do portal." />
      <Panel title="Caixa de entrada" sub="Sem envio de e-mail externo">
        <Table headers={['Protocolo', 'Pessoa', 'Assunto', 'Mensagem', 'Status', 'Ação']} empty="Nenhuma mensagem registrada." rows={(engine.state.supportRequests ?? []).map((item) => [item.id, item.name, item.subject, item.message, <StatusChip status={item.status} />, <Action name="pg-support-status" id={item.id} className="pill-btn pill-outline">{item.status === 'Recebida' ? 'Atender' : 'Concluir'}</Action>])} />
      </Panel>
    </>
  );
}

const screens = {
  leads: ({ engine }: ScreenProps) => <Crm engine={engine} role="admin" />,
  suporte: Support, privacidade: Privacy, usuarios: Users, aprovacoes: Approvals, empresas: Companies, profissionais: Professionals, conteudo: Content, roadmap: Roadmap,
  monetizacao: Monetization, banners: Banners, campanhas: Campaigns, cupons: Coupons, pontuacao: Points, jogo: Game, eventos: Events, pesquisas: Surveys,
  colaboradores: Employees, parceiros: Partners, crm: Communication, relatorios: Reports, migracao: Migration, governanca: Governance, auditoria: Audit, configuracoes: Settings,
};

export default function AdminPanel({ ready }: { ready: boolean }) {
  return <RolePanel ready={ready} role="admin" screens={screens} home={Home} />;
}

/** Prévias pós-lançamento, abertas a partir do roadmap. */
export function EvolutionPanel({ ready }: { ready: boolean }) {
  const engine = useEngine(ready);
  const { pathname } = useLocation();
  if (!engine) return <p role="status">Carregando…</p>;
  const [slug, , icon, , title, copy, detail] = EVOLUTIONS.find((item) => item[0] === pathname.split('/')[2]) ?? EVOLUTIONS[0];
  return (
    <DashboardShell engine={engine} role="admin" path="/painel/admin/roadmap">
      <PageHeading title={title} subtitle={copy} action={<Button asChild variant="outline"><a href={appHref('/painel/admin/roadmap')}>Voltar ao roadmap</a></Button>} />
      <div className="postlaunch-hero"><div><h2>{title}</h2><p>{detail}</p><Pill text="Fora do MVP inicial" kind="info" /></div><span className="postlaunch-icon"><Icon engine={engine} name={icon} className="w-12 h-12" /></span></div>
      <div className="grid xl:grid-cols-2 gap-5 mt-5">
        <div className="panel"><h2 className="panel-title">Estrutura prevista</h2><Checks items={[['Experiência e interface dedicadas', 'Planejada', 'info'], ['Regras e permissões', 'A especificar', 'warning'], ['Integrações e dados', 'A especificar', 'warning'], ['Custos, limites e operação', 'A estimar', 'warning'], ['Homologação e aceite', 'Fase futura', 'neutral']]} /></div>
        <div className="panel"><h2 className="panel-title">Prévia de experiência</h2><div className="postlaunch-preview"><span><Icon engine={engine} name={icon} className="w-8 h-8" /></span><strong>{title}</strong><p>{detail}</p><Action name="postlaunch-preview" id={slug} className="pill-btn pill-outline">Testar interação demonstrativa</Action></div></div>
      </div>
      <div className="detail-side-note mt-5">Esta tela demonstra a direção de produto, mas não representa uma funcionalidade contratada para o MVP. A ativação exige decisão registrada, impacto em prazo/custo/risco e definição de requisitos.</div>
    </DashboardShell>
  );
}
