import { useState, type ReactNode } from 'react';
import { useParams } from 'react-router-dom';
import PublicLayout from './PublicLayout';
import { photoUrl, tips } from './TipsPage';
import { assetUrl, useDemoData, type PortfolioRecord, type ProfessionalRecord, type StoreRecord } from './useDemoData';
import ctaArt from '../assets/professional/cta-art.webp';
import { CouponTicket, COUPON_PAGE_SIZE } from '../components/CouponTicket';
import { EXTRA_COUPONS, EXTRA_PROJECTS, EXTRA_SERVICES } from '../data/professionalDemo';
import { LoadMoreButton, useListLimit } from './LoadMore';
import ProfessionalCard from '../components/ProfessionalCard';
import CategoryBadge from '../components/CategoryBadge';
import StoreVitrine, { type VitrineItem } from './StoreVitrine';
import StoreServices, { ServiceChips, type ServiceItem } from './StoreServices';
import StoreAbout from './StoreAbout';
import StoreCardModal, { type CardDetail } from './StoreCardModal';
import './store-profile.css';
import './professional-profile.css';
import { Button } from '@/components/ui/button';

/* Perfil do arquiteto: topo, abas, banner final, header e rodapé são fixos do perfil;
   o conteúdo das abas usa o mesmo layout aprovado da loja (vitrine, catálogo, serviços, cupons, dicas e sobre),
   adaptado para o profissional. O perfil é one page, sem a barra lateral da loja. */

function Ico({ children, className }: { children: ReactNode; className?: string }) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{children}</svg>;
}

const ArrowRightIcon = () => <Ico><path d="M4 12h15" /><path d="m13 6 6 6-6 6" /></Ico>;

/* ---------- Dados da página ---------- */

const OWN_PORTFOLIO_ID = 'marina-cavalcante';
const FEATURED_PROJECT_IDS = ['PF-02', 'PF-01', 'PF-05', 'PF-06', 'PF-04'];

/* "produtos" segue como endereço da aba Serviços (links antigos); "portfolio" abre a aba Projetos */
const TABS = [
  { slug: 'vitrine', label: 'Vitrine' },
  { slug: 'projetos', label: 'Projetos' },
  { slug: 'produtos', label: 'Serviços' },
  { slug: 'cupons', label: 'Cupons' },
  { slug: 'dicas', label: 'Dicas' },
  { slug: 'sobre', label: 'Sobre' },
] as const;

const SERVICE_ROWS = [
  { label: 'Projetos Residenciais', note: 'Casas, apartamentos e áreas externas.' },
  { label: 'Projetos Comerciais', note: 'Lojas, escritórios e espaços corporativos.' },
  { label: 'Design de Interiores', note: 'Ambientes, mobiliário e curadoria.' },
  { label: 'Reforma e Ampliação', note: 'Acompanhamento técnico de obra.' },
  { label: 'Projeto Luminotécnico', note: 'Luz natural e artificial por ambiente.' },
  { label: 'Consultoria Arquitetônica', note: 'Orientação pontual para o seu projeto.' },
];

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
  const own = item.id === OWN_PORTFOLIO_ID && projects.length > 0;
  if (own) {
    const list = variant === 'full' ? projects : [...projects].sort((a, b) => {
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
  const { id = '', tab = 'vitrine' } = useParams();
  const data = useDemoData(ready);
  const professional = data?.professionals.find((item) => item.id === id);
  const routeTab = tab === 'portfolio' ? 'projetos' : tab;
  const activeTab = TABS.some((item) => item.slug === routeTab) ? routeTab : 'vitrine';
  const [detail, setDetail] = useState<CardDetail | null>(null);
  const [serviceType, setServiceType] = useState('Todos');
  const [projectCategory, setProjectCategory] = useState('Todos');
  const projectsLimit = useListLimit(`${id}|${activeTab}|${projectCategory}`);
  const couponsLimit = useListLimit(id, COUPON_PAGE_SIZE);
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
  const home = `#/profissionais/${professional.id}`;
  const contact = 'request-professional';

  /* Projetos: fazem o papel dos produtos da loja */
  const featured: VitrineItem[] = buildProjects(professional, data.portfolioProjects, 'featured')
    .map((project) => ({ id: project.id, eyebrow: project.category, title: project.title, text: project.description, image: project.image }));
  const allProjects: DisplayProject[] = [
    ...buildProjects(professional, data.portfolioProjects, 'full'),
    ...EXTRA_PROJECTS.map((item, index) => ({
      id: `EXTRA-${index + 1}`,
      title: item.title,
      category: 'Referência',
      subtitle: 'Referência ilustrativa',
      description: REFERENCE_NOTE,
      image: `assets/img/stitch/photo-${item.photo}.webp`,
    })),
  ];
  const projectCategories = ['Todos', ...Array.from(new Set(allProjects.map((item) => item.category)))];
  const activeProjectCategory = projectCategories.includes(projectCategory) ? projectCategory : 'Todos';
  const visibleProjects = activeProjectCategory === 'Todos' ? allProjects : allProjects.filter((item) => item.category === activeProjectCategory);

  /* Serviços: mesma grade em ritmo da loja */
  const services: ServiceItem[] = [...SERVICE_ROWS, ...EXTRA_SERVICES].map((item, index) => ({
    id: `srv-${index}`,
    title: item.label,
    category: serviceGroup(item.label),
    description: item.note,
    image: `assets/img/stitch/photo-${SERVICE_PHOTOS[index % SERVICE_PHOTOS.length]}.webp`,
  }));
  const serviceTypeOf = (item: ServiceItem) => item.category;

  /* Cupons */
  const ownCoupons = data.coupons.filter((item) => item.store === professional.id && item.status === 'Ativo');
  const coupons: { id: string; name: string; rule: string; validity: string; code?: string }[] = [...ownCoupons, ...EXTRA_COUPONS];
  const welcomeCode = coupons.find((item) => item.code)?.code || 'GPLUS5OFF';

  /* Sobre: a ficha do profissional no formato da ficha da loja */
  const record: StoreRecord = {
    id: professional.id,
    name: professional.name,
    segment: professional.specialty,
    rep: professional.role,
    instagram: 'A confirmar',
    img: professional.img,
    city: professional.place,
    status: 'Perfil demonstrativo',
    description: professional.description,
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

        <div className="gps-page gpa-shop">
          <div className="gps-container gps-main-grid">
            {activeTab === 'projetos' && (
              <div className="gps-filter-chips" role="group" aria-label="Filtrar projetos por categoria">
                {projectCategories.map((category) => {
                  const count = category === 'Todos' ? allProjects.length : allProjects.filter((item) => item.category === category).length;
                  const active = activeProjectCategory === category;
                  return (
                    <Button variant="bare" key={category} type="button" aria-pressed={active} className={`gps-chip-btn${active ? ' is-active' : ''}`} onClick={() => setProjectCategory(category)}>
                      <span>{category}</span>
                      <span className="gps-chip-count" aria-hidden="true">{count}</span>
                    </Button>
                  );
                })}
              </div>
            )}

            {activeTab === 'produtos' && (
              <ServiceChips catalog={services} type={serviceType} onType={setServiceType} getType={serviceTypeOf} label="Filtrar serviços do profissional" />
            )}

            <div className="gps-main-col">
              {activeTab === 'vitrine' && (
                <>
                  <StoreVitrine
                    storeId={professional.id}
                    storeName={professional.name}
                    products={[]}
                    favorites={data.favorites}
                    onCategory={() => undefined}
                    onOpen={setDetail}
                    profile={{ home, projects: featured }}
                  />
                  <section className="gps-coupon-grid" aria-label="Cupons do profissional">
                    <CouponTicket
                      tag="Boas-vindas"
                      title="Cupom de Boas-Vindas"
                      rule="Condição especial no primeiro projeto"
                      validity="Sem vencimento"
                      code={welcomeCode}
                      headline={{ big: '5%', small: 'OFF' }}
                    />
                    <CouponTicket
                      tag="Cashback G+"
                      title="Cashback em compras indicadas"
                      rule="Até 10% de cashback nas lojas G+ indicadas no projeto"
                      validity="Sem vencimento"
                      link={{ href: `${home}/cupons`, label: 'Saiba mais' }}
                      headline={{ big: '10%', small: 'CASHBACK' }}
                    />
                  </section>
                </>
              )}

              {activeTab === 'projetos' && (
                <section className="gps-tab-panel" aria-labelledby="gpa-projetos-heading">
                  <h2 id="gpa-projetos-heading" className="sr-only">Projetos do profissional</h2>
                  <div className="gps-catalog-grid">
                    {visibleProjects.slice(0, projectsLimit.limit).map((item) => {
                      const open = () => setDetail({ image: assetUrl(item.image), eyebrow: item.category, title: item.title, text: item.description, kind: 'service' });
                      return (
                        <article className="gps-catalog-card" key={item.id} onClick={(event) => { if (!(event.target as HTMLElement).closest('a, button')) open(); }}>
                          <Button variant="bare" type="button" className="gps-catalog-photo" aria-label={`Ver detalhes de ${item.title}`} aria-haspopup="dialog" onClick={open}>
                            <img src={assetUrl(item.image)} alt={item.title} loading="lazy" />
                          </Button>
                          <div className="gps-catalog-body">
                            <CategoryBadge>{item.category}</CategoryBadge>
                            <h3><Button variant="bare" type="button" className="gps-title-btn" aria-haspopup="dialog" onClick={open}>{item.title}</Button></h3>
                            <p className="gps-catalog-desc">{item.description}</p>
                            <div className="gps-catalog-actions">
                              <Button variant="bare" type="button" className="gps-btn-gold" aria-haspopup="dialog" onClick={open}>Ver detalhes</Button>
                              <Button variant="bare" type="button" className="gps-btn-soft" data-action={contact} data-id={professional.id}>
                                <span>Quero um assim</span>
                                <ArrowRightIcon />
                              </Button>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                  {visibleProjects.length > projectsLimit.limit && <LoadMoreButton onClick={projectsLimit.more} />}
                </section>
              )}

              {activeTab === 'produtos' && (
                <StoreServices
                  storeId={professional.id}
                  storeName={professional.name}
                  items={services}
                  type={serviceType}
                  onOpen={setDetail}
                  getType={serviceTypeOf}
                  label="Serviços do profissional"
                  detailKind="service"
                />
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

        <CtaBanner id={professional.id} />
      </main>
      <StoreCardModal detail={detail} storeId={professional.id} selection={data.quoteSelection} onClose={() => setDetail(null)} contact={contact} owner="profissional" />
    </PublicLayout>
  );
}
