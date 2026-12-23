import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { assetUrl, useDemoData, type StoreRecord } from './useDemoData';
import { Button } from '../components/ui/button';
import { reviewsLabel, storeRatingOf } from '../lib/storeRating';
import { isPlaceholder } from '../lib/placeholder';
import './store-about.css';

/* Aba "Sobre" da loja: história, números, missão, visão e valores, ficha cadastral e avaliações do Google.
   Estilos em store-about.css (prefixo gsa-). Título de seção segue o padrão oficial .gps-sec-head. */

/* ---------- Ícones de linha ---------- */

function Ico({ children, size = 20 }: { children: ReactNode; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

const PinIcon = ({ size }: { size?: number }) => <Ico size={size}><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></Ico>;
const ToolsIcon = () => <Ico size={22}><path d="m14.7 6.3 3 3-8.4 8.4-3-3 8.4-8.4Z" /><path d="m5 19 2.5-.6-1.9-1.9L5 19Z" /><path d="M14 5.5a3.2 3.2 0 0 1 4.5 0l.3.3 1.4-1.4" /><path d="m17 11 2.5 2.5" /></Ico>;
const ShieldIcon = () => <Ico size={22}><path d="M12 3 5 6v6c0 4.5 3 8.3 7 9.5 4-1.2 7-5 7-9.5V6l-7-3Z" /><path d="m9.5 12 2 2 3.5-4" /></Ico>;
const HeartIcon = () => <Ico size={22}><path d="M12 20.5s-8-4.6-8-10.4A4.6 4.6 0 0 1 12 7.4a4.6 4.6 0 0 1 8 2.7c0 5.8-8 10.4-8 10.4Z" /></Ico>;
const LayersIcon =() => <Ico size={26}><path d="m12 3 9 5-9 5-9-5 9-5Z" /><path d="m3 12.5 9 5 9-5" /><path d="m3 17 9 5 9-5" /></Ico>;
const InstagramIcon = () => <Ico size={26}><rect x="3.5" y="3.5" width="17" height="17" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.2" cy="6.8" r=".6" fill="currentColor" /></Ico>;
const CityIcon = () => <Ico size={26}><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></Ico>;
const ActivityIcon = () => <Ico size={26}><path d="M3 12h4l2.5-7 4 14 2.5-7H21" /></Ico>;
const UserIcon = () => <Ico size={26}><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" /></Ico>;
const ClockIcon = () => <Ico size={26}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></Ico>;
const PhoneIcon = () => <Ico size={26}><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92Z" /></Ico>;
const MailIcon = () => <Ico size={26}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></Ico>;
const InfoIcon = () => <Ico size={14}><circle cx="12" cy="12" r="9" /><path d="M12 11v5" /><path d="M12 8h.01" /></Ico>;
const ChevronLeftIcon = () => <Ico size={18}><path d="m15 18-6-6 6-6" /></Ico>;
const ChevronRightIcon = () => <Ico size={18}><path d="m9 18 6-6-6-6" /></Ico>;

const StarFilledIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
    <path d="M12 2.6l2.85 5.77 6.37.93-4.61 4.49 1.09 6.35L12 17.14l-5.7 3 1.09-6.35-4.61-4.49 6.37-.93z" />
  </svg>
);

/* ---------- Dados ---------- */

type StoreBadge = { initials: string; sub: string };

const GOOGLE_REVIEWS = [
  {
    initials: 'MS',
    name: 'Mariana Silva',
    meta: 'Avaliação verificada no Google',
    time: '3 semanas atrás',
    quote: 'Excelente atendimento, projeto arquitetônico incrível e entrega rigorosamente no prazo. Recomendo!',
  },
  {
    initials: 'RL',
    name: 'Rafael Lima',
    meta: 'Local Guide · 17 avaliações',
    time: '4 semanas atrás',
    quote: 'Móveis planejados sob medida com acabamento impecável e ótimo acompanhamento de toda a obra.',
  },
  {
    initials: 'PV',
    name: 'Priscilla Vasconcelos',
    meta: 'Avaliação verificada no Google',
    time: '2 meses atrás',
    quote: 'Ótima variedade de revestimentos, orçamento transparente e equipe muito atenciosa do início ao fim.',
  },
  {
    initials: 'CD',
    name: 'Camila Duarte',
    meta: 'Local Guide · 5 avaliações',
    time: '1 mês atrás',
    quote: 'Atendimento rápido, prazo de entrega cumprido e uma equipe que explica cada etapa com clareza.',
  },
  {
    initials: 'EP',
    name: 'Eduardo Paiva',
    meta: 'Avaliação verificada no Google',
    time: '2 meses atrás',
    quote: 'Produtos de ótima qualidade e equipe que entende do assunto. Fechei o projeto inteiro aqui.',
  },
  {
    initials: 'FR',
    name: 'Fernanda Rocha',
    meta: 'Avaliação verificada no Google',
    time: '3 meses atrás',
    quote: 'Fiz a reforma toda com a loja e o resultado ficou ótimo, do orçamento à entrega final.',
  },
] as const;

/* Perfil do arquiteto (owner = 'profissional') ainda usa números de exemplo; as lojas mostram só o que está no banco. */
const PRO_METRICS = [
  { value: '+10 anos', label: 'Atuação no Pará' },
  { value: '+640', label: 'Obras atendidas' },
  { value: '3 unidades', label: 'Região metropolitana' },
  { value: '98,4%', label: 'Entrega assistida' },
] as const;

const GAP = 12;

/* ---------- Avaliações do Google: carrossel com 6, três por vez ---------- */

function StoreReviews({ storeId }: { storeId: string }) {
  const rating = storeRatingOf(storeId);
  const track = useRef<HTMLDivElement>(null);
  const [pages, setPages] = useState(2);
  const [page, setPage] = useState(0);

  const measure = useCallback(() => {
    const element = track.current;
    const first = element?.firstElementChild as HTMLElement | null;
    if (!element || !first) return;
    const perView = Math.max(1, Math.round((element.clientWidth + GAP) / (first.offsetWidth + GAP)));
    const total = Math.max(1, Math.ceil(GOOGLE_REVIEWS.length / perView));
    setPages(total);
    const step = element.clientWidth + GAP;
    setPage(Math.min(total - 1, Math.max(0, Math.round(element.scrollLeft / step))));
  }, []);

  useEffect(() => {
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [measure]);

  const goTo = (index: number) => {
    const element = track.current;
    if (!element) return;
    const target = Math.min(pages - 1, Math.max(0, index));
    element.scrollTo?.({ left: target * (element.clientWidth + GAP), behavior: 'smooth' });
    setPage(target);
  };

  return (
    <section className="gsa-reviews" aria-labelledby="gps-avaliacoes-heading">
      <header className="gps-sec-head">
        
        <h2 id="gps-avaliacoes-heading">O que nossos clientes dizem no Google.</h2>
      </header>

      <div className="gsa-reviews-summary">
        <div className="gsa-stars" aria-hidden="true">
          <StarFilledIcon /><StarFilledIcon /><StarFilledIcon /><StarFilledIcon /><StarFilledIcon />
        </div>
        <span className="gsa-reviews-score">Classificação {rating.scoreLabel} de 5,0 estrelas</span>
        <span className="gsa-reviews-sep" aria-hidden="true" />
        <span className="gsa-reviews-count">{reviewsLabel(rating.reviews)} no Google</span>
      </div>

      <div
        className="gsa-reviews-track"
        ref={track}
        tabIndex={0}
        role="group"
        aria-label="Avaliações de clientes"
        onScroll={measure}
      >
        {GOOGLE_REVIEWS.map((review) => (
          <article className="gsa-review" key={review.name}>
            <div className="gsa-review-author">
              <div className="gsa-review-avatar" aria-hidden="true">{review.initials}</div>
              <div className="min-w-0">
                <h3>{review.name}</h3>
                <p>{review.meta}</p>
              </div>
            </div>
            <div className="gsa-review-line">
              <div className="gsa-stars gsa-stars-sm" aria-label="5 de 5 estrelas">
                <StarFilledIcon /><StarFilledIcon /><StarFilledIcon /><StarFilledIcon /><StarFilledIcon />
              </div>
              <span className="gsa-review-time">{review.time}</span>
            </div>
            <div className="gsa-review-body">
              <span className="gsa-review-mark" aria-hidden="true">“</span>
              <p className="gsa-review-quote">{review.quote}</p>
            </div>
          </article>
        ))}
      </div>

      <div className="gsa-reviews-nav">
        <Button
          variant="bare"
          type="button"
          className="gsa-arrow lg-glass lg-glass--flat lg-glass--light"
          aria-label="Avaliações anteriores"
          disabled={page === 0}
          onClick={() => goTo(page - 1)}
        >
          <ChevronLeftIcon />
        </Button>
        <div className="gsa-dots" role="group" aria-label="Páginas de avaliações">
          {Array.from({ length: pages }, (_, index) => (
            <button
              type="button"
              key={index}
              className={`gsa-dot${index === page ? ' is-active' : ''}`}
              aria-label={`Ir para o grupo ${index + 1} de ${pages}`}
              aria-current={index === page ? 'true' : undefined}
              onClick={() => goTo(index)}
            />
          ))}
        </div>
        <Button
          variant="bare"
          type="button"
          className="gsa-arrow lg-glass lg-glass--flat lg-glass--light"
          aria-label="Próximas avaliações"
          disabled={page >= pages - 1}
          onClick={() => goTo(page + 1)}
        >
          <ChevronRightIcon />
        </Button>
      </div>
    </section>
  );
}

/* ---------- Aba Sobre ---------- */

type StoreAboutProps = {
  store: StoreRecord;
  badge: StoreBadge;
  segment: string;
  /** perfil do arquiteto: troca os textos de loja por escritório e profissional */
  owner?: 'loja' | 'profissional';
};

export default function StoreAbout({ store, badge, segment, owner = 'loja' }: StoreAboutProps) {
  const pro = owner === 'profissional';
  const demo = useDemoData(true);
  const own = !pro && !!store.about?.length; /* loja com apresentação completa gravada no banco */
  const productCount = demo?.products.filter((item) => item.store === store.id && item.category !== 'Serviço').length ?? 0;
  const serviceCount = demo?.products.filter((item) => item.store === store.id && item.category === 'Serviço').length ?? 0;
  const couponCount = demo?.coupons.filter((item) => item.store === store.id).length ?? 0;
  const metrics: ReadonlyArray<{ value: string; label: string }> = !pro
    ? [
      { value: String(productCount), label: productCount === 1 ? 'Produto no catálogo' : 'Produtos no catálogo' },
      { value: String(serviceCount), label: serviceCount === 1 ? 'Serviço oferecido' : 'Serviços oferecidos' },
      { value: String(couponCount), label: couponCount === 1 ? 'Cupom ativo' : 'Cupons ativos' },
      { value: store.city.split('·')[0].trim(), label: 'Cidade de atendimento' },
    ]
    : PRO_METRICS;
  const [photoMain, photoA, photoB] = store.gallery && store.gallery.length >= 3
    ? store.gallery
    : ['assets/img/stitch/photo-19.webp', 'assets/img/stitch/photo-14.webp', 'assets/img/stitch/photo-18.webp'];
  const extra = (label: string, value: string | undefined, icon: ReactNode) => (!pro && value ? [{ label, value, icon }] : []);
  const rawRecord = [
    [
      { label: pro ? 'Especialidade' : 'Segmento', value: store.segment, icon: <LayersIcon /> },
      { label: 'Instagram', value: store.instagram, icon: <InstagramIcon /> },
      ...extra('Endereço', store.address, <PinIcon size={26} />),
    ],
    [
      { label: 'Cidade', value: store.city, icon: <CityIcon /> },
      { label: 'Status', value: store.status, icon: <ActivityIcon /> },
      ...extra('Horário', store.hours, <ClockIcon />),
    ],
    [
      { label: pro ? 'Atuação' : 'Representante', value: store.rep, icon: <UserIcon /> },
      ...extra('Telefone', store.phone, <PhoneIcon />),
      ...extra('E-mail', store.contactEmail, <MailIcon />),
    ],
  ];
  /* Campo vazio ou marcador ("A confirmar") não aparece na ficha pública. */
  const record = rawRecord.map((column) => column.filter((item) => !isPlaceholder(item.value)));

  return (
    <section className="gps-tab-panel gsa" aria-labelledby="gps-sobre-heading">
      <article className="gsa-story">
        <div className="gsa-gallery">
          <figure className="gsa-photo gsa-photo-main">
            <img
              src={assetUrl(photoMain)}
              alt={pro ? `Escritório de ${store.name} com amostras de madeira e mármores` : `Fachada da loja ${store.name}`}
            />
            <div className="gsa-scrim" aria-hidden="true" />
            <div className="gps-store-badge gsa-brand" role="img" aria-label={`Marca ${store.name}`}>
              {store.logo ? <img className="gps-store-badge-img" src={assetUrl(store.logo)} alt="" /> : <>
                <span className="gps-store-badge-mono">{badge.initials}</span>
                <span className="gps-store-badge-bar" />
                <span className="gps-store-badge-sub">{badge.sub}</span>
              </>}
            </div>
            <figcaption className="gsa-head">
              <span className="gsa-place"><PinIcon size={15} /> {store.city}</span>
              <h2 id="gps-sobre-heading">Nossa História e Trajetória</h2>
            </figcaption>
          </figure>
          <figure className="gsa-photo gsa-photo-a">
            <img src={assetUrl(photoA)} alt={own ? `Ambiente da loja ${store.name}` : 'Lâminas de pedra natural em exposição'} loading="lazy" />
          </figure>
          <figure className="gsa-photo gsa-photo-b">
            <img src={assetUrl(photoB)} alt={own ? `Detalhe de produtos da loja ${store.name}` : 'Detalhe de madeira maciça com acabamento artesanal'} loading="lazy" />
          </figure>
        </div>

        <div className="gsa-copy">
          {own ? (
            <>
              <p className="gsa-lead">{store.about?.[0]}</p>
              {store.about?.[1] && <p className="gsa-note">{store.about[1]}</p>}
            </>
          ) : (
            <>
              <p className="gsa-lead">
                {pro
                  ? <><strong>{store.name}</strong> faz parte da rede de profissionais do Grupo G+ e assina projetos de {segment.toLowerCase()} em {store.city}.</>
                  : <>A <strong>{store.name}</strong> integra o ecossistema Grupo G+ conectando especificadores, arquitetos e clientes a soluções de {segment.toLowerCase()} em Belém e região.</>}
              </p>
              <p className="gsa-note">{store.description}</p>
            </>
          )}
        </div>

        <div className="gsa-metrics">
          <dl className="gsa-metrics-grid">
            {metrics.map((metric) => (
              <div className="gsa-metric" key={metric.label}>
                <dt>{metric.value}</dt>
                <dd>{metric.label}</dd>
              </div>
            ))}
          </dl>
          {pro && <p className="gsa-illustrative"><InfoIcon /> Dados ilustrativos</p>}
        </div>
      </article>

      <div className="gsa-purpose-wrap">
      <div className="gsa-purpose">
        <article className="gsa-purpose-card gsa-mission">
          <img className="gsa-purpose-img" src={assetUrl('assets/img/stitch/photo-12.webp')} alt="" aria-hidden="true" loading="lazy" />
          <div className="gsa-purpose-body">
            <span className="gsa-purpose-icon lg-glass lg-glass--flat"><ToolsIcon /></span>
            <h3>Missão</h3>
            <p>
              {pro
                ? 'Criar projetos que traduzem a rotina de cada cliente em ambientes bonitos, funcionais e possíveis de executar, do briefing à entrega da obra.'
                : store.mission ?? 'Atender projetos residenciais e corporativos com especificação precisa, transparência comercial e materiais selecionados para valorizar cada ambiente.'}
            </p>
          </div>
        </article>

        <article className="gsa-purpose-card gsa-vision">
          <img className="gsa-purpose-img" src={assetUrl('assets/img/stitch/photo-00.webp')} alt="" aria-hidden="true" loading="lazy" />
          <div className="gsa-purpose-body">
            <span className="gsa-purpose-icon lg-glass lg-glass--flat"><ShieldIcon /></span>
            <h3>Visão</h3>
            <p>
              {pro
                ? 'Ser referência em arquitetura no Pará, com parceiros G+ confiáveis e uma jornada de projeto clara para quem contrata.'
                : store.vision ?? 'Consolidar parcerias duradouras com clientes e profissionais da construção civil no Pará, unindo showroom físico e jornada digital no G+.'}
            </p>
          </div>
        </article>

        <article className="gsa-purpose-card gsa-values">
          <img className="gsa-purpose-img" src={assetUrl('assets/img/stitch/photo-20.webp')} alt="" aria-hidden="true" loading="lazy" />
          <div className="gsa-purpose-body">
            <span className="gsa-purpose-icon lg-glass lg-glass--flat"><HeartIcon /></span>
            <h3>Valores</h3>
            <p>
              {pro
                ? 'Escuta atenta, clareza nas decisões e responsabilidade técnica: cada etapa do projeto é explicada, registrada e combinada com você.'
                : store.values ?? 'Transparência com o cliente, respeito aos prazos combinados e curadoria técnica em cada material indicado, sempre com atendimento próximo.'}
            </p>
          </div>
        </article>
      </div>
      </div>

      <section className="gsa-record" aria-labelledby="gsa-record-heading">
        <h3 id="gsa-record-heading">Ficha cadastral no G+</h3>
        <dl className="gsa-record-grid">
          {record.map((column, columnIndex) => (
            <div className="gsa-record-col" key={columnIndex}>
              {column.map((item) => (
                <div className="gsa-record-item" key={item.label}>
                  <span className="gsa-record-icon">{item.icon}</span>
                  <div className="min-w-0">
                    <dt>{item.label}</dt>
                    <dd>{item.value}</dd>
                  </div>
                </div>
              ))}
            </div>
          ))}
        </dl>
      </section>

      {pro && <StoreReviews storeId={store.id} />}
    </section>
  );
}
