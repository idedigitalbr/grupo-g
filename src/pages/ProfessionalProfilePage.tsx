import type { ReactNode } from 'react';
import { useParams } from 'react-router-dom';
import PublicLayout from './PublicLayout';
import { photoUrl, tips } from './TipsPage';
import { assetUrl, useLegacyData, type LegacyPortfolio, type LegacyProfessional } from './useLegacyData';
import heroArt from '../assets/professional/hero-art.webp';
import ctaArt from '../assets/professional/cta-art.webp';
import { CouponValidity } from '../components/CouponValidity';
import { EXTRA_COUPONS, EXTRA_PROJECTS, EXTRA_SERVICES } from '../data/professionalDemo';
import { LoadMoreButton, useListLimit } from './LoadMore';
import PromoGrid from '../components/PromoGrid';
import './professional-profile.css';

/* ---------- Ícones de linha (SVG local) ---------- */

function Ico({ children, className }: { children: ReactNode; className?: string }) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{children}</svg>;
}

const PinIcon = () => <Ico><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></Ico>;
const LaptopIcon = () => <Ico><rect x="4" y="4.5" width="16" height="11" rx="1.6" /><path d="M2.5 19h19" /></Ico>;
const StarIcon = () => (
  <Ico>
    <path d="M12 2.8l2.8 5.7 6.3.9-4.5 4.4 1.1 6.3L12 17.1 6.3 20.1l1.1-6.3-4.5-4.4 6.3-.9z" />
  </Ico>
);
const ArrowRightIcon = () => <Ico><path d="M4 12h15" /><path d="m13 6 6 6-6 6" /></Ico>;
const ArrowUpRightIcon = () => <Ico><path d="M7 17 17 7" /><path d="M8 7h9v9" /></Ico>;
const BookmarkIcon = ({ filled }: { filled?: boolean }) => <Ico><path d="M6 4.6A1.6 1.6 0 0 1 7.6 3h8.8A1.6 1.6 0 0 1 18 4.6V21l-6-3.8L6 21z" fill={filled ? 'currentColor' : 'none'} /></Ico>;
const HomeIcon = () => <Ico><path d="m3 10 9-7 9 7" /><path d="M5 9v11h14V9" /><path d="M10 20v-6h4v6" /></Ico>;
const BuildingIcon = () => <Ico><rect x="4" y="3" width="16" height="18" rx="1.5" /><path d="M8 7h2M14 7h2M8 11h2M14 11h2M8 15h2M14 15h2" /><path d="M10 21v-3h4v3" /></Ico>;
const SofaIcon = () => <Ico><path d="M5 11V8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v3" /><path d="M3 11a2 2 0 0 1 2 2v3h14v-3a2 2 0 0 1 2-2" /><path d="M5 19v-3M19 19v-3" /></Ico>;
const HardHatIcon = () => <Ico><path d="M4 16a8 8 0 0 1 16 0" /><path d="M2 16h20v3H2z" /><path d="M9 9V6a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3" /></Ico>;
const BulbIcon = () => <Ico><path d="M9 18h6" /><path d="M10 21h4" /><path d="M12 3a6 6 0 0 0-3.8 10.6c.7.6 1.1 1.5 1.1 2.4h5.4c0-.9.4-1.8 1.1-2.4A6 6 0 0 0 12 3Z" /></Ico>;
const LayersIcon = () => <Ico><path d="m12 3 9 5-9 5-9-5z" /><path d="m3 13 9 5 9-5" /><path d="m3 17 9 5 9-5" /></Ico>;

/* ---------- Dados da página ---------- */

const OWN_PORTFOLIO_ID = 'marina-cavalcante';
const FEATURED_PROJECT_IDS = ['PF-02', 'PF-01', 'PF-05', 'PF-06', 'PF-04'];

const TABS = [
  { slug: 'vitrine', label: 'Vitrine' },
  { slug: 'projetos', label: 'Projetos' },
  { slug: 'produtos', label: 'Serviços' },
  { slug: 'portfolio', label: 'Portfólio' },
  { slug: 'dicas', label: 'Dicas' },
  { slug: 'sobre', label: 'Sobre' },
] as const;

const SERVICE_ROWS = [
  { label: 'Projetos Residenciais', icon: <HomeIcon />, note: 'Casas, apartamentos e áreas externas.' },
  { label: 'Projetos Comerciais', icon: <BuildingIcon />, note: 'Lojas, escritórios e espaços corporativos.' },
  { label: 'Design de Interiores', icon: <SofaIcon />, note: 'Ambientes, mobiliário e curadoria.' },
  { label: 'Reforma e Ampliação', icon: <HardHatIcon />, note: 'Acompanhamento técnico de obra.' },
  { label: 'Projeto Luminotécnico', icon: <BulbIcon />, note: 'Luz natural e artificial por ambiente.' },
  { label: 'Consultoria Arquitetônica', icon: <LayersIcon />, note: 'Orientação pontual para o seu projeto.' },
];

const REFERENCE_PROJECTS = [
  { title: 'Sala integrada', image: 'assets/img/stitch/photo-05.webp' },
  { title: 'Fachada residencial', image: 'assets/img/stitch/photo-00.webp' },
  { title: 'Cozinha planejada', image: 'assets/img/stitch/photo-07.webp' },
  { title: 'Banheiro com espelho redondo', image: 'assets/img/stitch/photo-08.webp' },
  { title: 'Sala de jantar', image: 'assets/img/stitch/photo-15.webp' },
] as const;

type DisplayProject = { id: string; title: string; subtitle: string; description: string; image: string };

function normalize(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

function chipsFor(item: LegacyProfessional): string[] {
  const text = normalize(`${item.role} ${item.specialty} ${item.description}`);
  const chips: string[] = [];
  const add = (label: string) => {
    if (label && !chips.some((chip) => normalize(chip) === normalize(label))) chips.push(label);
  };
  if (text.includes('residencia')) add('Residencial');
  if (text.includes('interior')) add('Interiores');
  if (text.includes('comercia') || text.includes('corporativ')) add('Comercial');
  if (text.includes('reforma')) add('Reforma');
  if (text.includes('luminot')) add('Luminotécnico');
  if (text.includes('mobili') || text.includes('marcenaria')) add('Mobiliário');
  if (text.includes('materiais naturais')) add('Materiais naturais');
  if (text.includes('conforto')) add('Conforto térmico');
  if (text.includes('acabamentos')) add('Acabamentos');
  if (text.includes('paisag')) add('Paisagismo');
  if (text.includes('curadoria')) add('Curadoria');
  if (text.includes('consultoria')) add('Consultoria');
  if (text.includes('obra')) add('Acompanhamento de obra');
  if (chips.length < 3) {
    for (const part of item.specialty.split(/\s+e\s+|\s*·\s*|\s*,\s*/)) {
      if (chips.length >= 4) break;
      const clean = part.trim();
      if (clean) add(clean.charAt(0).toUpperCase() + clean.slice(1));
    }
  }
  return chips.slice(0, 4);
}

function buildProjects(item: LegacyProfessional, projects: LegacyPortfolio[], variant: 'featured' | 'full'): DisplayProject[] {
  const own = item.id === OWN_PORTFOLIO_ID && projects.length > 0;
  if (own) {
    if (variant === 'full') {
      return projects.map((project) => ({ id: project.id, title: project.title, subtitle: `${project.category} · ${project.year}`, description: project.description, image: project.image }));
    }
    const ordered = [...projects].sort((a, b) => {
      const ai = FEATURED_PROJECT_IDS.indexOf(a.id);
      const bi = FEATURED_PROJECT_IDS.indexOf(b.id);
      return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
    }).slice(0, 5);
    return ordered.map((project) => ({ id: project.id, title: project.title, subtitle: project.category, description: project.description, image: project.image }));
  }
  const refs = variant === 'full' ? REFERENCE_PROJECTS : REFERENCE_PROJECTS.slice(0, 5);
  return refs.map((project, index) => ({
    id: `REF-0${index + 1}`,
    title: project.title,
    subtitle: 'Referência ilustrativa',
    description: 'Imagem ilustrativa de referência; não integra portfólio validado deste profissional.',
    image: project.image,
  }));
}

/* ---------- Blocos ---------- */

/* Padrão da plataforma: abas de lista sem título visível (o título fica só para leitor de tela) */
function TabHeading({ title }: { kicker?: string; title: string; copy?: string }) {
  return <h2 className="sr-only">{title}</h2>;
}

function CtaBanner({ id }: { id: string }) {
  return (
    <section className="gpa-cta-section" aria-labelledby="gpa-cta-title">
      <div className="gpa-cta">
        <img className="gpa-cta-art" src={ctaArt} alt="" aria-hidden="true" />
        <div className="gpa-cta-inner">
          <h2 className="gpa-cta-title" id="gpa-cta-title">Vamos conversar{' '}<br />sobre o <em>seu projeto?</em></h2>
          <span className="gpa-cta-divider" aria-hidden="true" />
          <p className="gpa-cta-copy">Envie uma solicitação e receba uma proposta personalizada, de acordo com as suas necessidades.</p>
          <button className="gpa-btn-gold gpa-cta-btn" type="button" data-action="request-professional" data-id={id}>Solicitar orçamento <ArrowRightIcon /></button>
        </div>
      </div>
    </section>
  );
}

/* ---------- Página ---------- */

export default function ProfessionalProfilePage({ ready }: { ready: boolean }) {
  const { id = '', tab = 'vitrine' } = useParams();
  const data = useLegacyData(ready);
  const professional = data?.professionals.find((item) => item.id === id);
  const knownTab = TABS.some((item) => item.slug === tab) || tab === 'cupons';
  const activeTab = knownTab ? tab : 'vitrine';
  const servicesLimit = useListLimit(id);
  const couponsLimit = useListLimit(id);
  const projectsLimit = useListLimit(`${id}|${tab}`);
  const tipsLimit = useListLimit(id);

  if (!data || !professional) {
    return (
      <PublicLayout>
        <main className="gpa-page">
          <div className="gpa-container gpa-state">
            {!data ? (
              <p role="status">Carregando perfil…</p>
            ) : (
              <>
                <span className="gpa-kicker">PERFIL</span>
                <h1 className="gpa-h2">Perfil não encontrado</h1>
                <p className="gpa-tab-copy">Volte ao diretório para conhecer outros arquitetos e escritórios.</p>
                <a className="gpa-pill-outline" href="#/profissionais">Voltar ao diretório <ArrowRightIcon /></a>
              </>
            )}
          </div>
        </main>
      </PublicLayout>
    );
  }

  const favorite = data.favorites.includes(professional.id);
  const hasOwnPortfolio = professional.id === OWN_PORTFOLIO_ID && data.portfolioProjects.length > 0;
  const chips = chipsFor(professional);
  const kicker = professional.role.split(' ')[0].toUpperCase();
  const featured = buildProjects(professional, data.portfolioProjects, 'featured');
  const fullProjects = [
    ...buildProjects(professional, data.portfolioProjects, 'full'),
    ...EXTRA_PROJECTS.map((item, index) => ({
      id: `EXTRA-${index + 1}`,
      title: item.title,
      subtitle: 'Referência ilustrativa',
      description: 'Imagem ilustrativa de referência; não integra portfólio validado deste profissional.',
      image: `assets/img/stitch/photo-${item.photo}.webp`,
    })),
  ];
  const shownProjects = fullProjects.slice(0, projectsLimit.limit);
  const moreProjects = fullProjects.length > projectsLimit.limit && <LoadMoreButton onClick={projectsLimit.more} />;
  const ownCoupons = data.coupons.filter((item) => item.store === professional.id && item.status === 'Ativo');
  const coupons: { id: string; name: string; rule: string; validity: string; code?: string }[] = [...ownCoupons, ...EXTRA_COUPONS.map((item) => ({ ...item, store: professional.id, status: 'Ativo' }))];
  const allServices = [...SERVICE_ROWS, ...EXTRA_SERVICES.map((item) => ({ ...item, icon: <LayersIcon /> }))];
  const home = `/profissionais/${professional.id}`;
  const portfolioCopy = hasOwnPortfolio
    ? 'Seleção demonstrativa de trabalhos.'
    : 'Referências visuais ilustrativas; o portfólio deste perfil ainda não foi validado.';

  const tabContent = activeTab === 'projetos' ? (
    <>
      <TabHeading kicker="PROJETOS" title="Todos os projetos" copy={portfolioCopy} />
      <PromoGrid placement="profissional-perfil" as="ol" className="gpa-project-index">
        {shownProjects.map((project, index) => (
          <li className="gpa-project-row" key={project.id}>
            <a className="gpa-project-row-link" href={`#${home}/portfolio`}>
              <span className="gpa-project-num" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
              <span className="gpa-project-thumb"><img src={assetUrl(project.image)} alt="" loading="lazy" /></span>
              <span className="gpa-project-copy">
                <span className="gpa-portfolio-meta">{project.subtitle}</span>
                <strong>{project.title}</strong>
                <span className="gpa-project-desc">{project.description}</span>
                <span className="gpa-text-link">Ver no portfólio <ArrowRightIcon /></span>
              </span>
            </a>
          </li>
        ))}
      </PromoGrid>
      {moreProjects}
    </>
  ) : activeTab === 'produtos' ? (
    <>
      <TabHeading kicker="SERVIÇOS" title="Serviços oferecidos" copy="Serviços ilustrativos · condições e disponibilidade sob consulta." />
      <div className="gpa-services-layout">
        <div>
        <PromoGrid placement="profissional-perfil" as="ul" className="gpa-service-list">
          {allServices.slice(0, servicesLimit.limit).map((service) => (
            <li className="gpa-service-row" key={service.label}>
              <span className="gpa-service-row-icon">{service.icon}</span>
              <span className="gpa-service-row-copy">
                <strong>{service.label}</strong>
                <span>{service.note}</span>
              </span>
              <button className="gpa-service-row-cta" type="button" data-action="request-professional" data-id={professional.id} aria-label={`Solicitar orçamento para ${service.label}`}>
                Solicitar <ArrowRightIcon />
              </button>
            </li>
          ))}
        </PromoGrid>
        {allServices.length > servicesLimit.limit && <LoadMoreButton onClick={servicesLimit.more} />}
        </div>
        <aside className="gpa-service-aside" aria-label="Como contratar">
          <span className="gpa-kicker">COMO FUNCIONA</span>
          <h3>Da conversa à <em>proposta</em></h3>
          <ol className="gpa-service-steps">
            <li><strong>1. Briefing</strong><span>Tu conta o que precisa e o contexto do espaço.</span></li>
            <li><strong>2. Proposta</strong><span>Escopo, prazo e valor combinados antes de começar.</span></li>
            <li><strong>3. Execução</strong><span>Acompanhamento do projeto até a entrega.</span></li>
          </ol>
          <button className="gpa-btn-gold" type="button" data-action="request-professional" data-id={professional.id}>Solicitar orçamento <ArrowRightIcon /></button>
          <p className="gpa-aside-note">Perfil demonstrativo · valores sob consulta.</p>
        </aside>
      </div>
    </>
  ) : activeTab === 'portfolio' ? (
    <>
      <TabHeading kicker="PORTFÓLIO" title="Projetos e referências" copy={portfolioCopy} />
      <PromoGrid placement="profissional-perfil" className="gpa-gallery" spanOf={(index) => (index === 0 ? 4 : 1)}>
        {shownProjects.map((project, index) => (
          <figure className={`gpa-gallery-item${index === 0 ? ' is-wide' : ''}`} key={project.id}>
            <img src={assetUrl(project.image)} alt={project.title} loading="lazy" />
            <figcaption>
              <h3>{project.title}</h3>
              <span>{project.subtitle}</span>
            </figcaption>
          </figure>
        ))}
      </PromoGrid>
      {moreProjects}
    </>
  ) : activeTab === 'cupons' ? (
    <>
      <TabHeading kicker="VANTAGENS" title="Cupons e campanhas" copy="Regras e elegibilidade precisam ser confirmadas." />
      {coupons.length ? (
        <>
        <PromoGrid placement="profissional-perfil" className="gpa-coupon-tickets">
          {coupons.slice(0, couponsLimit.limit).map((coupon) => (
            <article className="gpa-coupon-ticket" key={coupon.id}>
              <div className="gpa-coupon-main">
                <span className="gpa-kicker">CUPOM DEMONSTRATIVO</span>
                <h3>{coupon.name}</h3>
                <p>{coupon.rule}</p>
              </div>
              <div className="gpa-coupon-side">
                <CouponValidity value={coupon.validity} className="on-dark" />
                {coupon.code ? (
                  <code className="gpa-coupon-code">{coupon.code}</code>
                ) : (
                  <button className="gpa-btn-ghost gpa-btn-sm" type="button" data-action="pg-copy-coupon" data-id={coupon.id}>Ver código <ArrowRightIcon /></button>
                )}
              </div>
            </article>
          ))}
        </PromoGrid>
        {coupons.length > couponsLimit.limit && <LoadMoreButton onClick={couponsLimit.more} />}
        </>
      ) : (
        <div className="gpa-empty">
          <strong>Nenhum cupom publicado</strong>
          <p>Consulte o clube de benefícios para outras vantagens.</p>
          <a className="gpa-pill-outline" href="#/beneficios">Clube de benefícios <ArrowRightIcon /></a>
        </div>
      )}
    </>
  ) : activeTab === 'dicas' ? (
    <>
      <TabHeading kicker="INSPIRAÇÃO" title="Dicas e conteúdo" copy="Guias editoriais G+; não são autoria da loja ou profissional." />
      <div className="gpa-tips-magazine">
        <a className="gpa-tips-feature" href={`#/dicas/${tips[0].id}`}>
          <img src={photoUrl(tips[0].photo)} alt="" loading="lazy" />
          <span className="gpa-tips-feature-shade" aria-hidden="true" />
          <span className="gpa-tips-feature-copy">
            <span className="gpa-kicker">GUIA EM DESTAQUE</span>
            <strong>{tips[0].title}</strong>
            <span>{tips[0].text.slice(0, 130)}…</span>
            <span className="gpa-text-link">Ler artigo <ArrowUpRightIcon /></span>
          </span>
        </a>
        <PromoGrid placement="profissional-perfil" as="ol" className="gpa-tips-list">
          {tips.slice(1, tipsLimit.limit).map((tip, index) => (
            <li key={tip.id}>
              <a href={`#/dicas/${tip.id}`}>
                <span className="gpa-tips-num" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                <span className="gpa-tips-item-copy">
                  <strong>{tip.title}</strong>
                  <span>{tip.text.slice(0, 90)}…</span>
                </span>
                <ArrowUpRightIcon />
              </a>
            </li>
          ))}
        </PromoGrid>
      </div>
      {tips.length > tipsLimit.limit && <LoadMoreButton onClick={tipsLimit.more} />}
    </>
  ) : activeTab === 'sobre' ? (
    <>
      <TabHeading kicker="INSTITUCIONAL" title={`Sobre ${professional.name}`} copy="Perfil demonstrativo com dados da base histórica G+." />
      <div className="gpa-about-panel">
        <figure className="gpa-about-portrait">
          <img src={assetUrl(professional.img)} alt={`Retrato de ${professional.name}`} />
          <figcaption>
            <strong>{professional.name}</strong>
            <span>{professional.role}</span>
            <span className="gpa-about-stars"><StarIcon /> {professional.score} <small>avaliação demonstrativa</small></span>
          </figcaption>
        </figure>
        <div className="gpa-about-content">
          <p className="gpa-panel-text">{professional.description}</p>
          <ul className="gpa-hero-chips gpa-about-chips" aria-label="Especialidades">
            {chips.map((chip) => <li key={chip}>{chip}</li>)}
          </ul>
          <dl className="gpa-facts gpa-facts-3">
            <div><dt>Especialidade</dt><dd>{professional.specialty}</dd></div>
            <div><dt>Região</dt><dd>{professional.place}</dd></div>
            <div><dt>Projetos cadastrados</dt><dd>{professional.projects}</dd></div>
          </dl>
          <p className="gpa-panel-note">Informações oficiais, contatos, registro profissional e materiais precisam de validação antes da publicação.</p>
          <button className="gpa-btn-ghost" type="button" data-action="request-professional" data-id={professional.id}>Falar com o profissional <ArrowRightIcon /></button>
        </div>
      </div>
    </>
  ) : null;

  return (
    <PublicLayout>
      <main className="gpa-page">
        <section className="gpa-hero">
          <div className="gpa-hero-stage">
            <img className="gpa-hero-art" src={heroArt} alt="" aria-hidden="true" />
            <div className="gpa-hero-inner">
              <figure className="gpa-portrait">
                <img src={assetUrl(professional.img)} alt={`Retrato de ${professional.name}`} />
              </figure>
              <div className="gpa-hero-info">
                <span className="gpa-hero-kicker">{kicker}</span>
                <h1 className="gpa-hero-name">{professional.name}</h1>
                <p className="gpa-hero-role">{professional.role} · {professional.specialty}</p>
                <ul className="gpa-hero-meta" aria-label="Informações do profissional">
                  <li><PinIcon /><span>{professional.place}</span></li>
                  <li className="gpa-meta-sep" aria-hidden="true" />
                  <li><LaptopIcon /><span>Atendimento presencial e online</span></li>
                  <li className="gpa-meta-sep" aria-hidden="true" />
                  <li><StarIcon /><span><strong>{professional.score}</strong> <small>(avaliação demonstrativa)</small></span></li>
                </ul>
                <div className="gpa-hero-actions">
                  <button className="gpa-btn-gold" type="button" data-action="request-professional" data-id={professional.id}>Solicitar contato <ArrowRightIcon /></button>
                  <button className={`gpa-btn-ghost${favorite ? ' is-saved' : ''}`} type="button" data-action="favorite" data-id={professional.id} aria-pressed={favorite}>
                    <BookmarkIcon filled={favorite} /> {favorite ? 'Perfil salvo' : 'Salvar perfil'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        <nav className="gpa-tabs" aria-label="Seções do perfil">
          <div className="gpa-tabs-inner">
            {TABS.map((item) => {
              const href = `#${home}${item.slug === 'vitrine' ? '' : `/${item.slug}`}`;
              const active = activeTab === item.slug;
              return (
                <a className={`gpa-tab${active ? ' is-active' : ''}`} href={href} key={item.slug} aria-current={active ? 'page' : undefined}>
                  {item.label}
                </a>
              );
            })}
          </div>
        </nav>

        {activeTab === 'vitrine' ? (
          <>
            <section className="gpa-about" aria-labelledby="gpa-about-title">
              <div className="gpa-container gpa-about-grid">
                <div className="gpa-about-copy">
                  <span className="gpa-kicker">APRESENTAÇÃO</span>
                  <h2 className="gpa-h2" id="gpa-about-title">Sobre o profissional</h2>
                  <p className="gpa-about-text">{professional.description}</p>
                  <p className="gpa-about-note">Perfil demonstrativo · informações sujeitas à validação do G+.</p>
                </div>
                <span className="gpa-about-divider" aria-hidden="true" />
                <div className="gpa-services">
                  <span className="gpa-kicker">SERVIÇOS</span>
                  <h3 className="gpa-services-title">especialidades</h3>
                  <ul className="gpa-services-grid">
                    {SERVICE_ROWS.map((tile) => (
                      <li className="gpa-service-tile" key={tile.label}>
                        <span className="gpa-service-icon">{tile.icon}</span>
                        <span>{tile.label}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>

            <section className="gpa-projects" aria-labelledby="gpa-projects-title">
              <div className="gpa-container">
                <header className="gpa-section-head">
                  <span className="gpa-kicker">PROJETOS EM DESTAQUE</span>
                  <h2 className="gpa-h2" id="gpa-projects-title">Conheça alguns projetos</h2>
                </header>
                <div className="gpa-projects-grid">
                  {featured.map((project, index) => (
                    <a className={`gpa-project-card${index < 2 ? ' is-large' : ''}`} href={`#${home}/portfolio`} key={project.id}>
                      <img src={assetUrl(project.image)} alt="" loading="lazy" />
                      <span className="gpa-project-shade" aria-hidden="true" />
                      <span className="gpa-project-info">
                        <strong>{project.title}</strong>
                        <small>{project.subtitle}</small>
                      </span>
                      <span className="gpa-project-arrow" aria-hidden="true"><ArrowRightIcon /></span>
                    </a>
                  ))}
                </div>
                <div className="gpa-projects-more">
                  <a className="gpa-pill-outline" href={`#${home}/projetos`}>Ver todos os projetos <ArrowRightIcon /></a>
                </div>
              </div>
            </section>
          </>
        ) : (
          <section className="gpa-tab-section" aria-label="Conteúdo da seção">
            <div className="gpa-container">{tabContent}</div>
          </section>
        )}

        <CtaBanner id={professional.id} />
      </main>
    </PublicLayout>
  );
}
