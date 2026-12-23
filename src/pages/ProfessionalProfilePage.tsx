import { useState, type ReactNode } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import PublicLayout from './PublicLayout';
import { photoUrl, tips } from './TipsPage';
import { projectsOf } from '../api/ownProfile';
import { assetUrl, useDemoData, type PortfolioRecord, type ProfessionalRecord, type StoreRecord } from './useDemoData';
import ctaArt from '../assets/professional/cta-art.webp';
import { CouponTicket, COUPON_PAGE_SIZE } from '../components/CouponTicket';
import { EXTRA_COUPONS, EXTRA_PROJECTS, EXTRA_SERVICES } from '../data/professionalDemo';
import { LoadMoreButton, useListLimit } from './LoadMore';
import ProfessionalCard from '../components/ProfessionalCard';
import { StoreTour } from './StoreVitrine';
import StoreServices, { ServiceChips, type ServiceItem } from './StoreServices';
import StoreAbout from './StoreAbout';
import { rowSpans } from '../lib/rowSpans';
import StoreCardModal, { type CardDetail } from './StoreCardModal';
import './store-profile.css';
import './professional-profile.css';
import { Button } from '@/components/ui/button';
import { appHref } from '@/lib/routes';

/* Perfil do arquiteto: topo, abas, banner final, header e rodapé são fixos do perfil;
   o conteúdo das abas usa o mesmo layout aprovado da loja (vitrine, catálogo, serviços, cupons, dicas e sobre),
   adaptado para o profissional. O perfil é one page, sem a barra lateral da loja. */

function Ico({ children, className }: { children: ReactNode; className?: string }) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{children}</svg>;
}

const ArrowRightIcon = () => <Ico><path d="M4 12h15" /><path d="m13 6 6 6-6 6" /></Ico>;
const HomeIcon = () => <Ico><path d="m3 10 9-7 9 7" /><path d="M5 9v11h14V9" /><path d="M10 20v-6h4v6" /></Ico>;
const BuildingIcon = () => <Ico><rect x="4" y="3" width="16" height="18" rx="1.5" /><path d="M8 7h2M14 7h2M8 11h2M14 11h2M8 15h2M14 15h2" /><path d="M10 21v-3h4v3" /></Ico>;
const SofaIcon = () => <Ico><path d="M5 11V8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v3" /><path d="M3 11a2 2 0 0 1 2 2v3h14v-3a2 2 0 0 1 2-2" /><path d="M5 19v-3M19 19v-3" /></Ico>;
const HardHatIcon = () => <Ico><path d="M4 16a8 8 0 0 1 16 0" /><path d="M2 16h20v3H2z" /><path d="M9 9V6a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3" /></Ico>;
const BulbIcon = () => <Ico><path d="M9 18h6" /><path d="M10 21h4" /><path d="M12 3a6 6 0 0 0-3.8 10.6c.7.6 1.1 1.5 1.1 2.4h5.4c0-.9.4-1.8 1.1-2.4A6 6 0 0 0 12 3Z" /></Ico>;
const LayersIcon = () => <Ico><path d="m12 3 9 5-9 5-9-5z" /><path d="m3 13 9 5 9-5" /><path d="m3 17 9 5 9-5" /></Ico>;

/* Redes e contato do profissional (dados de exemplo: levam à página inicial de cada rede) */
const SOCIALS = [
  { key: 'instagram', label: 'Instagram', href: 'https://www.instagram.com/', icon: <Ico><rect x="3.5" y="3.5" width="17" height="17" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.2" cy="6.8" r=".6" fill="currentColor" /></Ico> },
  { key: 'linkedin', label: 'LinkedIn', href: 'https://www.linkedin.com/', icon: <Ico><rect x="3" y="3" width="18" height="18" rx="3" /><path d="M8 11v5M8 8v.01M12 16v-5M12 13c0-1.7 1.3-2 2.5-2S17 11.8 17 13.5V16" /></Ico> },
  { key: 'facebook', label: 'Facebook', href: 'https://www.facebook.com/', icon: <Ico><path d="M15 3h-2.5A3.5 3.5 0 0 0 9 6.5V9H6.5v3H9v9h3v-9h2.5l.5-3H12V6.5c0-.3.2-.5.5-.5H15z" /></Ico> },
  { key: 'whatsapp', label: 'WhatsApp', href: 'https://www.whatsapp.com/', icon: <Ico><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z" /><path d="M9.2 9c.4 2.6 2.4 4.6 5 5.2l1-1.3-1.9-1-.8.6a3.4 3.4 0 0 1-1.7-1.7l.6-.8-1-1.9z" /></Ico> },
  { key: 'site', label: 'Site', href: 'https://www.google.com/', icon: <Ico><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" /></Ico> },
] as const;

/** Perfil com conta real: só mostra o que a pessoa informou, com o endereço certo. Os de exemplo seguem como estavam. */
function socialsOf(item: ProfessionalRecord) {
  if (!item.verified) return { real: false, list: SOCIALS.map((social) => ({ ...social })) };
  const handle = String(item.instagram ?? '').replace(/^@/, '').trim();
  const digits = String(item.phone ?? '').replace(/\D/g, '');
  const mail = String(item.contactEmail ?? '').trim();
  const list = [
    ...(handle ? [{ ...SOCIALS[0], href: `https://www.instagram.com/${encodeURIComponent(handle)}/` }] : []),
    ...(digits ? [{ ...SOCIALS[3], href: `https://wa.me/${digits.length <= 11 ? `55${digits}` : digits}` }] : []),
    ...(mail ? [{ ...SOCIALS[4], key: 'email', label: 'E-mail', href: `mailto:${mail}` }] : []),
  ];
  return { real: true, list };
}

function ProfessionalSocials({ item }: { item: ProfessionalRecord }) {
  const { real, list } = socialsOf(item);
  const name = item.name;
  const suffix = real ? '' : ' (exemplo)';
  if (!list.length) return null;
  return (
    <ul className="gpa-socials" aria-label={`Redes e contato de ${name}${suffix}`}>
      {list.map((social) => (
        <li key={social.key}>
          <Button asChild variant="bare" className="gpa-social">
            <a href={social.href} target="_blank" rel="noopener noreferrer" aria-label={`${social.label} de ${name}${suffix}`} title={social.label}>
              {social.icon}
            </a>
          </Button>
        </li>
      ))}
    </ul>
  );
}

/* ---------- Dados da página ---------- */

const FEATURED_PROJECT_IDS = ['PF-02', 'PF-01', 'PF-05', 'PF-06', 'PF-04'];

/* "produtos" segue como endereço da aba Serviços (links antigos); "portfolio" abre a aba Projetos */
const TABS = [
  { slug: 'vitrine', label: 'Vitrine' },
  { slug: 'projetos', label: 'Portfólio de Projetos' },
  { slug: 'produtos', label: 'Serviços' },
  { slug: 'cupons', label: 'Cupons' },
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

const SPECIALTY_ICONS = [<HomeIcon key="h" />, <SofaIcon key="s" />, <BuildingIcon key="b" />, <LayersIcon key="l" />, <BulbIcon key="u" />, <HardHatIcon key="c" />];

const SERVICE_PHOTOS = ['05', '00', '07', '19', '15', '14', '08', '18', '03', '16', '01', '22', '09', '24', '11', '26', '02', '20', '12', '27', '06', '13', '17', '21', '04', '23'];

const REFERENCE_PROJECTS = [
  { title: 'Sala integrada', image: 'assets/img/stitch/photo-05.webp' },
  { title: 'Fachada residencial', image: 'assets/img/stitch/photo-00.webp' },
  { title: 'Cozinha planejada', image: 'assets/img/stitch/photo-07.webp' },
  { title: 'Banheiro com espelho redondo', image: 'assets/img/stitch/photo-08.webp' },
  { title: 'Sala de jantar', image: 'assets/img/stitch/photo-15.webp' },
] as const;

type DisplayProject = { id: string; title: string; category: string; subtitle: string; description: string; image: string };

const REFERENCE_NOTE = 'Imagem ilustrativa de referência; não integra portfólio validado deste profissional.';

function serviceGroup(label: string): string {
  const text = label.toLowerCase();
  if (text.includes('consultoria') || text.includes('curadoria')) return 'Consultoria';
  if (text.includes('obra') || text.includes('reforma') || text.includes('retrofit') || text.includes('regulariza')) return 'Obra e reforma';
  if (text.includes('comerc') || text.includes('lojas') || text.includes('restaurante') || text.includes('clínica') || text.includes('escritório')) return 'Comercial';
  if (text.includes('render') || text.includes('luminot') || text.includes('marcenaria')) return 'Técnico';
  return 'Residencial';
}

function buildProjects(item: ProfessionalRecord, projects: PortfolioRecord[], variant: 'featured' | 'full'): DisplayProject[] {
  const mine = projectsOf(item.id, projects);
  if (mine.length > 0) {
    const list = variant === 'full' ? mine : [...mine].sort((a, b) => {
      const ai = FEATURED_PROJECT_IDS.indexOf(a.id);
      const bi = FEATURED_PROJECT_IDS.indexOf(b.id);
      return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
    }).slice(0, 5);
    return list.map((project) => ({ id: project.id, title: project.title, category: project.category, subtitle: `${project.category} · ${project.year}`, description: project.description, image: project.image }));
  }
  return REFERENCE_PROJECTS.map((project, index) => ({
    id: `REF-0${index + 1}`,
    title: project.title,
    category: 'Referência',
    subtitle: 'Referência ilustrativa',
    description: REFERENCE_NOTE,
    image: project.image,
  }));
}

const SERVICE_ICON: Record<string, ReactNode> = {
  Residencial: <HomeIcon />,
  Comercial: <BuildingIcon />,
  'Obra e reforma': <HardHatIcon />,
  Técnico: <BulbIcon />,
  Consultoria: <LayersIcon />,
};

const HOW_STEPS = [
  { title: 'Briefing', text: 'Entendemos suas necessidades, rotina e preferências.', icon: <Ico><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z" /><path d="M9 11h6M9 14h4" /></Ico> },
  { title: 'Proposta', text: 'Apresentamos a solução ideal, com escopo e cronograma.', icon: <Ico><path d="M7 3h7l5 5v13H7z" /><path d="M14 3v5h5" /><path d="M10 13h6M10 17h6" /></Ico> },
  { title: 'Desenvolvimento', text: 'Criamos o projeto, com definições e acompanhamentos.', icon: <Ico><path d="M4 20h4L19 9l-4-4L4 16z" /><path d="m13 7 4 4" /></Ico> },
  { title: 'Entrega', text: 'Você recebe o projeto final, pronto para ser executado.', icon: <Ico><path d="m5 12 5 5 9-10" /></Ico> },
];

function badgeOf(name: string) {
  const words = name.split(/\s+/).filter(Boolean);
  const initials = words.length > 1 ? `${words[0][0]}${words[words.length - 1][0]}` : name.slice(0, 2);
  return { initials: initials.toUpperCase(), sub: 'ARQUITETURA' };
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
          <Button variant="bare" className="gpa-btn-gold gpa-cta-btn" type="button" data-action="request-professional" data-id={id}>Solicitar orçamento <ArrowRightIcon /></Button>
        </div>
      </div>
    </section>
  );
}

/* ---------- Página ---------- */

export default function ProfessionalProfilePage({ ready }: { ready: boolean }) {
  const { id = '', tab = 'vitrine', item: itemParam } = useParams();
  const navigate = useNavigate();
  const data = useDemoData(ready);
  const professional = data?.professionals.find((item) => item.id === id);
  const routeTab = tab === 'portfolio' ? 'projetos' : tab;
  const activeTab = TABS.some((item) => item.slug === routeTab) ? routeTab : 'vitrine';
  const [detail, setDetail] = useState<CardDetail | null>(null);
  const [projectCategory, setProjectCategory] = useState('Todos');
  const couponsLimit = useListLimit(id, COUPON_PAGE_SIZE);
  const servicesLimit = useListLimit(id, 6);
  const tipsLimit = useListLimit(id);

  if (!data || !professional) {
    return (
      <PublicLayout>
        <main className="gpa-page">
          <div className="gpa-container gpa-state">
            {!data ? (
              <p role="status">Carregando perfil.</p>
            ) : (
              <>
                
                <h1 className="gpa-h2">Perfil não encontrado</h1>
                <p className="gpa-tab-copy">Volte ao diretório para conhecer outros arquitetos e escritórios.</p>
                <a className="gpa-pill-outline" href={appHref('/profissionais')}>Voltar ao diretório <ArrowRightIcon /></a>
              </>
            )}
          </div>
        </main>
      </PublicLayout>
    );
  }

  const favorite = data.favorites.includes(professional.id);
  const home = appHref(`/profissionais/${professional.id}`);
  const contact = 'request-professional';

  /* Projetos: fazem o papel dos produtos da loja */
  const featured = buildProjects(professional, data.portfolioProjects, 'featured');
  const ownProjects = buildProjects(professional, data.portfolioProjects, 'full');
  const hasOwnPortfolio = projectsOf(professional.id, data.portfolioProjects).length > 0;
  const allProjects: DisplayProject[] = [
    ...ownProjects,
    ...(hasOwnPortfolio ? [] : EXTRA_PROJECTS).map((item, index) => ({
      id: `EXTRA-${index + 1}`,
      title: item.title,
      category: 'Referência',
      subtitle: 'Referência ilustrativa',
      description: REFERENCE_NOTE,
      image: `assets/img/stitch/photo-${item.photo}.webp`,
    })),
  ];
  const projectItems: ServiceItem[] = allProjects.map((item) => ({ id: item.id, title: item.title, category: item.category, description: item.description, image: item.image }));

  /* Serviços: mesma grade em ritmo da loja */
  const ownServices = Array.isArray(professional.services) ? professional.services.filter((item) => item?.title) : [];
  const services: ServiceItem[] = ownServices.length
    ? ownServices.map((item, index) => ({
        id: `srv-${index}`,
        title: item.title,
        category: serviceGroup(item.title),
        description: item.note,
        image: ownProjects.length ? ownProjects[index % ownProjects.length].image : professional.cover || professional.img,
      }))
    : [...SERVICE_ROWS, ...EXTRA_SERVICES].map((item, index) => ({
        id: `srv-${index}`,
        title: item.label,
        category: serviceGroup(item.label),
        description: item.note,
        image: `assets/img/stitch/photo-${SERVICE_PHOTOS[index % SERVICE_PHOTOS.length]}.webp`,
      }));
  /* Especialidades: as do próprio perfil (texto "A, B, C"); sem elas, as seis de exemplo */
  const specialties = professional.specialty.split(/\s*[,·]\s*/).map((item) => item.trim()).filter(Boolean);
  const specialtyTiles = hasOwnPortfolio || ownServices.length
    ? specialties.map((label, index) => ({ label, icon: SPECIALTY_ICONS[index % SPECIALTY_ICONS.length] }))
    : SERVICE_ROWS.map(({ label, icon }) => ({ label, icon }));
  const aboutParagraphs = (professional.about || professional.description).split(/\n+/).filter(Boolean);
  const serviceTypeOf = (item: ServiceItem) => item.category;
  /* Rota própria do serviço: /profissionais/:nome/produtos/:servico abre a página completa do serviço (link que pode ser copiado) */
  const routeService = itemParam ? services.find((item) => item.id === itemParam) : undefined;
  const routeDetail: CardDetail | null = routeService
    ? { image: assetUrl(routeService.image), eyebrow: routeService.category, title: routeService.title, text: routeService.description, kind: 'service' }
    : null;

  /* Cupons */
  const ownCoupons = data.coupons.filter((item) => item.store === professional.id && item.status === 'Ativo');
  const coupons: { id: string; name: string; rule: string; validity: string; code?: string }[] = [...ownCoupons, ...EXTRA_COUPONS];

  /* Sobre: a ficha do profissional no formato da ficha da loja */
  const record: StoreRecord = {
    id: professional.id,
    name: professional.name,
    segment: professional.specialty,
    rep: professional.role,
    instagram: professional.verified && professional.instagram ? professional.instagram : 'A confirmar',
    img: professional.img,
    city: professional.place,
    status: 'Ativo no G+',
    description: (professional.about || professional.description).replace(/\s*\n+\s*/g, ' '),
    score: professional.score,
  };

  return (
    <PublicLayout>
      <main className="gpa-page">
        <section className="gpa-top">
          {professional.cover && <img className="gpa-top-bg" src={assetUrl(professional.cover)} alt="" aria-hidden="true" />}
          <span className="gpa-top-shade" aria-hidden="true" />
          <div className="gpa-container">
            <ProfessionalCard item={professional} hero favorite={favorite} key={professional.id} />
          </div>
        </section>

        <nav className="gpa-tabs" aria-label="Seções do perfil">
          <div className="gpa-tabs-inner">
            {TABS.map((item) => {
              const href = `${home}${item.slug === 'vitrine' ? '' : `/${item.slug}`}`;
              const active = activeTab === item.slug;
              return (
                <a className={`gpa-tab${active ? ' is-active' : ''}`} href={href} key={item.slug} aria-current={active ? 'page' : undefined}>
                  {item.label}
                </a>
              );
            })}
          </div>
        </nav>

        {activeTab === 'vitrine' && (
          <>
            <section className="gpa-about" aria-labelledby="gpa-about-title">
              <div className="gpa-container gpa-about-grid">
                <div className="gpa-about-copy">
                  
                  <h2 className="gpa-h2" id="gpa-about-title">Sobre o profissional</h2>
                  {aboutParagraphs.map((paragraph) => <p className="gpa-about-text" key={paragraph}>{paragraph}</p>)}
                  <ProfessionalSocials item={professional} />
                </div>
                <span className="gpa-about-divider" aria-hidden="true" />
                <div className="gpa-services">
                  
                  <h3 className="gpa-services-title">Especialidades</h3>
                  <ul className="gpa-services-grid">
                    {specialtyTiles.map((tile, index) => (
                      <li className="gpa-service-tile" key={tile.label} style={{ gridColumn: `span ${rowSpans(specialtyTiles.length)[index]}` }}>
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
                  
                  <h2 className="gpa-h2" id="gpa-projects-title">Conheça alguns projetos</h2>
                </header>
                <div className="gpa-projects-grid">
                  {featured.map((project, index) => (
                    <a className={`gpa-project-card${index < 2 ? ' is-large' : ''}`} href={`${home}/projetos`} key={project.id}>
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
                  <a className="gpa-pill-outline" href={`${home}/projetos`}>Ver todos os projetos <ArrowRightIcon /></a>
                </div>
              </div>
            </section>

            <div className="gps-page gpa-shop gpa-shop-tour">
              <section className="gps-container gpa-tour" aria-labelledby="gpa-tour-title">
                <header className="gpa-section-head">
                  
                  <h2 className="gpa-h2" id="gpa-tour-title">Veja o nosso escritório</h2>
                </header>
                <StoreTour text={{ first: 'Tour pelo', second: 'nosso escritório', dialog: 'Tour pelo escritório', label: `Tour em vídeo pelo escritório de ${professional.name}` }} />
                <div className="gpa-projects-more">
                  <a className="gpa-pill-outline" href={`${home}/sobre`}>Sobre nós <ArrowRightIcon /></a>
                </div>
              </section>
            </div>
          </>
        )}

        {activeTab !== 'vitrine' && (
        <div className="gps-page gpa-shop">
          <div className="gps-container gps-main-grid">
            {activeTab === 'projetos' && (
              <ServiceChips catalog={projectItems} type={projectCategory} onType={setProjectCategory} getType={serviceTypeOf} label="Filtrar projetos por categoria" />
            )}

            <div className="gps-main-col">
              {activeTab === 'projetos' && (
                <>
                  <h2 className="sr-only">Portfólio de Projetos</h2>
                  <StoreServices
                    storeId={`${professional.id}-projetos`}
                    storeName={professional.name}
                    items={projectItems}
                    type={projectCategory}
                    onOpen={setDetail}
                    getType={serviceTypeOf}
                    showSteps={false}
                    label="Portfólio de Projetos"
                    detailKind="service"
                  />
                </>
              )}

              {activeTab === 'produtos' && (
                <section className="gpa-svc" aria-labelledby="gpa-svc-title">
                  <header className="gpa-svc-head">
                    
                    <h2 className="gpa-h2" id="gpa-svc-title">Serviços</h2>
                    <p>Soluções completas em arquitetura e interiores, com foco em bem-estar, funcionalidade e personalidade.</p>
                  </header>
                  <ul className="gpa-svc-list">
                    {services.slice(0, servicesLimit.limit).map((item) => (
                      <li key={item.id}>
                        <Button
                          variant="bare"
                          type="button"
                          className="gpa-svc-card"
                          aria-haspopup="dialog"
                          onClick={() => navigate(`/profissionais/${professional.id}/produtos/${item.id}`)}
                        >
                          <span className="gpa-svc-icon">{SERVICE_ICON[item.category] ?? <LayersIcon />}</span>
                          <span className="gpa-svc-copy">
                            <strong>{item.title}</strong>
                            <span>{item.description}</span>
                          </span>
                          <img className="gpa-svc-img" src={assetUrl(item.image)} alt="" loading="lazy" />
                        </Button>
                      </li>
                    ))}
                  </ul>
                  {services.length > servicesLimit.limit && <LoadMoreButton onClick={servicesLimit.more} />}

                  <section className="gpa-how" aria-labelledby="gpa-how-title">
                    
                    <h2 className="gpa-h2" id="gpa-how-title">Como funciona</h2>
                    <ol className="gpa-how-steps">
                      {HOW_STEPS.map((step, index) => (
                        <li key={step.title}>
                          <span className="gpa-how-icon">{step.icon}</span>
                          <strong>{index + 1}. {step.title}</strong>
                          <span>{step.text}</span>
                        </li>
                      ))}
                    </ol>
                  </section>
                </section>
              )}

              {activeTab === 'cupons' && (
                <section className="gps-tab-panel" aria-labelledby="gpa-cupons-heading">
                  <div className="gps-cashback-hero">
                    <div>
                      <span className="gps-cashback-tag"><span>Benefício Oficial Grupo G+</span></span>
                      <h2>Cashback de <span>até 10%</span> nas compras do seu projeto</h2>
                      <p>Contrate {professional.name} pelo ecossistema G+ e acumule créditos demonstrativos nas lojas parceiras indicadas no projeto.</p>
                      <div className="gps-cashback-foot">
                        <Button variant="bare" type="button" className="gps-btn-gold" data-action={contact} data-id={professional.id}>
                          <span>Falar com o profissional</span>
                        </Button>
                        <small>Simulação demonstrativa · confirme elegibilidade</small>
                      </div>
                    </div>
                    <img className="gps-cashback-img" src={assetUrl('assets/img/stitch/photo-16.webp')} alt={`Cashback Grupo G+ com ${professional.name}`} />
                  </div>

                  <h2 id="gpa-cupons-heading" className="sr-only">Cupons do profissional</h2>
                  <div className="gps-coupon-grid">
                    {coupons.slice(0, couponsLimit.limit).map((coupon) => (
                      <CouponTicket
                        key={coupon.id}
                        tag="Cupom demonstrativo"
                        title={coupon.name}
                        rule={coupon.rule}
                        validity={coupon.validity}
                        code={coupon.code || undefined}
                        action={coupon.code ? undefined : { name: 'pg-copy-coupon', id: coupon.id, label: 'Ver código' }}
                      />
                    ))}
                  </div>
                  {coupons.length > couponsLimit.limit && <LoadMoreButton onClick={couponsLimit.more} />}
                </section>
              )}

              {activeTab === 'dicas' && (
                <section className="gps-tab-panel" aria-labelledby="gpa-dicas-heading">
                  <h2 id="gpa-dicas-heading" className="sr-only">Dicas e conteúdos</h2>
                  <div className="gps-tips-list">
                    {tips.slice(0, tipsLimit.limit).map((tip) => {
                      const open = () => setDetail({ image: photoUrl(tip.photo), eyebrow: 'Guia G+', title: tip.title, text: tip.text });
                      return (
                        <article className="gps-tip-card" key={tip.id} onClick={(event) => { if (!(event.target as HTMLElement).closest('a, button')) open(); }}>
                          <img className="gps-tip-img" src={photoUrl(tip.photo)} alt={tip.title} />
                          <div className="gps-tip-body">
                            <span className="gps-tip-tag">Guia G+</span>
                            <h3><Button variant="bare" type="button" className="gps-title-btn" aria-haspopup="dialog" onClick={open}>{tip.title}</Button></h3>
                            <p>{tip.text}</p>
                            <span className="gps-tip-meta">Curadoria editorial · {professional.name}</span>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                  {tips.length > tipsLimit.limit && <LoadMoreButton onClick={tipsLimit.more} />}
                </section>
              )}

              {activeTab === 'sobre' && (
                <StoreAbout store={record} badge={badgeOf(professional.name)} segment={professional.specialty} owner="profissional" />
              )}
            </div>
          </div>
        </div>
        )}

        <CtaBanner id={professional.id} />
      </main>
      <StoreCardModal detail={detail ?? routeDetail} storeId={professional.id} selection={data.quoteSelection} onClose={() => { setDetail(null); if (itemParam) navigate(`/profissionais/${professional.id}/produtos`); }} contact={contact} owner="profissional" />
    </PublicLayout>
  );
}
