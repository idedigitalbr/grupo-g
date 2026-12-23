/* eslint-disable @typescript-eslint/no-explicit-any -- registros do banco e do portfólio, sem esquema fixo */
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useState, type FormEvent, type ReactNode } from 'react';
import GSelect from '../components/GSelect';
import { LoadMoreButton, useLoadMore } from '../pages/LoadMore';
import { assetUrl } from '../pages/useDemoData';
import Messages from './Messages';
import ProfileForm from './ProfileForm';
import RolePanel, { type ScreenProps } from './RolePanel';
import { ChartPanel, Crm, Progress } from './shared';
import { EmptyState, Icon, Kpi, PageHeading, Panel, Pill, QuickLink, StatusChip, Table } from './ui';
import { Navigate } from 'react-router-dom';
import { appHref, panelPath } from '@/lib/routes';
import { projectsOf, useOwnProfessional } from '../api/ownProfile';
import PortfolioDialog from './PortfolioDialog';
import ProfessionalProfileEditor from './ProfessionalProfileEditor';

const ME = 'Marina Cavalcante';

function Home({ engine }: ScreenProps) {
  return (
    <>
      <PageHeading title="Olá, Marina. Vamos movimentar sua rede?" subtitle="Acompanhe oportunidades, reputação, pontos e relacionamento G+." action={<Button asChild><a href={appHref('/painel/profissional/crm?aba=oportunidades')}>Ver oportunidades <Icon engine={engine} name="arrow-up-right" /></a></Button>} />
      <div className="grid md:grid-cols-4 gap-4">
        <Kpi engine={engine} label="Novas oportunidades" value="08" delta="3 recebidas hoje" icon="inbox" />
        <Kpi engine={engine} label="Em negociação" value="05" delta="Projetos em andamento" icon="messages-square" tone="green" />
        <Kpi engine={engine} label="Pontos demonstrativos" value="2.840" delta="Saldo da campanha 2027" icon="award" tone="yellow" />
        <Kpi engine={engine} label="Nível demonstrativo" value="3 estrelas" delta="Regras oficiais pendentes" icon="star" tone="plum" />
      </div>
      <div className="grid xl:grid-cols-[1.15fr_.85fr] gap-5 mt-5">
        <div className="space-y-5">
          <Panel title="Oportunidades recentes" sub="Pedidos que podem combinar com seu perfil" action={<Button asChild variant="outline"><a href={appHref('/painel/profissional/crm?aba=oportunidades')}>Ver todas</a></Button>}>
            <div className="opportunity-list">
              {engine.state.opportunities.slice(0, 3).map((item) => (
                <div className="opportunity-row" key={item.id}>
                  <div className="opportunity-symbol"><Icon engine={engine} name="briefcase-business" /></div>
                  <div className="flex-1"><strong>{item.title}</strong><small>{item.client} · {item.location}</small><small>Faixa de investimento: {item.budget}</small></div>
                  <StatusChip status={item.status} />
                </div>
              ))}
            </div>
          </Panel>
          <ChartPanel title="Sua atividade no G+" sub="Indicadores demonstrativos de relacionamento e participação" />
        </div>
        <div className="space-y-5">
          <div className="star-summary">
            <div className="flex justify-between items-start"><div><h3>3 estrelas</h3><p>Nível de demonstração; regras oficiais pendentes.</p></div><div className="star-big">★★★</div></div>
            <div className="mt-5"><div className="flex justify-between text-xs mb-2"><span>Missões do próximo nível</span><strong>4 de 6 lojas</strong></div><Progress value={4} max={6} color="yellow" /></div>
            <a href={appHref('/painel/profissional/jogo')}>Acompanhar missões <Icon engine={engine} name="arrow-up-right" /></a>
          </div>
          <Panel title="Acesso rápido">
            <div className="quick-links">
              <QuickLink engine={engine} href="/painel/profissional/pontuacao" icon="receipt" label="Extrato de pontos" />
              <QuickLink engine={engine} href="/painel/profissional/beneficios" icon="gift" label="Clube de Parceiros" />
              <QuickLink engine={engine} href="/painel/profissional/eventos" icon="calendar-days" label="Agenda de eventos" />
              <QuickLink engine={engine} href="/painel/profissional/selo" icon="badge-check" label="Meu selo digital" />
            </div>
          </Panel>
        </div>
      </div>
    </>
  );
}

/** Quanto do perfil público já está preenchido (só com conta real). */
function completeness(record: Record<string, any>, projects: number): { percent: number; missing: string[] } {
  const checks: [string, boolean][] = [
    ['Foto', !!record.img], ['Foto de capa', !!record.cover], ['Texto sobre você', String(record.description ?? '').length >= 40], ['Especialidades', !!record.specialty],
    ['Cidade', !!record.place], ['Telefone ou WhatsApp', !!record.phone], ['Instagram', !!record.instagram], ['Registro profissional', !!record.cau && !/confirmar/i.test(record.cau)], ['Pelo menos um projeto no portfólio', projects > 0],
  ];
  return { percent: Math.round((checks.filter(([, ok]) => ok).length / checks.length) * 100), missing: checks.filter(([, ok]) => !ok).map(([label]) => label) };
}

function Portfolio({ engine }: ScreenProps) {
  const own = useOwnProfessional();
  const [editing, setEditing] = useState<{ item: any | null } | null>(null);
  const professional: any = own ? own.record : engine.professionals[0];
  const items: any[] = own ? projectsOf(own.slug, engine.state.portfolioProjects ?? []) : engine.state.portfolioProjects ?? [];
  const percent = own ? completeness(own.record, items.length).percent : 82;
  const active = engine.state.portfolioFilter || 'Todos';
  const visible = active === 'Todos' ? items : items.filter((item) => item.category === active);
  const pager = useLoadMore(visible, active);
 const add = own
    ? <Button type="button" onClick={() => setEditing({ item: null })}>Adicionar projeto <Icon engine={engine} name="plus" /></Button>
    : <Button type="button" data-action="add-portfolio">Adicionar projeto <Icon engine={engine} name="plus" /></Button>;
  return (
    <>
      {own && editing && <PortfolioDialog slug={own.slug} item={editing.item} onClose={() => setEditing(null)} />}
      <PageHeading title="Meu portfólio" subtitle="Apresente projetos, especialidades e repertório." action={add} />
      <section className="portfolio-hero">
        <img className="portfolio-avatar" src={assetUrl(professional.img)} alt={`Retrato de ${professional.name}`} />
        <div className="portfolio-hero-copy">
          
          <h2>{professional.name}</h2>
          <p className="portfolio-role">{professional.role} · {professional.place}</p>
          <p className="portfolio-bio">{own ? professional.description : 'Projetos de arquitetura e interiores com foco em funcionalidade, identidade e escolhas atemporais. Atendimento residencial, comercial e consultoria.'}</p>
          <div className="portfolio-tags">{(own ? String(professional.specialty ?? '').split(/\s*,\s*/).filter(Boolean) : ['Interiores', 'Residencial', 'Comercial']).map((tag: string) => <span className="chip" key={tag}>{tag}</span>)}</div>
          <div className="portfolio-stats"><span><b>{items.length}</b> projetos publicados</span><span><b>{professional.stars ?? 0} ★</b> nível G+</span><span><b>{(professional.points ?? 0).toLocaleString('pt-BR')}</b> pontos</span></div>
        </div>
        <div className="portfolio-score">
          <strong>{percent}%</strong><span>perfil completo</span>
          <Progress value={percent} max={100} color="yellow" />
          <a className="text-link" href={appHref('/painel/profissional/perfil')}>Completar perfil</a>
        </div>
      </section>
      <div className="portfolio-toolbar">
        <div className="portfolio-filters">
          {['Todos', ...new Set(items.map((item) => item.category))].map((category) => (
            <Button variant="bare" type="button" key={category} className={`portfolio-filter${category === active ? ' active' : ''}`} data-action="portfolio-filter" data-id={category}>{category}</Button>
          ))}
        </div>
      </div>
      <div className="portfolio-grid">
        {pager.shown.map((item) => (
          <article className="portfolio-card card-glow" key={item.id}>
            <div className="portfolio-media"><img src={assetUrl(item.image)} alt={`Projeto ${item.title}`} loading="lazy" /><span className="portfolio-cat">{item.category}</span><span className="portfolio-year">{item.year || '2026'}</span></div>
            <div className="portfolio-body">
              <h3>{item.title}</h3><p>{item.description || 'Projeto demonstrativo do portfólio.'}</p>
              {engine.state.pendingDeletePortfolio === item.id ? (
                <div className="portfolio-confirm"><span>Excluir este projeto?</span><Button variant="bare" type="button" className="confirm" data-action="confirm-delete-portfolio" data-id={item.id}>Excluir</Button><Button variant="bare" type="button" className="cancel" data-action="cancel-delete-portfolio">Cancelar</Button></div>
              ) : (
                <div className="portfolio-actions">{own
                    ? <Button variant="bare" type="button" onClick={() => setEditing({ item })}><Icon engine={engine} name="pencil" className="w-3 h-3" /> Editar</Button>
                    : <Button variant="bare" type="button" data-action="edit-portfolio" data-id={item.id}><Icon engine={engine} name="pencil" className="w-3 h-3" /> Editar</Button>}<Button variant="bare" type="button" className="danger" data-action="delete-portfolio" data-id={item.id}><Icon engine={engine} name="trash-2" className="w-3 h-3" /> Excluir</Button></div>
              )}
            </div>
          </article>
        ))}
        {!visible.length && <div className="portfolio-empty"><EmptyState engine={engine} title="Nenhum projeto nesta categoria" copy="Adicione um projeto ou selecione outra categoria." action={add} /></div>}
      </div>
      {pager.hasMore && <LoadMoreButton onClick={pager.more} />}
    </>
  );
}

function Points({ engine }: ScreenProps) {
  const points = engine.state.points.filter((item) => item.professional === ME);
  const requests = engine.state.pointRequests.filter((item) => item.professional === ME);
  return (
    <>
      <PageHeading title="Minha pontuação" subtitle="Acompanhe separadamente o histórico legado e a campanha de 2027." action={<Button type="button" data-action="submit-invoice">Enviar nota / comprovante <Icon engine={engine} name="upload" /></Button>} />
      <div className="grid md:grid-cols-3 gap-4">
        <Kpi engine={engine} label="Saldo legado demonstrativo" value="1.280 pts" delta="Histórico anterior importável" icon="database" />
        <Kpi engine={engine} label="Campanha 2027" value="2.840 pts" delta="Pontos de demonstração" icon="award" tone="yellow" />
        <Kpi engine={engine} label="Lojas com pontuação" value="04 de 24" delta="Lojas distintas no exemplo" icon="store" tone="green" />
      </div>
      <div className="grid xl:grid-cols-[1fr_.8fr] gap-5 mt-5">
        <Panel title="Extrato de pontuação" sub="Registros por loja, data e status" action={<Button variant="bare" type="button" className="text-link" data-action="export-points">Exportar <Icon engine={engine} name="download" /></Button>}>
          <Table headers={['Registro', 'Loja', 'Valor informado', 'Pontos', 'Data', 'Status']} rows={points.map((item) => [item.id, engine.storeName(item.store), item.amount, <strong>{item.points}</strong>, item.date, <StatusChip status={item.status} />])} />
        </Panel>
        <div className="space-y-5">
          <Panel title="Progresso anual" sub="A meta da campanha de viagem deve ser configurada pelo G+">
            <div className="points-progress"><span>Campanha de 2027</span><strong>2.840 pts</strong><small>Meta anual: a definir no regulamento oficial.</small><div className="progress-placeholder">Meta não configurada · aguardando regulamento oficial</div><small>Não existe uma meta numérica aprovada nesta demonstração.</small></div>
          </Panel>
          <Panel title="Solicitações de pontuação" sub="Comprovantes enviados pelo profissional">
            {requests.length ? requests.map((item) => (
              <div className="activity-row" key={item.id}><div><strong>{item.id} · {engine.storeName(item.store)}</strong><small>{item.amount} · {item.file}</small></div><StatusChip status={item.status} /></div>
            )) : <EmptyState engine={engine} title="Nenhuma solicitação" copy="Envie um comprovante para iniciar uma análise." />}
          </Panel>
        </div>
      </div>
    </>
  );
}

function Game({ engine }: ScreenProps) {
  const tracks: [string, string, string, string, string, string, string][] = [
    ['plane', 'Prêmio máximo anual', '2.840 pontos', 'Período de referência: 01/01 a 31/12/2027.', 'Meta de pontuação e prêmio final: a definir no regulamento.', 'pontuacao', 'Ver extrato'],
    ['medal', 'Ranking bimestral', 'Posição #07', 'Top 10 do bimestre recebe convite para encontro. O top 3 tem benefício adicional proposto.', 'Regras, período e premiação sujeitos à aprovação.', 'ranking', 'Ver ranking'],
    ['star', 'Estrelas e missões', '3 de 5 estrelas', 'Missões cumulativas com vantagens por nível.', 'Mecânica histórica do cliente; revisão jurídica e comercial pendente.', 'beneficios', 'Ver vantagens'],
  ];
  return (
    <>
      <PageHeading title="Jogo G+" subtitle="Três trilhas independentes: pontuação anual, ranking bimestral e evolução por estrelas." />
      <div className="game-hero"><div><h2>Reconhecimento que se constrói ao longo do ano.</h2><p>Consulte missões, evolução e vantagens vinculadas à sua participação.</p></div><div className="game-stars">★★★<small>3 estrelas · demonstração</small></div></div>
      <div className="grid xl:grid-cols-3 gap-4 mt-5">
        {tracks.map(([icon, title, value, text, note, path, link]) => (
          <article className="track-card card-glow" key={title}><span><Icon engine={engine} name={icon} /></span><h3>{title}</h3><strong>{value}</strong><p>{text}</p><div className="track-note">{note}</div><a href={appHref(`/painel/profissional/${path}`)}>{link} <Icon engine={engine} name="arrow-up-right" /></a></article>
        ))}
      </div>
      <div className="panel mt-5">
        <div className="panel-head"><div><h2 className="panel-title">Missões por nível</h2><p className="panel-subtitle">Regras propostas no documento do cliente de outubro/2026 — demonstrativas e editáveis pela administração.</p></div><Pill text="Aguardando validação" kind="warning" /></div>
        <div className="mission-levels">
          {[1, 2, 3, 4, 5].map((star) => {
            const missions = engine.state.missions.filter((item) => item.star === star);
            const done = missions.filter((item) => item.progress >= item.target).length;
            return (
              <section className={`mission-level${star === 3 ? ' current' : ''}`} key={star}>
                <div className="mission-level-head"><span className="star-number">{star} ★</span><div><strong>{star} {star === 1 ? 'estrela' : 'estrelas'}</strong><small>{done} de {missions.length} missões concluídas</small></div>{star === 3 && <Pill text="Seu nível" kind="info" />}</div>
                {missions.map((item) => (
                  <div className="mission-row" key={item.title}>
                    <div className={`mission-check${item.progress >= item.target ? ' done' : ''}`}><Icon engine={engine} name={item.progress >= item.target ? 'check' : 'circle'} /></div>
                    <div className="flex-1"><strong>{item.title}</strong><small>{item.detail}</small><Progress value={item.progress} max={item.target} /><small>{item.progress} de {item.target} · {item.status}</small></div>
                    {item.kind === 'proof' && <Button type="button" variant="outline" data-action="submit-story">Enviar comprovante</Button>}
                  </div>
                ))}
              </section>
            );
          })}
        </div>
      </div>
      <div className="grid xl:grid-cols-2 gap-5 mt-5">
        <Panel title="Missões bônus do bimestre" sub="Não alteram a estrela; a regra de aceleração depende de validação">
          <div className="bonus-list">
            <div><strong>Loja nova para você</strong><small>Primeira pontuação em uma loja onde nunca pontuou.</small></div>
            <div><strong>Loja anfitriã</strong><small>Pontuar na loja que recebe o evento do bimestre.</small></div>
            <div><strong>Aniversário G+</strong><small>Pontuar no mês do próprio aniversário.</small></div>
          </div>
        </Panel>
        <Panel title="Regras e transparência">
          <ul className="plain-list"><li>Missões cumulativas no ano.</li><li>Validação automática quando baseada em pontuação ou check-in.</li><li>Comprovantes de stories exigem revisão e autorização de imagem.</li><li>Prêmios e sorteios dependem de regulamento e validação jurídica.</li><li>Não misturar pontos legados, pontos de campanha, cashback e benefícios.</li></ul>
        </Panel>
      </div>
    </>
  );
}

const RANKING = [['Ana Beatriz Lima', '4.820', '5 ★'], ['Lucas Ferreira', '4.520', '2 ★'], ['Pedro Martins', '4.180', '1 ★'], ['Camila Rocha', '3.960', '2 ★'], ['Fernanda Lima', '3.720', '3 ★'], ['Bruna Costa', '3.440', '2 ★'], [ME, '2.840', '3 ★'], ['Rafael Almeida', '2.610', '1 ★'], ['Isabela Ramos', '2.420', '2 ★'], ['Daniela Souza', '2.210', '2 ★']];

function Ranking() {
  return (
    <>
      <PageHeading title="Ranking G+" subtitle="Acompanhe a classificação bimestral e os critérios de reconhecimento." />
      <div className="ranking-hero"><div><h2>Participação que gera reconhecimento.</h2><p>Top 10 · encontro bimestral proposto · top 3 com vantagem adicional sujeita à aprovação.</p></div><div className="ranking-medals"><span>🥇</span><span>🥈</span><span>🥉</span></div></div>
      <div className="grid xl:grid-cols-[1fr_.65fr] gap-5 mt-5">
        <div className="panel"><Table headers={['Posição', 'Profissional', 'Pontos demonstrativos', 'Nível']} rows={RANKING.map(([name, points, level], index) => [String(index + 1).padStart(2, '0'), <strong>{name}</strong>, points, level])} /></div>
        <div className="space-y-5">
          <Panel title="Reconhecimento do bimestre" sub="Proposta histórica do cliente">
            <div className="ranking-prize"><span>TOP 10</span><strong>Encontro presencial exclusivo</strong><small>Para participantes classificados e convidados.</small></div>
            <div className="ranking-prize"><span>TOP 3</span><strong>Benefício adicional</strong><small>Escolha de uma assinatura entre opções propostas, sujeitas a confirmação.</small></div>
          </Panel>
          <div className="detail-side-note">A classificação exibida é fictícia. A fórmula de pontuação, o período vigente e as premiações precisam estar publicados em regulamento aprovado.</div>
        </div>
      </div>
    </>
  );
}

const time = (value: number) => new Date(value).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

function Coupon({ engine }: ScreenProps) {
  const [now] = useState(() => Date.now());
  const coupon = engine.state.activeCoupon;
  if (!coupon) {
    return (
      <>
        <PageHeading title="Meus cupons ativos" subtitle="Ative uma vantagem no Clube de Parceiros para gerar seu código temporário." />
        <EmptyState engine={engine} title="Nenhum cupom ativo" copy="Acesse o Clube de Parceiros para ativar uma vantagem." action={<Button asChild><a href={appHref('/painel/profissional/beneficios')}>Ver benefícios</a></Button>} />
      </>
    );
  }
  const expired = now > coupon.expiresAt;
  return (
    <>
      <PageHeading title="Seu cupom está pronto" subtitle="Apresente o código no estabelecimento parceiro para validação." />
      <div className="coupon-active-layout">
        <div className="coupon-pass">
          <div className="coupon-pass-head"><span>G+ PARTNER</span><Pill text={expired ? 'Expirado' : coupon.used ? 'Utilizado' : 'Ativo'} kind={expired || coupon.used ? 'danger' : 'success'} /></div>
          <div className="coupon-pass-body">
            <span className="eyebrow">{coupon.partner}</span><h2>{coupon.name}</h2><p>{coupon.rule}</p><div className="coupon-code">{coupon.code}</div>
            <div className="qr-grid" aria-label="Representação ilustrativa de QR">{Array.from({ length: 81 }, (_, i) => <i key={i} className={(i * 7 + (i % 5) * 3 + Math.floor(i / 9) * 11) % 13 < 6 ? 'dark' : 'light'} />)}</div>
            <small>QR ilustrativo · valide pelo código textual</small>
          </div>
          <div className="coupon-pass-foot"><span>Ativado em {time(coupon.createdAt)}</span><strong>Expira em {time(coupon.expiresAt)}</strong></div>
        </div>
        <div className="panel">
          <h2 className="display text-2xl text-gplus-plum mt-2">Como utilizar</h2>
          <div className="timeline mt-5">
            <div className="timeline-item done"><strong>1. Ative o benefício</strong><small>O código é gerado para sua conta.</small></div>
            <div className="timeline-item active"><strong>2. Apresente no balcão</strong><small>Mostre o código ao atendente dentro do prazo.</small></div>
            <div className="timeline-item"><strong>3. Aguarde a validação</strong><small>O parceiro confere validade e limite de uso.</small></div>
          </div>
          <div className="detail-side-note mt-5">Validade temporária de 15 minutos, conforme fluxo proposto no documento do cliente. Esta é uma simulação local.</div>
          <Button type="button" variant="outline" className="w-full mt-5" data-action="clear-coupon">Encerrar visualização</Button>
        </div>
      </div>
    </>
  );
}

function Benefits({ engine }: ScreenProps) {
  const level = engine.professionals[0]?.stars ?? 0;
  const pager = useLoadMore(engine.state.benefits);
  return (
    <>
      <PageHeading title="Clube de Parceiros G+" subtitle="Ative vantagens de acordo com seu nível e as regras de cada parceiro." />
      <div className="grid-cards-3">
        {pager.shown.map((benefit) => {
          const eligible = level >= benefit.stars;
          return (
            <article className="benefit-card card-glow" key={benefit.id}>
              <img src={assetUrl(benefit.img)} alt="" />
              <div className="benefit-card-body">
                <div className="flex justify-between"><Pill text={`${benefit.stars} estrela(s)`} kind="info" /><Pill text={eligible ? 'Elegível' : 'Nível necessário'} kind={eligible ? 'success' : 'warning'} /></div>
                <h3>{benefit.name}</h3><p>{benefit.partner} · {benefit.category}</p><div className="benefit-rule">{benefit.rule}</div>
                <Button variant="bare" type="button" className={`pill-btn ${eligible ? 'pill-primary' : 'pill-outline'} w-full`} data-action="activate-benefit" data-id={benefit.id} disabled={!eligible}>{eligible ? 'Ativar benefício' : `Desbloqueia no nível ${benefit.stars}`}</Button>
              </div>
            </article>
          );
        })}
      </div>
      {pager.hasMore && <LoadMoreButton onClick={pager.more} />}
      <div className="detail-side-note mt-6">Ao ativar, o protótipo gera um código temporário demonstrativo com validade de 15 minutos, conforme a mecânica proposta no documento legado do cliente.</div>
    </>
  );
}

function Events({ engine }: ScreenProps) {
  const pager = useLoadMore(engine.state.events);
  return (
    <>
      <PageHeading title="Agenda G+" subtitle="Confirme presença e acompanhe os eventos da comunidade." />
      <div className="grid-cards-3">
        {pager.shown.map((event) => (
          <article className="event-card card-glow" key={event.id}>
            <img src={assetUrl(engine.images.event ?? '')} alt="Evento" />
            <div className="event-card-body">
              <span className="eyebrow">{event.date} · {event.time}</span><h3>{event.name}</h3><p>{event.place}</p>
              <div className="flex justify-between mt-4"><StatusChip status={event.status} /><small>{event.attendees}/{event.capacity} inscritos</small></div>
              <div className="grid grid-cols-2 gap-2 mt-5">
                <Button type="button" variant="outline" data-action="event-rsvp" data-id={event.id}>Confirmar presença</Button>
                <Button type="button" variant="soft" data-action="event-user-checkin" data-id={event.id} disabled={!event.checkinOpen}>Check-in QR</Button>
              </div>
            </div>
          </article>
        ))}
      </div>
      {pager.hasMore && <LoadMoreButton onClick={pager.more} />}
    </>
  );
}

function Community({ engine }: ScreenProps) {
  const posts = [
    ['DESTAQUE DA REDE · 16 DEZ', 'Materiais naturais e novas possibilidades para interiores.', 'Uma seleção de referências para inspirar projetos residenciais e comerciais.', '/lojas', 'Explorar lojas da base'],
    ['CONEXÃO PROFISSIONAL · 14 DEZ', 'Conheça outros profissionais do ecossistema.', 'Amplie sua rede e acompanhe projetos e especialidades.', '/profissionais', 'Ver profissionais'],
    ['AGENDA · JANEIRO 2027', 'Encontro G+ — Tendências 2027.', 'Encontro demonstrativo, com local a confirmar.', '/painel/profissional/eventos', 'Ver agenda'],
  ];
  return (
    <>
      <PageHeading title="Comunidade G+" subtitle="Acompanhe conexões, encontros, indicações e conteúdo da rede." />
      <div className="grid xl:grid-cols-[1.1fr_.8fr] gap-5">
        <div className="space-y-4">
          <Panel title="Movimento da comunidade" sub="Feed demonstrativo, com conteúdo moderado pela administração">
            {posts.map(([eyebrow, title, text, href, link]) => (
              <div className="community-post" key={title}><span className="eyebrow">{eyebrow}</span><h3>{title}</h3><p>{text}</p><a className="text-link" href={appHref(href)}>{link} <Icon engine={engine} name="arrow-up-right" /></a></div>
            ))}
          </Panel>
          <Panel title="Indicações e networking">
            <div className="form-help-box">A estrutura permite registrar indicações, conexões e encaminhamentos entre participantes. Regras de visibilidade, consentimento e moderação devem ser aprovadas antes de liberar a comunidade real.</div>
            <Button type="button" variant="outline" className="mt-4" data-action="community-intro">Registrar interesse em uma conexão</Button>
          </Panel>
        </div>
        <div className="space-y-4">
          <Panel title="Próximos encontros">
            {engine.state.events.slice(0, 3).map((event) => (
              <div className="activity-row" key={event.id}><span className="activity-icon"><Icon engine={engine} name="calendar-days" /></span><div><strong>{event.name}</strong><small>{event.date} · {event.place}</small></div></div>
            ))}
          </Panel>
          <Panel title="Diretrizes da comunidade">
            <ul className="plain-list"><li>Respeito e comunicação profissional.</li><li>Conteúdos passam por moderação.</li><li>Dados de projetos e clientes não são públicos.</li><li>Indicações não geram comissão automática.</li></ul>
          </Panel>
        </div>
      </div>
    </>
  );
}

function Surveys({ engine }: ScreenProps) {
  const [sent, setSent] = useState(0);
  const send = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget).entries());
    engine.sendSurvey(data as Record<string, string>);
    setSent(sent + 1);
    engine.commit();
    engine.toast('Resposta enviada. Obrigado pela contribuição.');
  };
  const question = (name: string, label: string, placeholder: string): ReactNode => (
    <div><Label htmlFor={`survey-${name}`}>{label}</Label><Textarea id={`survey-${name}`} name={name} rows={3} placeholder={placeholder} /></div>
  );
  return (
    <>
      <PageHeading title="Pesquisas G+" subtitle="Compartilhe sua percepção e ajude a fortalecer a rede." />
      <div className="grid xl:grid-cols-[1fr_.7fr] gap-5">
        <form key={sent} className="panel space-y-4" onSubmit={send}>
          <div><h2 className="display text-2xl mt-2 text-gplus-plum">Como está sua experiência com o G+?</h2><p className="panel-subtitle">Pesquisa demonstrativa com escala de 0 a 10 e perguntas abertas.</p></div>
          <span className="field-label">De 0 a 10, o quanto você recomendaria o G+?</span>
          <RadioGroup name="score" defaultValue="9" aria-label="Nota de 0 a 10" className="nps-scale">{Array.from({ length: 11 }, (_, i) => <RadioGroupItem key={i} value={String(i)} aria-label={`Nota ${i}`}>{i}</RadioGroupItem>)}</RadioGroup>
          {question('positive', 'O que mais agrega valor para você?', 'Conte o que funciona bem.')}
          {question('improve', 'O que podemos melhorar?', 'Compartilhe suas sugestões.')}
          {question('prize', 'Se a premiação anual não fosse uma viagem, o que você gostaria de ganhar?', 'Sua resposta ajuda a avaliar possibilidades.')}
          <Button type="submit">Enviar resposta <Icon engine={engine} name="send" /></Button>
        </form>
        <Panel title="Suas respostas">
          <div className="empty-panel"><span className="empty-icon"><Icon engine={engine} name="clipboard-check" /></span><strong>Escuta ativa</strong><p>O G+ poderá disparar pesquisas periódicas ou após eventos e acompanhar os resultados agregados.</p></div>
        </Panel>
      </div>
    </>
  );
}

function Badge({ engine }: ScreenProps) {
  const professional = engine.professionals[0];
  const [name, setName] = useState(professional.name);
  const [stars, setStars] = useState(String(professional.stars));
  return (
    <>
      <PageHeading title="Meu selo digital" subtitle="Gere uma arte demonstrativa com seu nome e nível para usar em redes e propostas." />
      <div className="badge-layout">
        <div className="badge-preview" id="digital-badge"><div className="badge-brand">G+</div><span>REDE DE PROFISSIONAIS</span><div className="badge-stars">{'★'.repeat(Number(stars))}</div><h2>{name}</h2><strong>ARQUITETO G+ · {stars} ESTRELAS</strong><small>GRUPO G+ · BELÉM / PARÁ</small></div>
        <div className="panel">
          <h2 className="panel-title">Personalize seu selo</h2><p className="panel-subtitle mb-5">O selo usa o nome e o nível do perfil demonstrativo.</p>
          <Label htmlFor="badge-name">Nome exibido</Label><Input id="badge-name" value={name} onChange={(event) => setName(event.target.value)} />
          <Label htmlFor="badge-level">Nível</Label><GSelect id="badge-level" value={stars} onChange={setStars} options={['1', '2', '3', '4', '5'].map((item) => ({ value: item, label: item }))} />
          <input type="hidden" id="badge-stars" value={stars} />
          <Button type="button" className="mt-5" data-action="download-badge"><Icon engine={engine} name="download" /> Baixar selo em SVG</Button>
          <div className="detail-side-note mt-5">O uso público do selo depende de regras oficiais, validação do nível e identidade visual autorizada pelo G+.</div>
        </div>
      </div>
    </>
  );
}

function OwnProfile({ own, engine }: ScreenProps & { own: NonNullable<ReturnType<typeof useOwnProfessional>> }) {
  const projects = projectsOf(own.slug, engine.state.portfolioProjects ?? []).length;
  const { percent, missing } = completeness(own.record, projects);
  return (
    <>
      <PageHeading title="Meu perfil profissional" subtitle="O que você salvar aqui aparece na hora no diretório de arquitetos e no seu perfil público." />
      <div className="grid xl:grid-cols-[1.4fr_.6fr] gap-5 items-start">
        <ProfessionalProfileEditor own={own} />
        <Panel title="Checklist de perfil">
          <div className="portfolio-score" style={{ marginBottom: 12 }}><strong>{percent}%</strong><span>perfil completo</span><Progress value={percent} max={100} color="yellow" /></div>
          <div className="checklist-rows">{missing.length ? missing.map((label) => <div key={label}>{label} <Pill text="Pendente" kind="warning" /></div>) : <div>Tudo preenchido <Pill text="Concluído" kind="success" /></div>}</div>
          <p className="form-help" style={{ marginTop: 12 }}>Os projetos do portfólio são gerenciados em <a className="text-link" href={appHref('/painel/profissional/portfolio')}>Meu portfólio</a>.</p>
        </Panel>
      </div>
    </>
  );
}

function Profile({ engine }: ScreenProps) {
  const own = useOwnProfessional();
  if (own) return <OwnProfile own={own} engine={engine} />;
  return (
    <>
      <PageHeading title="Meu perfil profissional" subtitle="Gerencie sua apresentação pública, especialidades e dados de registro." />
      <div className="grid xl:grid-cols-2 gap-5">
        <ProfileForm engine={engine} type="professional-profile" submitLabel="Salvar perfil" fields={[
          { name: 'name', label: 'Nome', value: ME, required: true },
          { name: 'cau', label: 'CAU / registro', value: 'A confirmar' },
          { name: 'instagram', label: 'Instagram', placeholder: '@seuusuario' },
          { name: 'city', label: 'Cidade', value: 'Belém · PA' },
          { name: 'specialty', label: 'Especialidades', type: 'textarea', value: 'Interiores contemporâneos' },
        ]} />
        <Panel title="Checklist de perfil">
          <div className="checklist-rows"><div>Foto e apresentação <Pill text="Concluído" kind="success" /></div><div>Especialidades <Pill text="Concluído" kind="success" /></div><div>Registro profissional <Pill text="A confirmar" kind="warning" /></div><div>Portfólio <Pill text="Em andamento" kind="info" /></div><div>Consentimento de imagem <Pill text="Pendente" kind="warning" /></div></div>
        </Panel>
      </div>
    </>
  );
}

const screens = {
  oportunidades: () => <Navigate to={`${panelPath('profissional', 'crm')}?aba=oportunidades`} replace />,
  propostas: () => <Navigate to={`${panelPath('profissional', 'crm')}?aba=propostas`} replace />,
  portfolio: Portfolio,
  pontuacao: Points,
  jogo: Game,
  ranking: Ranking,
  cupom: Coupon,
  beneficios: Benefits,
  eventos: Events,
  comunidade: Community,
  pesquisas: Surveys,
  selo: Badge,
  mensagens: ({ engine }: ScreenProps) => <Messages engine={engine} role="profissional" />,
  perfil: Profile,
  crm: ({ engine }: ScreenProps) => <Crm engine={engine} role="profissional" />,
};

export default function ArchitectPanel({ ready }: { ready: boolean }) {
  return <RolePanel ready={ready} role="profissional" screens={screens} home={Home} />;
}
