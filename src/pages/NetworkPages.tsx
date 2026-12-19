import { Button } from '@/components/ui/button';
import { LoadMoreButton, useLoadMore } from './LoadMore';
import PublicLayout from './PublicLayout';
import PromoGrid from '../components/PromoGrid';
import { CouponValidity } from '../components/CouponValidity';
import { assetUrl, useLegacyData, type LegacyEvent } from './useLegacyData';

function EventCard({ event, action }: { event: LegacyEvent; action: boolean }) {
  return <article className="event-card"><img src={assetUrl('assets/img/stitch/photo-20.webp')} alt="Encontro G+" /><div className="event-card-body"><span className="eyebrow">{event.date} · {event.time}</span><h3>{event.name}</h3><p>{event.place}</p><div className="flex justify-between items-center mt-4"><span className="chip chip-neutral">{event.status}</span>{action ? <Button variant="bare" className="text-link" type="button" data-action="event-public-rsvp" data-id={event.id}>Tenho interesse ↗</Button> : <a className="text-link" href="#/eventos">Ver agenda ↗</a>}</div></div></article>;
}

export function BenefitsPage({ ready }: { ready: boolean }) {
  const data = useLegacyData(ready);
  const pager = useLoadMore(data?.benefits ?? []);
  return <PublicLayout><main className="public-page"><div className="container-wide"><div className="breadcrumb"><a href="#/">Início</a> / Benefícios</div><div className="explore-heading"><div><span className="section-kicker">G+ PARTNER</span><h1 className="display-title">Vantagens que fazem parte da rede.</h1><p className="section-copy">Benefícios demonstrativos de parceiros externos, com regras, validade e elegibilidade por nível.</p></div></div>
    <h2 className="sr-only">Benefícios disponíveis</h2>
    {!data ? <p role="status">Carregando benefícios…</p> : <><PromoGrid placement="beneficios" className="grid-cards-3">{pager.shown.map((benefit) => <article className="benefit-card" key={benefit.id}><img src={assetUrl(benefit.img)} alt="" /><div className="benefit-card-body"><div className="flex items-center justify-between"><span className="chip chip-blue">{benefit.stars} estrela(s)</span><CouponValidity value={benefit.validity} /></div><h3>{benefit.name}</h3><p>{benefit.partner} · {benefit.category}</p><div className="benefit-rule">{benefit.rule}</div><Button variant="outline" className="w-full" type="button" data-action="open-role-from-benefit">Acessar benefício ↗</Button></div></article>)}</PromoGrid>{pager.hasMore && <LoadMoreButton onClick={pager.more} />}</>}
    <div className="detail-side-note mt-8">A ativação e validação real dependem de elegibilidade, regras aprovadas, disponibilidade do parceiro e integração de produção. No protótipo, o código é demonstrativo.</div>
  </div></main></PublicLayout>;
}

export function CampaignsPage({ ready }: { ready: boolean }) {
  const data = useLegacyData(ready);
  const campaigns = data?.campaigns.filter((campaign) => campaign.status !== 'Encerrada') ?? [];
  const pager = useLoadMore(campaigns);
  return <PublicLayout><main className="public-page"><div className="container-wide"><div className="breadcrumb"><a href="#/">Início</a> / Campanhas</div><span className="section-kicker">G+ BUSINESS</span><h1 className="display-title">Campanhas e oportunidades.</h1><p className="section-copy mb-8">Acompanhe as ações das lojas da base G+. Consulte as condições diretamente com a empresa responsável.</p>
    <h2 className="sr-only">Campanhas publicadas</h2>
    {!data ? <p role="status">Carregando campanhas…</p> : campaigns.length ? <><PromoGrid placement="campanhas" className="grid-cards-3">{pager.shown.map((campaign) => <article className="event-card" key={campaign.id}><img src={assetUrl(data.banners[0]?.image || 'assets/img/stitch/photo-00.webp')} alt="Campanha G+" /><div className="event-card-body"><span className="eyebrow">{campaign.period} · {campaign.audience}</span><h3>{campaign.name}</h3><p>{data.stores.find((store) => store.id === campaign.store)?.name || 'Loja'}</p><div className="flex justify-between items-center mt-4"><span className="chip chip-neutral">{campaign.status}</span><a className="text-link" href={`#/lojas/${campaign.store}`}>Ver loja ↗</a></div><small className="block mt-3 text-gray-400">Canais previstos: {(campaign.channels || []).join(' · ')}</small></div></article>)}</PromoGrid>{pager.hasMore && <LoadMoreButton onClick={pager.more} />}</> : <div className="empty-panel"><strong>Nenhuma campanha publicada</strong><p>As campanhas aparecerão aqui quando forem aprovadas e publicadas.</p></div>}
    <div className="detail-side-note mt-8">Ofertas, cupons e campanhas são publicados com condições e validade definidas pela loja. A negociação e a compra acontecem diretamente com a empresa.</div>
  </div></main></PublicLayout>;
}

export function EventsPage({ ready }: { ready: boolean }) {
  const data = useLegacyData(ready);
  const pager = useLoadMore(data?.events ?? []);
  return <PublicLayout><main className="public-page"><div className="container-wide"><div className="breadcrumb"><a href="#/">Início</a> / Agenda G+</div><span className="section-kicker">G+ CONNECT</span><h1 className="display-title">Encontros que aproximam.</h1><p className="section-copy mb-8">Agenda demonstrativa de experiências, encontros e ações de relacionamento.</p>
    <h2 className="sr-only">Agenda de eventos</h2>
    {data ? <><PromoGrid placement="eventos" className="grid-cards-3">{pager.shown.map((event) => <EventCard key={event.id} event={event} action />)}</PromoGrid>{pager.hasMore && <LoadMoreButton onClick={pager.more} />}</> : <p role="status">Carregando eventos…</p>}
  </div></main></PublicLayout>;
}

export function ConnectPage({ ready }: { ready: boolean }) {
  const data = useLegacyData(ready);
  const pager = useLoadMore(data?.events ?? []);
  return <PublicLayout><main className="public-page"><div className="container-wide"><div className="breadcrumb"><a href="#/">Início</a> / G+ Connect</div><span className="section-kicker">G+ CONNECT</span><h1 className="display-title">Relacionamento que continua depois do encontro.</h1><p className="section-copy mb-8">Um espaço para acompanhar a agenda, conhecer iniciativas da rede, compartilhar referências e fortalecer conexões profissionais.</p>
    <h2 className="sr-only">Próximos encontros</h2>
    <div className="grid xl:grid-cols-[1.1fr_.8fr] gap-5"><div className="space-y-4">{data ? <><PromoGrid placement="connect" className="space-y-4">{pager.shown.map((event) => <EventCard key={event.id} event={event} action={false} />)}</PromoGrid>{pager.hasMore && <LoadMoreButton onClick={pager.more} />}</> : <p role="status">Carregando eventos…</p>}</div><aside className="space-y-4"><div className="panel"><h2 className="panel-title">Destaques da rede</h2><p className="panel-subtitle">Conteúdo demonstrativo</p><div className="template-card"><span className="eyebrow">INSPIRAÇÃO</span><strong>Materiais e acabamentos para novos projetos</strong><p>Referências e soluções compartilhadas pelas empresas da base G+.</p></div><div className="template-card"><span className="eyebrow">COMUNIDADE</span><strong>Conheça os profissionais G+</strong><p>Descubra perfis, especialidades e portfólios.</p><a className="text-link" href="#/profissionais">Explorar profissionais</a></div></div><div className="panel"><h2 className="panel-title">Faça parte</h2><p className="text-xs text-gray-600 leading-6">O G+ Connect reúne comunicação, networking, eventos e conteúdo útil para a comunidade.</p><Button asChild className="w-full mt-4"><a href="#/cadastro">Participar do G+ ↗</a></Button></div></aside></div>
  </div></main></PublicLayout>;
}

export function BusinessPage() {
  const features = [['Vitrine e diretório', 'Presença pública e descoberta das lojas listadas no ecossistema.'], ['Portfólio profissional', 'Perfis, especialidades e projetos para apresentar repertório.'], ['Meu Projeto G+', 'Briefings e solicitações encaminhados a profissionais.'], ['Leads e CRM', 'Organização de contatos e oportunidades por etapa.'], ['Campanhas e benefícios', 'Divulgação de condições, cupons e vantagens.'], ['Indicadores', 'Visualizações, contatos e andamento do funil.']];
  return <PublicLayout><main className="public-page"><div className="container-wide"><div className="breadcrumb"><a href="#/">Início</a> / G+ Business</div><span className="section-kicker">G+ BUSINESS</span><h1 className="display-title">Mais oportunidades para quem projeta, fornece e realiza.</h1><p className="section-copy mb-9">A frente de negócios do G+ organiza a descoberta, os contatos, as solicitações e o relacionamento entre clientes, profissionais e lojas.</p>
    <h2 className="sr-only">Frentes de negócio</h2>
    <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">{features.map(([title, description]) => <article className="value-card value-light" key={title}><h3>{title}</h3><p>{description}</p></article>)}</div>
    <div className="feature-banner mt-12 rounded-2xl"><div className="container-wide feature-banner-inner"><div><span className="section-kicker text-yellow-300">PARA LOJISTAS E PROFISSIONAIS</span><h2>Uma rede que transforma presença em <em>conexões.</em></h2><p>O G+ facilita a descoberta e a negociação direta entre as partes. Não intermedeia pagamentos nem aplica comissão automática no MVP.</p><Button asChild><a href="#/cadastro">Participar do G+ ↗</a></Button></div><div className="feature-photo"><img src={assetUrl('assets/img/stitch/photo-09.webp')} alt="Projeto de interiores" /></div></div></div>
    <div className="grid md:grid-cols-2 gap-4 mt-10"><div className="panel"><h2 className="panel-title">Sou lojista</h2><p className="panel-subtitle mt-2">Gerencie vitrine, catálogo, leads, campanhas e indicadores da sua loja.</p><Button asChild variant="outline" className="mt-4"><a href="#/cadastro">Criar acesso de lojista</a></Button></div><div className="panel"><h2 className="panel-title">Sou arquiteto ou profissional</h2><p className="panel-subtitle mt-2">Apresente seu portfólio, receba oportunidades e acompanhe propostas.</p><Button asChild variant="outline" className="mt-4"><a href="#/cadastro">Criar acesso profissional</a></Button></div></div>
  </div></main></PublicLayout>;
}
